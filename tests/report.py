"""Combine actual JaCoCo, Jest and Playwright results for the PA5 submission."""

from datetime import datetime
import json
from pathlib import Path
import re
import shutil
import subprocess
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "pa" / "PA5"
SYSTEM = ROOT / "tests" / "system"
TARGET = ROOT / "backend" / "target"
MOBILE = ROOT / "mobile" / "coverage"


def read_json(path):
    return json.loads(path.read_text(encoding="utf-8"))


def jacoco(kind):
    report = ET.parse(TARGET / "site" / f"jacoco-{kind}" / "jacoco.xml")
    return {c.attrib["type"]: (int(c.attrib["covered"]), int(c.attrib["covered"]) + int(c.attrib["missed"]))
            for c in report.findall("counter")}


def istanbul():
    covered = read_json(MOBILE / "coverage-final.json").values()
    counts = {"statements": [], "branches": [], "functions": [], "lines": []}
    for file in covered:
        counts["statements"].extend(file["s"].values())
        counts["functions"].extend(file["f"].values())
        counts["branches"].extend(branch for branches in file["b"].values() for branch in branches)
        lines = {}
        for key, hits in file["s"].items():
            line = file["statementMap"][key]["start"]["line"]
            lines[line] = max(hits, lines.get(line, 0))
        counts["lines"].extend(lines.values())
    return {key: (sum(n > 0 for n in values), len(values)) for key, values in counts.items()}


def percentage(pair):
    covered, total = pair
    return f"{100 * covered / total:.2f}% ({covered}/{total})" if total else "N/A"


def scenarios(report):
    for suite in report.get("suites", []):
        yield from scenarios(suite)
        for spec in suite.get("specs", []):
            match = re.fullmatch(r"(UC\d{2}-[SU]\d+) \[(F-UC\d{2}-\d+)\] (.*)", spec["title"])
            if match is None:
                raise ValueError(f"Scenario missing a feature ID: {spec['title']}")
            for test in spec["tests"]:
                states = {"expected": "Passed", "unexpected": "Failed", "flaky": "Flaky", "skipped": "Skipped"}
                yield (*match.groups(), spec["file"], spec["line"], states[test["status"]])


def cell(value):
    return str(value).replace("|", r"\|").replace("\n", " ")


def table(headers, rows):
    return ["| " + " | ".join(map(cell, headers)) + " |", "| " + " | ".join(["---"] * len(headers)) + " |"] + [
        "| " + " | ".join(map(cell, row)) + " |" for row in rows
    ]


def java_script(name):
    return "backend/src/test/java/" + name.replace(".", "/") + ".java"


def generator_agents():
    """One row per unit from the reports of tests/agents/unit_agent.py."""
    for path in sorted((ROOT / "tests" / "agents" / "reports").glob("*.md")):
        text = path.read_text(encoding="utf-8")
        field = lambda pattern: re.search(pattern, text).group(1)
        yield (field(r"# Unit testing agent: (\S+)"), field(r"(\d+) source files"), field(r"Cases: (\S+) passed"),
               field(r"Test script: `([^`]+)`"), field(r"Result: \*\*(\w+)\*\*"))


def main():
    OUTPUT.mkdir(parents=True, exist_ok=True)
    evidence = OUTPUT / "evidence"
    evidence.mkdir(exist_ok=True)
    unit = read_json(TARGET / "unit-agents.json")
    mobile = read_json(MOBILE / "jest-results.json")
    system_report = read_json(SYSTEM / "test-results" / "results.json")
    features = {f"F-{uc}-{i}": name for uc, names in read_json(SYSTEM / "features.json").items()
                for i, name in enumerate(names, 1)}
    rows = sorted(scenarios(system_report))
    if len({row[0] for row in rows}) != len(rows) or any(row[1] not in features for row in rows):
        raise ValueError("Scenario IDs must be unique and every feature ID must exist in the inventory.")
    mapped = {feature: [sid for sid, f, _, _, _, outcome in rows if f == feature and outcome == "Passed"]
              for feature in features}
    passed = sum(row[-1] == "Passed" for row in rows)
    unit_counts = sum(len(cases) for cases in unit.values())
    unit_passed = sum(case["status"] == "Passed" for cases in unit.values() for case in cases)
    coverage_unit, coverage_system, coverage_mobile = jacoco("unit"), jacoco("system"), istanbul()
    run_date = datetime.fromisoformat(system_report["stats"]["startTime"].replace("Z", "+00:00")).astimezone()
    revision = subprocess.check_output(["git", "rev-parse", "--short", "HEAD"], cwd=ROOT, text=True).strip()
    lines = [
        "# PartUni PA5 Automated Testing Report", "",
        "| Revision | Date | Author | Change |", "| --- | --- | --- | --- |",
        "| 1.0 | 2026-12-13 | Nguyễn Sơn Hải | Unit agents, system scenarios and coverage results |",
        f"| 1.1 | {run_date.date()} | Châu Vũ Trung | Measured again on the rewrite branch with the added tests and the test generator agent |", "",
        "## Execution summary", "",
        f"- Backend unit agents passed **{unit_passed}/{unit_counts}** cases.",
        f"- Mobile unit tests passed **{mobile['numPassedTests']}/{mobile['numTotalTests']}** cases.",
        f"- System tests passed **{passed}/{len(rows)}** scenarios.",
        f"- Functional coverage across all modeled features is **{percentage((sum(bool(x) for x in mapped.values()), len(features)))}**.",
        "- Each feature counts once when at least one mapped scenario passed.",
        f"- Application checkout before report generation was `{revision}`. The system environment uses "
        "Spring Boot, a disposable PostgreSQL 16 database, and the Expo Web client. "
        "Native Android flows, including the UC05 camera and on-device PDF build, require APK verification. UC16-U05 uses a legacy snapshot response fixture to exercise the missing-contact UI.",
        "", "## Code coverage", "",
        *table(["Execution", "Statements or Java instructions", "Lines", "Methods or functions", "Branches"], [
            ("Backend unit agents", *(percentage(coverage_unit[key]) for key in ("INSTRUCTION", "LINE", "METHOD", "BRANCH"))),
            ("Mobile unit tests for src/shared, src/features and app", *(percentage(coverage_mobile[key]) for key in ("statements", "lines", "functions", "branches"))),
            ("Backend during system tests", *(percentage(coverage_system[key]) for key in ("INSTRUCTION", "LINE", "METHOD", "BRANCH"))),
        ]),
        "", "Java instruction and line percentages use all production classes in the measured build. "
        "JUnit integration tests are excluded from the unit figures. "
        "The Playwright coverage row measures the running Java service.", "",
        "The 80% threshold is checked independently for each execution.", "",
        *table(["Measurement", "80% threshold"], [
            (label, "Met" if pair[0] >= 0.8 * pair[1] else "Below target")
            for label, pair in [
                ("Backend unit lines", coverage_unit["LINE"]),
                ("Mobile unit statements", coverage_mobile["statements"]),
                ("Backend system lines", coverage_system["LINE"]),
            ]
        ]),
        "", "JaCoCo exports and the mobile coverage counters are in [evidence](evidence/). "
        "Reproduction commands and report locations are in [TEST.md](../../docs/TEST.md).",
        "", "## Scenario counts per use case", "",
        *table(["Use case", "Executed", "Passed"], [
            (uc, sum(row[0].startswith(uc) for row in rows), sum(row[0].startswith(uc) and row[-1] == "Passed" for row in rows))
            for uc in sorted({f.split("-")[1] for f in features})
        ]),
        "", "## Feature inventory", "",
        *table(["Feature", "Behavior", "Passing scenarios"], [
            (f, name, ", ".join(mapped[f]) or "None") for f, name in features.items()
        ]),
        "", "## System test results", "",
        *table(["Scenario", "Feature", "Test case", "Script", "Result"], [
            (sid, feature, name, f"tests/system/{file}:{line}", status) for sid, feature, name, file, line, status in rows
        ]),
        "", "## Backend component agents", "",
        "The JUnit agents generate cases from parameterized inputs and exercise controllers, services and domain logic. "
        "Mockito isolates repositories and transaction infrastructure; no PostgreSQL connection is used by these suites.", "",
        *table(["Agent", "Test case", "Script", "Result"], [
            (agent, case["name"], java_script(case["class"]), case["status"])
            for agent, cases in unit.items() for case in cases
        ]),
        "", "## Test generator agents", "",
        "`tests/agents/unit_agent.py` generates, runs and reports the unit tests of one source folder. "
        "Its test cases are included in the backend and mobile results of this report.", "",
        *table(["Component folder", "Source files", "Cases passed", "Test script", "Result"], generator_agents()),
        "", "## Mobile unit results", "",
        *table(["Test case", "Script", "Result"], [
            (case["fullName"], Path(result["name"]).relative_to(ROOT).as_posix(), case["status"].capitalize())
            for result in mobile["testResults"] for case in result["assertionResults"]
        ]),
    ]
    (OUTPUT / "Automated_Testing_Report.md").write_text("\n".join(lines) + "\n", encoding="utf-8")
    for kind in ("unit", "system"):
        shutil.copyfile(TARGET / "site" / f"jacoco-{kind}" / "jacoco.csv", evidence / f"jacoco-{kind}.csv")
    (evidence / "jest-coverage-summary.json").write_text(json.dumps(coverage_mobile, indent=2) + "\n", encoding="utf-8")
    print(f"{passed}/{len(rows)} system scenarios passed. Report at {OUTPUT / 'Automated_Testing_Report.md'}")


if __name__ == "__main__":
    main()
