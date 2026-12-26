# Mobile Sprint 5: manual checks

These checks need a person with a phone or emulator. Run them with `EXPO_PUBLIC_USE_MOCKS=false`, first against a local backend with the seed data, then against the VPS. Accounts and IDs are in [test-data.md](../../test/test-data.md).

## Task 5: student profile and apply review (student@partuni.test)
- [ ] Edit the phone number, save, reopen the profile: the value is kept.
- [ ] A bad link URL shows an error under that link.
- [ ] The Apply review shows the profile summary.
- [ ] Edit a field, then go back: "Discard changes?" appears. After saving, going back leaves without the alert.
- [ ] Blank name: the Apply review shows a banner and "Edit profile" works. Confirm is disabled.

## Task 6: my applications (student@partuni.test)
- [ ] The list shows 5 applications.
- [ ] The ACCEPTED filter shows only ...501.
- [ ] ...505 shows "Unavailable".
- [ ] The history of ...501 shows the recruiter's message.
- [ ] Open CV opens the system PDF viewer.

## Task 7: applicants (recruiter@partuni.test)
- [ ] "Software Engineer Intern" shows 2 applicants.
- [ ] ...501 has no Accept or Reject buttons.
- [ ] Accepting 92caee99-... with a message succeeds and the history grows to 2 entries.
- [ ] Deciding the same application from another device or curl makes this screen reload after the 409.
- [ ] Email opens the mail app with the job title as subject. Call opens the dialer.
- [ ] A fast double tap sends one request.
- [ ] "Applicants (n)" opens the list, while the row elsewhere opens the editor.
- [ ] A 403 job shows no Retry.

## Task 8: admin users (admin@partuni.test)
- [ ] The app lands on Users after sign-in and after an app restart.
- [ ] The SUSPENDED filter shows 2 accounts.
- [ ] Reactivate suspended@, then signing in as it elsewhere works.
- [ ] Suspend again with an empty reason: the history shows "Violated app policy".
- [ ] The own admin account shows the "cannot suspend" text and no Suspend button.

## Task 9: publish and CV removal
- [ ] Publishing a new empty job sends no request (check the backend log) and shows highlighted fields and a message.
- [ ] Remove a CV on a second device, then Confirm Apply: the CV leaves the picker, an error shows, and the step returns to prepare.
- [ ] On My CVs, remove an already-removed CV: the message shows and the list refreshes.

Any mismatch between the fake data and the real API: raise a Jira Bug (R6).
