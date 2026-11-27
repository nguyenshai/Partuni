#!/usr/bin/env python3
"""Read-only PA4 execution evidence collection and report generation. Python 3.10+."""
import argparse
import csv
import hashlib
import json
from pathlib import Path
import subprocess
from collections import Counter
from datetime import datetime, timezone
from urllib.parse import urlencode


def stamp():
    return datetime.now(timezone.utc).isoformat()


def save_new(path, obj):
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open('x', encoding='utf-8') as f:
        json.dump(obj, f, ensure_ascii=False, indent=2)


def load_jira(path):
    path = Path(path)
    if path.suffix.lower() == '.csv':
        with path.open(encoding='utf-8-sig', newline='') as f:
            rows = list(csv.DictReader(f))
        required = {'Issue key', 'Summary', 'Status', 'Assignee'}
        if rows and not required.issubset(rows[0]):
            raise ValueError('CSV needs Issue key, Summary, Status, Assignee columns')
        return {'capturedAt': None, 'issues': [dict(key=r['Issue key'], summary=r['Summary'],
                 status=r['Status'], assignee=r['Assignee'], description=r.get('Description', ''),
                 comments=[]) for r in rows]}
    obj = json.loads(path.read_text(encoding='utf-8-sig'))
    if not isinstance(obj.get('issues'), list):
        raise ValueError('Expected normalized Jira snapshot with issues array')
    keys = set()
    for issue in obj['issues']:
        if not all(isinstance(issue.get(k), str) for k in ('key', 'summary', 'status')):
            raise ValueError('Each issue needs string key, summary, status')
        if issue['key'] in keys:
            raise ValueError('Duplicate issue key: ' + issue['key'])
        keys.add(issue['key'])
    return obj


def gh_pages(repo, suffix, query=None):
    """Use the user's gh login; never accept a credential on the command line."""
    result = []
    page = 1
    while True:
        params = dict(query or {}, per_page=100, page=page)
        endpoint = 'repos/' + repo + '/' + suffix + '?' + urlencode(params)
        p = subprocess.run(['gh', 'api', endpoint], capture_output=True, text=True, timeout=90)
        if p.returncode:
            # gh stderr can include private content; use an actionable generic error.
            raise RuntimeError('GitHub collection failed; check gh auth status and repository permissions')
        rows = json.loads(p.stdout)
        if not isinstance(rows, list):
            raise ValueError('Expected a GitHub list response')
        result.extend(rows)
        if len(rows) < 100:
            return result
        page += 1


def collect_github(repo, since, until):
    import re
    if not re.fullmatch(r'[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+', repo):
        raise ValueError('Repository must be owner/name')
    for value in (since, until):
        dt = datetime.fromisoformat(value.replace('Z', '+00:00'))
        if dt.tzinfo is None:
            raise ValueError('Dates must include timezone')
    if datetime.fromisoformat(since.replace('Z', '+00:00')) >= datetime.fromisoformat(until.replace('Z', '+00:00')):
        raise ValueError('since must precede until')
    branches = gh_pages(repo, 'branches')
    by_sha = {}
    for branch in branches:
        for commit in gh_pages(repo, 'commits', {'sha': branch['name'], 'since': since, 'until': until}):
            sha = commit['sha']
            if sha not in by_sha:
                by_sha[sha] = {'sha': sha, 'url': commit.get('html_url'),
                              'author': commit.get('author', {}).get('login') if commit.get('author') else None,
                              'gitAuthor': commit['commit']['author'],
                              'message': commit['commit']['message'], 'branches': []}
            by_sha[sha]['branches'].append(branch['name'])
    # Keep all PRs/releases to avoid silently dropping older work merged during this sprint.
    prs = gh_pages(repo, 'pulls', {'state': 'all'})
    releases = gh_pages(repo, 'releases')
    return {'capturedAt': stamp(), 'repo': repo, 'status': 'verified', 'since': since,
            'until': until, 'branches': [b['name'] for b in branches],
            'commits': list(by_sha.values()), 'pullRequests': prs, 'releases': releases,
            'scope': 'Commits on currently accessible branches within window; all accessible PRs and releases. Deleted branches are not reconstructed.'}


def table_text(value):
    return str(value or '—').replace('|', '\\|').replace('\r', ' ').replace('\n', ' ')


def status_changes(previous, current):
    before = {i['key']: i for i in previous['issues']}
    after = {i['key']: i for i in current['issues']}
    changes = []
    for key in sorted(before.keys() | after.keys()):
        if key not in before:
            changes.append((key, 'new in snapshot', after[key]['status']))
        elif key not in after:
            changes.append((key, before[key]['status'], 'absent from snapshot; not evidence of deletion'))
        elif before[key]['status'] != after[key]['status']:
            changes.append((key, before[key]['status'], after[key]['status']))
    return changes


def build(jira, github, out, baseline=None, evidence=None):
    out = Path(out)
    # Fail before writing if destination exists, preserving earlier evidence.
    out.mkdir(parents=True, exist_ok=False)
    issues = sorted(jira['issues'], key=lambda i: int(i['key'].split('-')[-1]))
    counts = Counter(i['status'] for i in issues)
    text = ['# PartUni Sprint 4 Execution Tracking', '',
            'Generated at ' + stamp(),
            'Jira snapshot captured at: ' + str(jira.get('capturedAt') or 'unknown; CSV export time not supplied'), '',
            'This is a current snapshot, not a historical board capture or proof of software completion.', '',
            '## Task status', '',
            'Total: ' + str(len(issues)) + '. ' + ', '.join(k + ': ' + str(v) for k, v in sorted(counts.items())), '',
            '| Task | Title | Jira assignee | Status |', '| --- | --- | --- | --- |']
    for i in issues:
        text.append('| ' + ' | '.join(table_text(i.get(k)) for k in ('key', 'summary', 'assignee', 'status')) + ' |')
    with (out / 'tasks.csv').open('w', encoding='utf-8-sig', newline='') as f:
        writer = csv.writer(f); writer.writerow(['key', 'summary', 'assignee', 'status', 'url'])
        for i in issues:
            # Prevent spreadsheet formula execution in imported titles/descriptions.
            vals = [str(i.get(k) or '') for k in ('key', 'summary', 'assignee', 'status', 'url')]
            writer.writerow(["'"+v if v.startswith(('=', '+', '-', '@', '\t', '\r')) else v for v in vals])
    text += ['', '## GitHub evidence', '']
    if github.get('status') != 'verified':
        text += ['UNVERIFIED: ' + github.get('reason', 'No accessible GitHub snapshot.'),
                 'Unknown commit or PR counts must not be reported as zero.']
    else:
        text += ['Repository: ' + github['repo'], 'Window: ' + github['since'] + ' to ' + github['until'],
                 'Scope: ' + github.get('scope', ''), '', '| SHA | Author | Message | Branches |', '| --- | --- | --- | --- |']
        for c in github['commits']:
            text.append('| '+ ' | '.join(table_text(v) for v in [c['sha'], c.get('author') or c['gitAuthor']['name'], c['message'], ', '.join(c['branches'])])+' |')
        text += ['', 'PR and release details are preserved in github.json; validate authors against the team roster before attribution.']
    if baseline:
        text += ['', '## Changes between available snapshots', '', '| Task | Before | After |', '| --- | --- | --- |']
        text += ['| '+' | '.join(map(table_text, row))+' |' for row in status_changes(baseline, jira)]
        text += ['These changes are differences between snapshots; exact transition times require Jira changelog evidence.']
    text += ['', '## Jira comments as reported evidence', '']
    for i in issues:
        for c in i.get('comments', []):
            text += ['### '+i['key']+' '+str(c.get('created', '')), '',
                     'Reported by '+str(c.get('author', 'unknown'))+'. Not independently verified against GitHub or device tests.', '', c['body'], '']
    text += ['## Evidence still required', '',
             '- Original Sprint 4 board screenshots from 25 November and 28 November; do not backdate screenshots.',
             '- Verified commits and PRs by team member, including the trung branch.',
             '- Actual meeting dates, participants, decisions and action owners.',
             '- Review and approval by Hải; do not mark the execution task Done automatically.']
    manifest = []
    if evidence:
        for p in sorted(Path(evidence).rglob('*')):
            if p.is_file() and p.suffix.lower() in ('.png', '.jpg', '.jpeg', '.pdf'):
                manifest.append({'file': str(p.relative_to(evidence)), 'sha256': hashlib.sha256(p.read_bytes()).hexdigest(),
                                 'captureTime': None, 'note': 'Capture time must be established from source evidence, not file mtime'})
    (out / 'execution.md').write_text('\n'.join(text)+'\n', encoding='utf-8')
    save_new(out / 'jira.json', jira)
    save_new(out / 'github.json', github)
    save_new(out / 'evidence-manifest.json', manifest)


def main():
    p = argparse.ArgumentParser(description=__doc__)
    sub = p.add_subparsers(dest='command', required=True)
    g = sub.add_parser('github');g.add_argument('--repo', required=True);g.add_argument('--since', required=True);g.add_argument('--until', required=True);g.add_argument('--out', required=True)
    b = sub.add_parser('build');b.add_argument('--jira', required=True);b.add_argument('--github');b.add_argument('--out', required=True);b.add_argument('--baseline');b.add_argument('--evidence')
    a = p.parse_args()
    try:
        if a.command == 'github':
            if Path(a.out).exists():
                raise ValueError('Output already exists; choose a new snapshot filename')
            save_new(a.out, collect_github(a.repo, a.since, a.until))
        else:
            github = json.loads(Path(a.github).read_text(encoding='utf-8')) if a.github else {'status': 'unavailable', 'reason': 'GitHub snapshot not supplied'}
            build(load_jira(a.jira), github, a.out, load_jira(a.baseline) if a.baseline else None, a.evidence)
    except (ValueError, OSError, RuntimeError, KeyError, subprocess.TimeoutExpired) as e:
        p.exit(1, 'Tracking failed: ' + str(e) + '\n')


if __name__ == '__main__':
    main()
