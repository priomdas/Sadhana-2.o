# SADHANA 3.1 local design review

Based on the 3.0 release at 80af817. The review branch is feature/sadhana-3.1-polish. This build uses the existing schema, dependencies, tracking and account permissions.

## Screen comparisons

| Flow | 3.0 | 3.1 |
| --- | --- | --- |
| First viewport | [390 px](before/home-390.jpg) | [390 px](after/home-390.jpg) · [Round and undo](after/quick-round.jpg) |
| Daily practice | [Japa](before/japa.jpg) | [Round beads](after/japa.jpg) · [Time entry](after/japa-entry.jpg) · [Arati](after/arati.jpg) |
| Sleep | [Bedtime](before/bedtime.jpg) | [Bedtime](after/bedtime.jpg) · [Wake-up](after/wake.jpg) |
| Sessions | [Reading](before/reading.jpg) | [Reading](after/reading.jpg) · [Hearing](after/hearing.jpg) |
| Reports | [Analysis](before/analysis-390.jpg) | [Analysis](after/analysis-390.jpg) · [History](after/history.jpg) · [Weekly](after/weekly.jpg) |
| Personalization | [Account](before/account.jpg) | [Account](after/account.jpg) · [Student with Study](after/student-simple.jpg) · [Advanced](after/advanced.jpg) |
| Languages | [Bengali](before/bn-light.jpg) | [Bengali](after/bn-light.jpg) · [Divine Night](after/bn-dark.jpg) · [Large Bengali](after/large-bn.jpg) · [Large Hindi](after/large-hi.jpg) |
| Other sizes | [Desktop](before/home-1440.jpg) | [Empty](after/home-320.jpg) · [Tablet](after/home-768.jpg) · [Desktop](after/home-1440.jpg) · [Landscape](after/landscape.jpg) |

## Interaction counts

Counts start from Home unless stated. Scrolling and text entry are described separately.

| Task | 3.0 | 3.1 |
| --- | --- | --- |
| Log one round at 390 px | Scroll, 1 tap | 1 tap above the fold |
| Mark Mangal Arati | 1 tap | 1 tap |
| Open the 108 counter from the Japa section | Expand tools, then tap | 1 tap |
| Log a preset hearing, reading or Seva session | 2 taps each | 2 taps each |
| Open the seven-day chart | Analysis, scroll, expand | Tap Analysis |
| Export CSV from Analysis | 1 tap | 2 taps via Export |
| Edit bedtime | Open, choose time, save | Open, choose time, save |

The focused 320 px Chrome test took 1,067 ms for eight automated actions covering one round, attendance and three preset sessions. Automation includes page interaction waits and excludes human reading, decisions and manual scrolling. The 30-second human target needs a usability study.

## Verification

- Production build succeeded. Next.js detected multiple lockfiles in the nested local build directory and issued a workspace-root warning.
- 21 Node and embedded database tests passed. They cover historical goal changes, overnight rest, daylight saving time, duration accounting, ownership and report permissions.
- 56 Playwright tests passed, including all four Student combinations, registration and Google handoff fixtures, offline recovery, Japa counter and timer, undo, chart data and CSV. An earlier run caught first-open offline Analysis failing after code splitting. Restoring the initial import fixed it.
- [32 baseline states](before.json) and [33 refined states](after.json) were captured with isolated records at 320, 360, 375, 390, 412, 430, 768, 1024 and 1440 px, plus 844 × 390 landscape. The final scan found no viewport overflow, uncaught page errors or axe violations under wcag2a, wcag2aa and wcag21aa in the scanned scopes. The dark attendance contrast issue found during review was corrected.
- The local demo check measured a 125 × 44 px quick action at 390 px. Focused input visibility at a simulated 385 px viewport height, Escape, month paging and browser Back passed.
- To reproduce, start a production build locally and run `node scripts/polish-audit.mjs http://127.0.0.1:3312 after` using the local build address. The script uses synthetic workspace data and a fixed date. Run the same script with the previous build URL and the final argument `before` for baseline captures.

## Design assessment

Subjective review of the captured screens and measured interactions.

| Category | Score | Evidence and remaining limits |
| --- | --- | --- |
| Visual quality | 17/20 | Clearer section hierarchy, with some wrapping at narrow widths |
| Ease of use | 18/20 | Round and attendance visible immediately, extra tap for export |
| Accessibility | 12/15 | Contrast and reflow checks passed. Manual screen-reader validation pending |
| Essential practice | 14/15 | Shared logging and correction tests passed. Human timing pending |
| Mobile layout | 9/10 | Nine widths and landscape checked. Physical keyboards pending |
| Analysis | 8/10 | Historical targets and gaps shown. Long ranges require paging |
| Interaction | 4/5 | Undo, active controls and reduced motion covered. Physical touch testing pending |
| Performance | 4/5 | Lightweight CSS charts and no new dependencies. Budget Android profiling pending |
| Total | 86/100 | Local assessment |

The overall progress figure reflects visible tracked goals. Japa bars show a dash for a day with no practice record and zero for a logged day without rounds. Historical Japa goals use saved goal history. Sleep comparisons use current goals, as stated in the interface. The local demo uses sample accounts. Live OAuth completion, hosted Supabase persistence, physical devices and full WCAG 2.2 AA conformance remain unverified for this build.
