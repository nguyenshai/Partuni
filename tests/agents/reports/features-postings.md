# Unit testing agent: features/postings

- Component: `mobile/src/features/postings/api.ts`, `mobile/src/features/postings/components/JobActions.tsx`, `mobile/src/features/postings/components/JobForm.tsx`, `mobile/src/features/postings/hooks/useJobEditor.ts`, `mobile/src/features/postings/hooks/useMyPostings.ts`, `mobile/src/features/postings/jobForm.ts`, `mobile/src/features/postings/screens/JobEditorScreen.tsx`, `mobile/src/features/postings/screens/MyPostingsScreen.tsx`, `mobile/src/features/postings/types.ts`
- Test script: `mobile/src/__tests__/generated/features-postings.generated.test.tsx`
- Run at: 2026-12-26 11:31, 2.2 minutes
- Repairs used: 0 of 2
- Cases: 70/70 passed, 9 source files
- Result: **Passed**

| Test case | Result |
| --- | --- |
| api api listMyJobs requests all states or one state | Passed |
| api api getMyJob encodes the id | Passed |
| api api write calls use the expected method, path and body | Passed |
| api api deleteJob resolves with nothing | Passed |
| api api errors are passed to the caller | Passed |
| types types lists employment types and work arrangements in display order | Passed |
| jobForm jobForm toForm maps a full job | Passed |
| jobForm jobForm toForm fills defaults for missing values and keeps a zero salary | Passed |
| jobForm jobForm deadlineToSend keeps an unchanged deadline and converts a changed one | Passed |
| jobForm jobForm buildInput normalizes text, skills, money and slots | Passed |
| jobForm jobForm buildInput accepts an empty draft and equal or zero salaries | Passed |
| jobForm jobForm buildInput rejects bad dates, decimals and a reversed range | Passed |
| jobForm jobForm publishProblems reports every required field of an empty form | Passed |
| jobForm jobForm publishProblems requires the deadline to be strictly after now | Passed |
| JobActions JobActions primary action publishes when state is null | Passed |
| JobActions JobActions primary action publishes when state is DRAFT | Passed |
| JobActions JobActions primary action saves when state is PUBLISHED | Passed |
| JobActions JobActions primary action saves when state is CLOSED | Passed |
| JobActions JobActions primary action is disabled while busy | Passed |
| JobActions JobActions offers only save draft for a new job | Passed |
| JobActions JobActions offers delete for a draft | Passed |
| JobActions JobActions offers close for a published job | Passed |
| JobActions JobActions reopens a closed job and shows the deadline error | Passed |
| JobActions JobActions locks the reopen controls while busy | Passed |
| JobForm JobForm sends each text field under its own key | Passed |
| JobForm JobForm updates choices and slots through setForm | Passed |
| JobForm JobForm shows values, salary unit, length limits and errors | Passed |
| JobForm JobForm blocks input when disabled | Passed |
| useJobEditor useJobEditor starts a new job for params {} | Passed |
| useJobEditor useJobEditor starts a new job for params {"id":""} | Passed |
| useJobEditor useJobEditor starts a new job for params {"id":["a","b"]} | Passed |
| useJobEditor useJobEditor loads an existing job | Passed |
| useJobEditor useJobEditor reports a load error and retries | Passed |
| useJobEditor useJobEditor ignores a stale load after the id changes | Passed |
| useJobEditor useJobEditor set changes one field | Passed |
| useJobEditor useJobEditor save creates a draft, then updates the same job | Passed |
| useJobEditor useJobEditor save of a published job says changes saved | Passed |
| useJobEditor useJobEditor is busy while saving | Passed |
| useJobEditor useJobEditor save stops on format errors | Passed |
| useJobEditor useJobEditor warns of a possible duplicate when creating gets no response | Passed |
| useJobEditor useJobEditor gives no duplicate warning when updating | Passed |
| useJobEditor useJobEditor shows server field errors | Passed |
| useJobEditor useJobEditor publish checks rules before sending anything | Passed |
| useJobEditor useJobEditor publish stops on format errors | Passed |
| useJobEditor useJobEditor publish saves and then publishes | Passed |
| useJobEditor useJobEditor keeps the saved draft when publishing fails | Passed |
| useJobEditor useJobEditor close asks first and then closes | Passed |
| useJobEditor useJobEditor close failure shows the message | Passed |
| useJobEditor useJobEditor close, reopen and delete do nothing for an unsaved job | Passed |
| useJobEditor useJobEditor reopen rejects a badly formed date | Passed |
| useJobEditor useJobEditor reopen sends the deadline and clears the field | Passed |
| useJobEditor useJobEditor reopen maps server fields {"deadline":"Must be future"} | Passed |
| useJobEditor useJobEditor reopen maps server fields {"title":"Required"} | Passed |
| useJobEditor useJobEditor delete goes back after success | Passed |
| useJobEditor useJobEditor delete stays on failure | Passed |
| useMyPostings useMyPostings loads jobs on focus and reloads | Passed |
| useMyPostings useMyPostings exposes a load error | Passed |
| JobEditorScreen JobEditorScreen shows a spinner while loading | Passed |
| JobEditorScreen JobEditorScreen shows a load error with retry | Passed |
| JobEditorScreen JobEditorScreen shows the create layout for a new job | Passed |
| JobEditorScreen JobEditorScreen shows publish problems | Passed |
| JobEditorScreen JobEditorScreen links to the company profile on a company error | Passed |
| JobEditorScreen JobEditorScreen shows a draft without applicants | Passed |
| JobEditorScreen JobEditorScreen shows badges and opens applicants | Passed |
| MyPostingsScreen MyPostingsScreen shows loading text | Passed |
| MyPostingsScreen MyPostingsScreen shows the empty state and creates a job | Passed |
| MyPostingsScreen MyPostingsScreen shows an error and retries | Passed |
| MyPostingsScreen MyPostingsScreen lists postings with their details | Passed |
| MyPostingsScreen MyPostingsScreen opens the editor or the applicants | Passed |
| MyPostingsScreen MyPostingsScreen header signs out after confirmation | Passed |
