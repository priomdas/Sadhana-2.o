# Feature checklist

## SADHANA 3.5 · Digital Wellbeing local review

- [x] Optional account feature in Simple and Advanced, off by default, no Home tab or manual time entry. Browser and PWA availability states, optional goals, cloud controls and deletion.
- [x] Private schema, revisioned per-device aggregate RPC, account isolation, voluntary sharing without age verification (migration 013), dated and one-opening permissions, recipient-specific application selection, projection, revocation and access audit. Exercised locally in PGlite.
- [x] Daily, 7-day and 30-day views, app categories and targets, Digital & Spiritual Balance and authorized report/print integration. UI checked with isolated fixtures in English, Bengali and Hindi.
- [ ] Hosted migration 013, staging checks with authenticated users and a privacy review.
- [ ] Android collection, real Usage Access, native offline queue, metric reliability and physical device tests. See [Android handoff](docs/DIGITAL-WELLBEING-ANDROID.md) and [QA report](qa/sadhana-3.5-digital-wellbeing/REPORT.md).

## SADHANA 3.4 local review

- [x] Compact Advanced Home, up to six quick actions, configurable weekly review and responsive Study Today.
- [x] One devotional progress indicator, scoped Japa averages and attendance coverage, effective historical targets and isolated SQL checks.
- [x] Unified Advanced analysis navigation, Japa default, existing routes and Bengali small-screen labels.
- [x] Local build, 23 model/database tests, 67 browser tests and [responsive comparisons](qa/sadhana-3.4/REPORT.md).
- [ ] Hosted staging checks, physical devices, [voluntary pilot](qa/sadhana-3.4/PILOT-TESTING.md), owner approval and production release.

## SADHANA 3.1 local review

- [x] One-tap Japa from Home, shared undo, round beads, period totals and direct counter access.
- [x] Moon-to-sun rest timeline, optional recorded sleep, quick attendance and clearer session entry.
- [x] Period overview, seven-day chart with historical targets, selectable dates, compact history and grouped exports.
- [x] Module switches, reading-size checks, Bengali and Hindi copy and local save feedback.
- [x] Isolated production build, 21 Node and database tests, 56 browser tests and 33 rendered states. [Screenshots and verification](qa/sadhana-3.1-polish/REPORT.md)
- [ ] Physical keyboards, assistive technology, hosted authentication and real cross-device sync for 3.1.

## SADHANA 3.0 review branch

| Area | Implemented in the review branch | Verification boundary |
| --- | --- | --- |
| Experience | Simple Home, Advanced dashboard, independent lifestyle and module preferences, all four Study combinations, account controls and guided setup | Hosted cross-device sync requires a staging account. |
| Essential practice | One-tap attendance, date-aware Japa with exact or grouped times, multiple hearing, reading, and Seva sessions, private reflection, and configurable devotional activities | Physical-device input and screen-reader sessions remain pending. |
| Sleep | Shared wake-date rest records, legacy compatibility, independently recorded sleep and estimated rest, time-zone and DST handling, and optional daily reminders | One linked rest interval per wake date. Browser alerts use the existing open-app delivery mechanism. |
| Basic Analysis | Periods, recorded-day and goal denominators, time bands, attendance, duration summaries, sleep metrics, weekly display, history, print and CSV | Historical dates with unknown goals stay outside target totals. Sleep target counts use current target clocks. |
| Connected features | Existing calendar sources, account access, mentor reports and role rules. Migration 008 adds generic attendance to the existing report allowlists. | Apply migration 008 to staging and verify with authorized accounts before rollout. |
| Update notice | Existing accounts see a release notice after the workspace opens. The acknowledgement syncs in account preferences and the notice can be reopened from My Account. | Verify acknowledgement across devices on the staging deployment. |

See the [review report](qa/sadhana-3-simplified/REPORT.md) for test results and screenshots.

Coverage is mapped to the numbered sections in the supplied brief. The workspace requires a verified account. Both migrations are installed on the Sadhana Supabase project. Individual hosted sign-in and sync flows still need end-to-end verification.

## Foundation continuation

| Status | Requirements |
| --- | --- |
| Implemented and verified locally | Four-step guided setup, all six lifestyle choices, editable daily practice goals, personalized navigation and report defaults, dated routine templates, dashboard widget selection, daily inbox reminders, locale preview during setup, and persistence across reloads. The private profile, routine, and reminder records were also verified through the existing PostgreSQL write function and owner policies. |
| Implemented with hosted verification pending | Live email link delivery, verification resend, sign-in, and synchronization of profile, routine, and reminder changes across devices. |
| Partially implemented | Bengali and Hindi coverage includes guided setup, navigation, dates, and selected shared labels. Mentor Connect can be opened from setup and still requires its own account, eligibility, and consent flow. |
| Outstanding | Optional phone authentication, full translations across every screen and validation message, and hosted integration tests for email, OAuth, and cross-device synchronization. |

## Master brief coverage

| Brief | Working behavior | Remaining scope |
| --- | --- | --- |
| 1–5 · Product and design | Original responsive dashboard and artwork, three themes, light/dark/system appearance, local persistence, icon set, accessible dialogs, reduced motion | Full animation, skeleton and WCAG audit coverage. The app uses Next.js App Router, React, CSS and JSX. The suggested Tailwind, shadcn/ui, TypeScript and motion stack was not adopted. |
| 6 · Authentication | Guests see the account screen. The workspace and its APIs require a verified registered session. Email registration, verification and resend, password sign-in, remembered session preference, password recovery, Google OAuth integration, logout and account deletion have app flows. Successful email signup verification opens guided setup. | Activate the Google provider with a Google OAuth client. Verify hosted email delivery, OAuth consent and callback, and account deletion. Optional phone sign-in remains open. |
| 7 · Onboarding | Four-step setup, six lifestyles with tailored recommendations, optional profile fields and routine, default practice goals and wake/sleep times, reminder selection, theme, language, widgets, and an optional handoff to Mentor Connect. Inline usage notes appear across all 20 workspace screens and follow the active Planner, Focus, Study Hub, and Settings views. Notes are available in English, Bengali, and Hindi. Settings → Appearance can hide or restore notes across the workspace. Shared form labels distinguish required and optional inputs. | Phone capture, fully embedded mentor invitation, and full language coverage across the app |
| 8 · Dashboard | Compact greeting and date, daily progress, direct practice logging, profile-relevant weekly chart, upcoming routine, verse, student goals and saved widget visibility/order | Event and milestone previews, mentor feedback cards, custom goal summary and automatic rotating verses |
| 9 · Daily Sadhana | Activity checklist, quick attendance and duration controls, automatic chanting totals, day navigation, saved drafts, advanced activity fields, notes, print, linked history and individual chanting target | Routine configuration duplication and broader goal controls for built-in activities |
| 10 · Japa | Persistent 108-bead counter with automatic round logging and undo, daily progress ring, manual single and batch entries, timestamps, morning deadline, history, focus timer, optional sound and daily-goal milestones | Dedicated session analytics and lotus bloom illustration beyond the animated completion state |
| 11 · Grantha Adhyayan | Bookshelf, custom books and local covers, manual and timed sessions, pages, chapter or verse, notes, bookmarks, completed collection, reading stats and Daily Sadhana totals | Full month-by-month trends, resume exact reading position inside a reader and private highlights |
| 12 · Analytics | Six period filters, recorded-data totals, profile-sensitive initial chart metric, previous period comparison, bar chart, heatmap drill-down, CSV and browser print/PDF | Custom PDF activity selection, full chart variety, routine trend analytics and richer report formatting |
| 13–14 · Student Edition | Student dashboard rings, upcoming class and exam, pending work, study target and focus, and a directory for subjects, timetable, attendance, assignments, exams, study logs, notes, GPA and skills. Existing timetable import, task views, checklist topics and small attachments remain available. | Timetable drag and class reminders, semester entities, linked academic attachments, richer task calendars, target GPA planning and detailed student analytics |
| 15 · Lifestyle modes | Nine named templates plus Exam Emergency, dated activation and expiration, historical mode schedules, editable study/reading targets and protected chanting commitments | Per-mode widget, reminder, activity, and schedule overrides |
| 16–17 · Routine and Japa Planner | Daily and weekly agenda, recurring blocks, academic timetable integration, drag one-off entries between days, overlap checking, available windows, planned rounds and duration estimates. Six profile templates start from their chosen date and yield to saved events and classes. | User-defined reusable templates and schedule duplication, cross-day recurrence checks, automatic distribution and unfinished-round reassignment |
| 18 · Focus | Japa, reading, and study timers, timestamp-based reload recovery, pause and resume, stopwatch, Pomodoro work and break, session notes, and synchronization to module records | Ambient sounds, full-screen takeover, separate long-break presets, and richer session history |
| 19–20 · Exams and wellbeing | Emergency mode attributes, next exam and pending work, wellbeing records and goals, private mood, sleep and intake | Full Emergency Mode dashboard, recovery plan, trend charts and detox goals |
| 21 · Mentor Connect | Existing connections and pending requests appear first. Suggestions exclude mentors with existing outgoing connections by account ID. Adult opt-in, acceptance and revocation, optional manual snapshots, consent-based reports and persistent inbox notifications remain available. | Apply migration 007 for account-ID matching in hosted suggestions. Verify hosted notifications between accounts after migration 005. |
| 22 · Community | Published temple, campus, study, and seva groups, member join/leave and group moderation | Invite-only groups, events and announcements, group sessions, volunteer assignment, blocking and aggregates |
| 23 · Calendar | Monthly calendar, daily practice progress, personal events, direct GCal-based schedules for Dhaka, Mayapur and Kolkata, and optional city-specific iCalendar imports | Additional city and year coverage, automatic refresh of saved schedules, and observance reminders |
| 24–25 · Resources and Seva | Linked authorized reading pages, verse paraphrase, bookmarks and search. Seva categories, scheduled and completed service, history and month totals | Curated kirtan, lecture playback and playlists, temple seva opportunities, registration and volunteer management |
| 26–27 · Journal and achievements | Private searchable reflection text, tags and mood, dates, draft recovery and exports. Daily Japa milestones and achievement progress | Rich-text journal, explicit sharing links, complete badge catalog and permanent unlocks for all badges |
| 28–30 · Journey and insights | Annual story cards, manual/automatic playback, PNG and browser PDF export, optional academic totals, milestones and computed period comparisons | Complete student report statistics, tailored report illustrations, monthly journey and detailed rule library |
| 31–35 · Notifications, settings, PWA | Bell popup with unread count, All and Unread filters, and a shared inbox for mentor activity, role changes, and due reminders. One-off and daily reminders keep per-occurrence read, snooze, and delivery state. Notification settings include quiet hours and browser alerts while open. Workspace features include profile-sensitive navigation, theme and goals, localized setup and partial EN/BN/HI copy, browser installation, offline edits in an open authenticated session, timer recovery, sync queue and conflict choice. | Background Web Push, pagination beyond the latest 50 account notifications, browsable history of previous daily reminder occurrences, complete language coverage, broader profile settings and cross-device integration tests |
| 36–39 · Data, security and performance | PostgreSQL documents with owner-only RLS, relational connected features, origin checks, audit events, recovery queue, accessible controls and responsive smoke tests | Normalized per-module data tables, full accessibility/performance review, managed private object storage and public deployment hardening |
| 40–41 · Landing and Admin | Public welcome page, group publishing, moderation, aggregate usage and audit list. The Super Admin can assign roles independently. Admins can view and print weekly and monthly per-user practice reports. | Apply migration 004 and verify hosted reports with synced data and accounts for each role. Temple, calendar, and resource administration remain open. |
| 42–46 · Verification and delivery | Automated logic, migration and browser tests, screenshots, source, app assets, setup and privacy docs | Hosted Supabase auth and sync verification, full deployment and complete end-to-end acceptance |


## SADHANA 3.2 Account refinement

- [x] Compact profile hub and categorized personal navigation.
- [x] Dedicated experience, spiritual goals, activities, enabled tools and feature management pages.
- [x] Appearance/language previews and dedicated readability/animation controls.
- [x] Existing notification, profile, privacy, export and account-deletion functionality retained.
- [x] Role-based management destinations with existing server authorization.
- [x] EN/BN/HI account labels and theme support.
- [x] Local production build, 59 browser tests and 21 data/logic tests passing.
- [x] Before/after screenshots and 30 automated visual/accessibility checks.
- [ ] Owner approval and hosted release verification.
- [ ] Physical-device assistive-technology and installed-PWA checks.

See qa/sadhana-3.2-account-refinement/REPORT.md for evidence, routes and limitations.


## SADHANA 3.3 local review

- [x] Shared daily logging, Japa, rest and progress on both Home screens.
- [x] Advanced tool directory, mobile account access and preserved optional dashboard widgets.
- [x] Shared analysis summary with detailed report disclosure and sleep averages.
- [x] Study directory, mobile sizing, typography and Bengali/Hindi label improvements.
- [x] Local build, 60 browser tests, 21 data/logic tests and visual comparisons.
- [ ] Physical device and hosted verification, owner review and deployment.

See [3.3 evidence](qa/sadhana-3.3-unified-experience/REPORT.md).

## SADHANA 3.5 additional requirements

- [x] Student opt-in, independent of Study Management, shared manual and timed sessions, goals, corrections and study history.
- [x] Personal summaries, Digital & Spiritual Balance, scoped connected reports and print layout.
- [x] Custom activity controls, confirmation, preserved history and stale preference protection.
- [ ] Hosted migration 011, authenticated multi-device and print verification before rollout.

## 3.6.0 reporting candidate

- [x] Personal reports in both modes, four presets and account-scoped custom templates.
- [x] Metric-specific averages, coverage, comparison, daily detail, charts and A4 print view.
- [x] Detailed mentor and administrator projections and selected administrator groups, tested locally with fixtures and database policies.
- [ ] Hosted staging verification, real mobile print checks and production approval. See [QA](qa/sadhana-3.6-smart-reporting/REPORT.md).
