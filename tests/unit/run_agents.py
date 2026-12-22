"""Run the six component groups as one isolated JUnit invocation and export their results."""

import json
import os
from pathlib import Path
import subprocess
import xml.etree.ElementTree as ET

BACKEND = Path(__file__).resolve().parents[2] / "backend"
GROUPS = {
    "auth": ["AuthServiceTest", "JwtServiceTest"],
    "job": ["JobPostingTest", "JobSearchCriteriaTest", "RecruiterJobServiceTest", "StudentJobServiceTest", "SalaryTextTest"],
    "cv": ["CVServiceTest", "PdfValidatorTest"],
    "application": ["ApplicationAgentTest"],
    "profile/company": ["ProfileCompanyAgentTest", "PhonesTest"],
    "admin": ["AdminAgentTest"],
}


def main():
    wrapper = "mvnw.cmd" if os.name == "nt" else "mvnw"
    prefix = [str(BACKEND / wrapper)] if os.name == "nt" else ["sh", str(BACKEND / wrapper)]
    selected = [test for group in GROUPS.values() for test in group]
    target = BACKEND / "target"
    result_dir = target / "surefire-unit"
    result_dir.mkdir(parents=True, exist_ok=True)
    for old in result_dir.glob("TEST-*.xml"):
        old.unlink()
    result = subprocess.run(prefix + [
        "-B", "-Dtest=" + ",".join(selected), "-Dsurefire.reportsDirectory=target/surefire-unit",
        "-Djacoco.test.exec=" + str(target / "jacoco-unit.exec"),
        "-Djacoco.dataFile=target/jacoco-unit.exec", "-Djacoco.outputDirectory=target/site/jacoco-unit",
        "-Dmaven.test.failure.ignore=true", "test", "jacoco:report",
    ], cwd=BACKEND, check=False)

    reports = {path.stem.rsplit(".", 1)[-1]: ET.parse(path).getroot()
               for path in result_dir.glob("TEST-*.xml")}
    missing = set(selected) - reports.keys()
    if missing:
        raise SystemExit(f"Missing JUnit results for: {', '.join(sorted(missing))}")
    agents = {}
    for name, suites in GROUPS.items():
        agents[name] = [
            {"class": case.get("classname"), "name": case.get("name"),
             "status": ("Skipped" if case.find("skipped") is not None else
                        "Failed" if case.find("failure") is not None or case.find("error") is not None else "Passed")}
            for suite in suites for case in reports[suite].findall("testcase")
        ]
        print(f"{name}: {sum(case['status'] == 'Passed' for case in agents[name])}/{len(agents[name])} passed")
    (target / "unit-agents.json").write_text(json.dumps(agents, indent=2), encoding="utf-8")
    return result.returncode or int(any(case["status"] != "Passed" for group in agents.values() for case in group))


if __name__ == "__main__":
    raise SystemExit(main())
