# SADHANA V2 mobile refinement

The redesigned workspace puts the daily goal count, recorded Japa and reading, and common logging actions directly below the greeting. The smaller progress surface uses the existing Vrindavan artwork. It represents configured daily habits. The existing Vrindavan, Mayapur and Divine Night themes remain available. Dashboard widgets follow the user’s saved visibility and order.

## Changes by journey

| Journey | Earlier friction | Redesigned experience | Visual comparison |
| --- | --- | --- | --- |
| Home | The greeting artwork and horizontally crowded shortcuts took up the first screen. The daily goal ring lived farther down. | Compact greeting, progress ring, key totals, and a six-action grid. Today’s activities use readable rows. The upcoming routine, weekly chart and verse follow. | [Before](../design-final/mobile/home.jpg) · [After](mobile/home.jpg) |
| Daily Sadhana | Quick logging required travel through a long edit form. | Activity checklist with status and one-tap choices or duration presets. Detailed fields and notes save as drafts while editing. The explicit **Save day** action finishes the draft. | [Before](../design-final/mobile/daily.jpg) · [After](mobile/daily.jpg) · [Quick duration sheet](mobile/quick-reading.jpg) |
| Student Home and Study Hub | A promotional Student Edition card and horizontally scrolling Study Hub tabs obscured academic information. | Student Home shows study minutes, three progress rings, next class and exam, pending work and direct academic shortcuts. Study Hub has a compact overview and a directory for all nine modules. | [Student Home before](../design-final/mobile/recorded-home.jpg) · [Student Home after](mobile/recorded-home.jpg) · [Study Hub before](../design-final/mobile/recorded-study.jpg) · [Study Hub after](mobile/recorded-study.jpg) |
| Japa and Focus | The timer shared space with artwork and standard navigation throughout a session. | The bead counter and manual round controls remain available. A mobile session leads with its timer and controls, and returning Home keeps an active session running. Bead-round completion can vibrate on capable devices when motion is enabled. | [Japa](mobile/recorded-japa.jpg) · [Focus before](../design-final/mobile/focus.jpg) · [Focus running](mobile/focus-active.jpg) |
| Navigation and forms | Supporting destinations, labels and form actions competed for space. | Stable bottom destinations by profile, grouped More sheet with Privacy access, collapsible help, mobile record sheets, compact secondary layouts, and full-height onboarding with reachable actions. | [More before](../design-final/mobile/mobile-menu.jpg) · [More after](mobile/mobile-menu.jpg) · [Onboarding](mobile/onboarding.jpg) |

## Interactions

Counts are interactions on the common path from Home using the previous code and the redesigned browser journeys. Scrolling is excluded. The reading example uses the existing 20-minute default. The new flows can record without entering a book or service name.

| Task | Before | After |
| --- | ---: | ---: |
| Add a completed Japa round | 1 | 1 |
| Mark home Arati attendance | 3 | 2 |
| Record 20 minutes of reading | 4 | 2 |
| Record 15 minutes of completed Seva | 5 | 2 |
| Start a study timer from Student Home | 3 | 2 |

## Verification

The production build, 16 Node tests, and 46 Playwright tests passed. The audit captured 156 screen states without detecting horizontal viewport overflow or uncaught page errors. The 126 automated accessibility scans reported zero violations. The review spans the workspace and sign-in, tablet and desktop at 820 and 1440 pixels, and touch-emulated mobile at 320, 360, 375, 390, 412 and 430 pixels. It includes empty and recorded states, Vrindavan, Mayapur and Divine Night, student and general profiles, Bengali and Hindi. The quick sheet also accepted a valid duration and rejected an out-of-range duration with a focused field at a simulated 390 × 460 viewport. [Audit results](results.json) · [Tablet Home](tablet/home.jpg) · [Desktop Home](desktop/home.jpg) · [Bengali](mobile/bn-home.jpg) · [Hindi](mobile/hi-home.jpg)

Browser tests cover protected workspace routes, the email and Google sign-in request flows, timed sessions, Japa and activity history, offline edits, localization, report permissions, and the new quick-log and student journeys. Database tests exercise the schema and access checks in an embedded database. Production OAuth callbacks, cross-device Supabase sync, physical-device keyboard behavior and haptics, and manual screen-reader testing remain unverified. The localization checks sample surfaces with the existing language dictionaries. The code and screenshots were verified locally.

To regenerate the audit, serve a production build and run `node scripts/design-audit.mjs mobile-refinement-v2 http://127.0.0.1:3005` with `SADHANA_AXE=1` and `SADHANA_STRICT_AUDIT=1`.
