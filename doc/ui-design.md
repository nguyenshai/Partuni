# UI Design

Sources: *UI Design.pdf (PA3, SCRUM-29)* and the PA4 decision D3.

- **Figma design and clickable prototype:** <https://www.figma.com/design/lBDwPh0CZblXHSsXxXLQ0N/PartUni?node-id=0-1>
- **Chosen style (D3): Option 1, Classic (blue).** The mobile code follows this style.
- Status wording: the UI uses **Pending** (not "Submitted") for a new application. Minh updates the UI documents to match.

## Key use cases
The use cases the UI focuses on are **UC09 Apply for job**, **UC12 Manage job postings** and **UC15 Update application status** (Plan v0.3). PA4 builds UC09 and UC12 end to end (D1). PA3 compared two options for the main screen and the UC09 flow:

### 01 Explore Jobs (UC06 Search jobs)
| | Option 1 — Classic ✅ | Option 2 — Editorial |
|---|---|---|
| Goal | Help students find open jobs that fit their needs | Help students discover relevant opportunities from the home screen |
| Content | Search bar, filters, AI matching shortcut*, job cards with employer, role, location and deadline | Bold discovery header, prominent search field, quick role filters, employer-focused job cards |
| How to use | Search by keyword, narrow with filters, tap a card to see details (UC08) | Enter a keyword, choose a role category, select a job card |

\* AI job matching is a future extension (D2). The shortcut is a placeholder and is not functional in the current build.

### 02 Apply for Job (UC09 Prepare application)
| | Option 1 — Classic ✅ | Option 2 — Editorial |
|---|---|---|
| Goal | Prepare an application with one saved PDF CV | Make choosing a CV and preparing the application easy to follow |
| Content | Profile summary, selected PDF CV, CV library button, optional cover note, review action | Step indicator, profile card, list of saved PDF CVs, optional cover note, fixed review button |
| How to use | Check the profile, choose the PDF CV, optionally add a note, tap **Review application** | Pick one PDF from the library, add an optional note, continue to review |

### 03 Review Application (UC09 Confirm submission)
| | Option 1 — Classic ✅ | Option 2 — Editorial |
|---|---|---|
| Goal | Let students check their details before submitting | Give students a confident final check before applying |
| Content | Compact summary of the job, contact details, PDF CV, optional cover note and the Pending status rule | Final-step indicator, job and company card, structured profile and CV summary, Pending notice |
| How to use | Review, go back to fix anything, or tap **Confirm submission**. The status starts as Pending. | Check the job and CV, tap **Confirm application**. Only one application per job is allowed. |

## Interaction rules shown in the UI
- Apply is disabled for closed, expired or hidden jobs. If the student already applied, it becomes a link to the existing application (UC08).
- Every failed request shows a clear message and a retry option. A failed refresh is never shown as an empty list.
- After a confirmed submission, the student sees the Pending application. A retry never creates a second one.
- The CV picker lists only valid PDFs from the student's library (≤ 10 MB each).
