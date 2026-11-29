import unittest
import tempfile
import json
from pathlib import Path
from unittest.mock import patch
import sys
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from tracker import build, load_jira, status_changes, collect_github, gh_pages


class TrackingTests(unittest.TestCase):
    def jira(self, status='In Progress'):
        return {'capturedAt':'2026-11-27T12:00:00Z','issues':[{'key':'SCRUM-49','summary':'Execution | Tracking','status':status,'assignee':'Nguyen Thong','comments':[]}]}

    def test_unknown_github_is_not_zero(self):
        with tempfile.TemporaryDirectory() as d:
            out=Path(d)/'out';build(self.jira(),{'status':'unavailable'},out)
            text=(out/'execution.md').read_text()
            self.assertIn('UNVERIFIED',text);self.assertNotIn('0 commits',text);self.assertIn('Execution \\| Tracking',text)
            with self.assertRaises(FileExistsError):build(self.jira(),{},out)

    def test_status_diff_does_not_invent_history(self):
        self.assertEqual(status_changes(self.jira(),self.jira('Done')),[('SCRUM-49','In Progress','Done')])
        self.assertIn('not evidence of deletion',status_changes(self.jira(),{'issues':[]})[0][2])

    def test_duplicate_keys_rejected(self):
        with tempfile.TemporaryDirectory() as d:
            p=Path(d)/'jira.json';j=self.jira();j['issues']*=2;p.write_text(json.dumps(j))
            with self.assertRaises(ValueError):load_jira(p)

    def test_csv_formulas_are_escaped(self):
        with tempfile.TemporaryDirectory() as d:
            j=self.jira();j['issues'][0]['summary']='=HYPERLINK("bad")';out=Path(d)/'out';build(j,{},out)
            self.assertIn("'=HYPERLINK",(out/'tasks.csv').read_text(encoding='utf-8-sig'))

    @patch('tracker.gh_pages')
    def test_commits_deduped_across_branches(self, pages):
        commit={'sha':'abc','commit':{'author':{'name':'Member'},'message':'feat'},'author':None}
        pages.side_effect=[[{'name':'main'},{'name':'trung'}],[commit],[commit],[],[]]
        r=collect_github('team/Partuni','2026-11-16T00:00:00Z','2026-11-28T00:00:00Z')
        self.assertEqual(len(r['commits']),1);self.assertEqual(r['commits'][0]['branches'],['main','trung'])

    @patch('tracker.subprocess.run')
    def test_api_failure_is_not_empty_success(self, run):
        run.return_value.returncode=1
        with self.assertRaises(RuntimeError):gh_pages('team/Partuni','commits')

    @patch('tracker.subprocess.run')
    def test_pagination(self, run):
        run.return_value.returncode=0
        run.side_effect=[type('Response',(),{'returncode':0,'stdout':json.dumps([{}]*100)})(),type('Response',(),{'returncode':0,'stdout':'[]'})()]
        self.assertEqual(len(gh_pages('team/Partuni','branches')),100)
        self.assertIn('page=2',run.call_args_list[1].args[0][-1])

    def test_timezone_required(self):
        with self.assertRaises(ValueError):collect_github('team/Partuni','2026-11-16','2026-11-28')

if __name__=='__main__':unittest.main()
