"""PA5 unit testing agent: generates, runs and reports unit tests for one folder of source at a time.

    python tests/agents/unit_agent.py --all               every unit that has not passed yet
    python tests/agents/unit_agent.py cv features/profile  chosen units, by name

For each unit it asks the Claude Code CLI to write one test file (JUnit 5 + Mockito for the backend,
Jest for the mobile app), runs it, and sends any error back for at most two repairs. The agent writes
only its own generated test file, never application code. A test file that still fails is moved out of
the source tree into reports/failed/ so it cannot break the build.
"""
import argparse
from datetime import datetime
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys
import tempfile
import time
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[2]
BACKEND = ROOT / "backend"
MOBILE = ROOT / "mobile"
JAVA_MAIN = BACKEND / "src" / "main" / "java"
JAVA_TEST = BACKEND / "src" / "test" / "java"
REPORTS = Path(__file__).resolve().parent / "reports"
MAX_REPAIRS = 2
CONTEXT_LIMIT = 60_000  # characters of dependency source sent with a unit
PARTUNI = JAVA_MAIN / "com" / "partuni"

# A unit is a feature folder; folders over about 30 KB of source are split into their subfolders.
BACKEND_UNITS = ["admin", "auth", "common", "company", "cv", "profile", "application/domain",
                 "application/recruiter", "application/student", "job/domain", "job/recruiter", "job/student"]
MOBILE_UNITS = {  # name: (folder under mobile/src, subfolders to take or None, subfolders to leave out)
    "features/admin/screens": ("features/admin/screens", None, ()),
    "features/admin/logic": ("features/admin", None, ("screens",)),
    **{f"features/{n}": (f"features/{n}", None, ())
       for n in ("applicants", "applications", "auth", "company", "cvs", "jobs", "postings", "profile")},
    "shared/api": ("shared/api", None, ("mocks",)),
    "shared/lib": ("shared/lib", None, ()),
    "shared/components": ("shared/components", None, ()),
}

SYSTEM_PROMPT = (
    "You write unit tests. Reply with the complete source of one test file and nothing else: no prose, "
    "no Markdown fences. Never change the code under test. Every test case must assert an expected result. "
    "Cover normal cases, boundary values and error or exception cases. Replace databases, the network, "
    "device features and other services with mocks. Test every source file you are given, and begin each "
    "test name with the name of the class or module it tests. Assert what the code does now; where that "
    "looks like a defect, say so in a comment."
)


def read(path):
    return path.read_text(encoding="utf-8")


def pascal(name):
    return "".join(part[:1].upper() + part[1:] for part in re.split(r"\W+", name) if part)


class Java:
    example = JAVA_TEST / "com" / "partuni" / "common" / "web" / "PageParamsTest.java"
    case_pattern = r"@(?:Test|ParameterizedTest)\b"

    def __init__(self, unit):
        self.unit = unit
        folder = PARTUNI / unit
        self.sources = sorted(folder.rglob("*.java"))
        relative = folder.relative_to(JAVA_MAIN)
        self.name = pascal(unit) + "GeneratedTest"
        self.target = JAVA_TEST / relative / f"{self.name}.java"
        self.package = ".".join(relative.parts)

    def rules(self):
        return (f"Write one JUnit 5 test class named {self.name} in package {self.package}, covering every "
                "class below that holds logic. Use @Nested classes to group by class under test. Use AssertJ "
                "and Mockito. Do not start Spring and do not use a database. Classes in subpackages must be "
                "imported, and their package-private members cannot be called. Use only classes and methods "
                "that appear in the sources below or in the Java, JUnit 5, Mockito, AssertJ and Spring "
                "libraries.")

    def dependencies(self):
        found = []
        for source in self.sources:
            for name in re.findall(r"^import (com\.partuni[\w.]+);", read(source), re.M):
                parts = name.split(".")
                while parts and not (JAVA_MAIN.joinpath(*parts).with_suffix(".java")).exists():
                    parts.pop()  # nested class: fall back to the file that declares it
                if parts:
                    found.append(JAVA_MAIN.joinpath(*parts).with_suffix(".java"))
        return [p for p in dict.fromkeys(found) if p not in self.sources]

    def run(self):
        """Returns (passed, cases, error text)."""
        results = BACKEND / "target" / "surefire-agent"
        shutil.rmtree(results, ignore_errors=True)
        wrapper = [str(BACKEND / "mvnw.cmd")] if os.name == "nt" else ["sh", str(BACKEND / "mvnw")]
        run = subprocess.run(wrapper + [
            "-B", "-q", f"-Dtest={self.name}", "-Dsurefire.reportsDirectory=target/surefire-agent",
            "-Djacoco.test.exec=target/jacoco-agent.exec", "test",
        ], cwd=BACKEND, capture_output=True, text=True, encoding="utf-8", errors="replace")
        cases = []
        for report in results.glob("TEST-*.xml"):
            for case in ET.parse(report).getroot().findall("testcase"):
                failed = case.find("failure") is not None or case.find("error") is not None
                group = case.get("classname", "").rsplit("$", 1)[-1].rsplit(".", 1)[-1]
                cases.append((f"{group}: {case.get('name')}", "Failed" if failed else "Passed"))
        output = run.stdout + run.stderr
        errors = "\n".join(line for line in output.splitlines() if "[ERROR]" in line or "FAIL" in line)
        passed = run.returncode == 0 and bool(cases) and all(status == "Passed" for _, status in cases)
        return passed, cases, (errors or output)[-6000:]


class Mobile:
    example = MOBILE / "src" / "shared" / "lib" / "__tests__" / "formEdges.test.ts"
    case_pattern = r"^\s*(?:it|test)(?:\.each\([^)]*\))?\("

    def __init__(self, unit):
        self.unit = unit
        folder, _, excluded = MOBILE_UNITS[unit]
        root = MOBILE / "src" / folder
        self.sources = sorted(p for p in root.rglob("*") if p.suffix in (".ts", ".tsx")
                              and not {"__tests__", *excluded} & set(p.relative_to(root).parts))
        slug = unit.replace("/", "-")
        self.name = slug
        self.target = MOBILE / "src" / "__tests__" / "generated" / f"{slug}.generated.test.tsx"

    def rules(self):
        modules = ", ".join("'@/" + p.relative_to(MOBILE / "src").with_suffix("").as_posix() + "'"
                            for p in self.sources)
        return (f"Write one Jest test file covering these modules: {modules}. Use one describe block per "
                "module. The project uses the jest-expo preset, TypeScript, and @testing-library/react-native "
                "version 14, where render, renderHook, act and fireEvent are all async and must be awaited. "
                "Mock expo-router and native modules with jest.mock. Use only libraries that appear in the "
                "sources below.")

    def dependencies(self):
        found = []
        for source in self.sources:
            for name in re.findall(r"""from ["']((?:@/|\.)[^"']+)["']""", read(source)):
                base = MOBILE / "src" / name[2:] if name.startswith("@/") else source.parent / name
                for candidate in (Path(f"{base}.ts"), Path(f"{base}.tsx"), base / "index.ts"):
                    if candidate.exists():
                        found.append(candidate.resolve())
                        break
        return [p for p in dict.fromkeys(found) if p not in self.sources]

    def run(self):
        with tempfile.TemporaryDirectory() as folder:
            output = Path(folder) / "jest.json"
            run = subprocess.run([
                shutil.which("npx"), "jest", self.target.relative_to(MOBILE).as_posix(),
                "--json", f"--outputFile={output}",
            ], cwd=MOBILE, capture_output=True, text=True, encoding="utf-8", errors="replace")
            data = json.loads(read(output)) if output.exists() else {"testResults": []}
        cases = [(case["fullName"], case["status"].capitalize())
                 for result in data["testResults"] for case in result["assertionResults"]]
        passed = run.returncode == 0 and bool(cases)
        error = (run.stdout + run.stderr)[-6000:]
        if passed:
            # Jest does not check types, but CI runs `tsc`, so a type error also sends the file back.
            check = subprocess.run([shutil.which("npx"), "tsc", "--noEmit", "--pretty", "false"], cwd=MOBILE,
                                   capture_output=True, text=True, encoding="utf-8", errors="replace")
            target = self.target.relative_to(MOBILE).as_posix()
            types = "\n".join(line for line in check.stdout.splitlines() if line.startswith(target))
            if types:
                passed, error = False, "The tests pass, but TypeScript rejects the file:\n" + types[:6000]
        return passed, cases, error


def unit(name):
    if name in BACKEND_UNITS:
        return Java(name)
    if name in MOBILE_UNITS:
        return Mobile(name)
    raise SystemExit(f"Unknown unit '{name}'. Units: {', '.join([*BACKEND_UNITS, *MOBILE_UNITS])}")


def ask(prompt, model):
    claude = shutil.which("claude")
    if claude is None:
        raise SystemExit("The Claude Code CLI ('claude') is not installed or not on PATH.")
    command = [claude, "-p", "--safe-mode", "--tools", "", "--no-session-persistence",
               "--system-prompt", SYSTEM_PROMPT]
    if model:
        command += ["--model", model]
    # An empty working folder: the model sees only what the prompt contains.
    with tempfile.TemporaryDirectory() as folder:
        run = subprocess.run(command, input=prompt, cwd=folder, capture_output=True, text=True,
                             encoding="utf-8", timeout=1800,
                             env={**os.environ, "CLAUDE_CODE_MAX_OUTPUT_TOKENS": "64000"})
    if run.returncode or not run.stdout.strip():
        raise RuntimeError(f"Claude CLI failed: {(run.stderr or run.stdout).strip()[:500]}")
    reply = run.stdout.strip()
    fenced = re.search(r"```[\w]*\n(.*?)```", reply, re.S)
    return (fenced.group(1) if fenced else reply).strip() + "\n"


def listing(label, path):
    return f"{label} ({path.relative_to(ROOT).as_posix()}):\n{read(path)}"


def prompt_for(item):
    sections = [item.rules(), "Follow the style of this existing test:\n" + read(item.example)]
    sections += [listing("Source under test", source) for source in item.sources]
    size = 0
    for dependency in item.dependencies():
        size += len(read(dependency))
        if size > CONTEXT_LIMIT:
            break
        sections.append(listing("Dependency", dependency))
    return "\n\n".join(sections)


def work(item, model):
    started = time.time()
    prompt = prompt_for(item)
    item.target.parent.mkdir(parents=True, exist_ok=True)
    code = ask(prompt, model)
    first_count = len(re.findall(item.case_pattern, code, re.M))
    for attempt in range(MAX_REPAIRS + 1):
        item.target.write_text(code, encoding="utf-8")
        passed, cases, error = item.run()
        print(f"  attempt {attempt + 1}: {sum(s == 'Passed' for _, s in cases)}/{len(cases)} passed", flush=True)
        if passed or attempt == MAX_REPAIRS:
            break
        code = ask(f"{prompt}\n\nYour previous test file:\n{code}\nIt failed with:\n{error}\n\n"
                   "Fix the test file. Keep every test case and do not weaken its assertions unless the "
                   "assertion itself is wrong about what the code does. Reply with the whole file.", model)
    final_count = len(re.findall(item.case_pattern, code, re.M))
    location = item.target
    if not passed:
        location = REPORTS / "failed" / (item.target.name + ".txt")
        location.parent.mkdir(parents=True, exist_ok=True)
        item.target.replace(location)
    untouched = [p.name for p in item.sources if not re.search(rf"\b{re.escape(p.stem)}\b", code)]
    report(item, passed, cases, error, attempt, location, first_count, final_count, untouched,
           (time.time() - started) / 60)
    return passed


def report(item, passed, cases, error, repairs, location, first_count, final_count, untouched, minutes):
    ok = sum(status == "Passed" for _, status in cases)
    lines = [
        f"# Unit testing agent: {item.unit}", "",
        f"- Component: {', '.join(f'`{p.relative_to(ROOT).as_posix()}`' for p in item.sources)}",
        f"- Test script: `{location.relative_to(ROOT).as_posix()}`",
        f"- Run at: {datetime.now():%Y-%m-%d %H:%M}, {minutes:.1f} minutes",
        f"- Repairs used: {repairs} of {MAX_REPAIRS}",
        f"- Cases: {ok}/{len(cases)} passed, {len(item.sources)} source files",
        f"- Result: **{'Passed' if passed else 'Failed'}**",
    ]
    if untouched:
        lines.append(f"- Files the test never names: {', '.join(untouched)}")
    if final_count < first_count:
        lines.append(f"- Warning: a repair reduced the test cases from {first_count} to {final_count}; review it.")
    lines += ["", "| Test case | Result |", "| --- | --- |"]
    lines += [f"| {name.replace('|', '/')} | {status} |" for name, status in cases] or ["| (did not compile or load) | Failed |"]
    if not passed:
        lines += ["", "## Last error", "", "```text", error.strip()[-3000:], "```"]
    REPORTS.mkdir(parents=True, exist_ok=True)
    (REPORTS / f"{item.name}.md").write_text("\n".join(lines) + "\n", encoding="utf-8")


def done(name):
    path = REPORTS / f"{unit(name).name}.md"
    return path.exists() and "Result: **Passed**" in read(path)


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("units", nargs="*", help="unit names such as cv, job/domain or features/profile")
    parser.add_argument("--all", action="store_true", help="every unit that has not passed yet")
    parser.add_argument("--model", help="model passed to the Claude CLI (default: the CLI's own default)")
    options = parser.parse_args()
    names = options.units or ([n for n in [*BACKEND_UNITS, *MOBILE_UNITS] if not done(n)] if options.all else [])
    if not names:
        parser.error("name one or more units, or use --all (nothing is left to do if every unit passed)")
    results = []
    for item in [unit(name) for name in names]:
        print(f"{item.unit} ({len(item.sources)} files)", flush=True)
        try:
            results.append(work(item, options.model))
        except (RuntimeError, subprocess.TimeoutExpired) as problem:
            item.target.unlink(missing_ok=True)
            print(f"  stopped: {str(problem)[:300]}", flush=True)
            results.append(False)
    print(f"{sum(results)}/{len(results)} units passed. Reports in {REPORTS.relative_to(ROOT).as_posix()}/")
    return 0 if all(results) else 1


if __name__ == "__main__":
    sys.exit(main())
