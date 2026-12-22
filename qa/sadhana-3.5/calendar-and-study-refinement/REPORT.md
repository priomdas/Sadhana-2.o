# SADHANA 3.5 · Calendar and study refinement

Local production build from the fc1b51a baseline. The screenshots use synthetic accounts and a fixed February 2027 clock for calendar coverage. No production data, migrations or deployments were used.

## Calendar

Month and upcoming views reuse saved city and year documents, imported GCal data and personal calendar records. Personal entries remain editable in selected-day details. The city clock determines which observances are upcoming. The owner-supplied Narottama Kirtan Mohotsava is a single all-day record with an inclusive 19–21 February 2027 range. Its stable ID is independent of city refreshes. No matching owner entry for 2026 existed in the baseline. No recurrence, location, registration or times were inferred.

- [Before, WebKit](before-webkit/390-calendar.jpg) · [After, WebKit](after-webkit/390-calendar.jpg) · [Day 3](running/day-three.jpg)
- [Bengali](after-chrome/320-calendar.jpg) · [Hindi night theme](after-webkit/360-calendar.jpg) · [Desktop](after-chrome/1440-calendar.jpg)

## Academic study

The duration sheet converts separate hour and minute fields to the existing minutes field. Presets replace both inputs. A valid session is positive and at most 24 hours, with minutes below 60. A submission guard prevents double saves. Corrections retain the record ID. The history uses seven or thirty days ending on the date selector. Bars use the same daily sums as the tracker. No new storage, authorization or Digital Wellbeing input path was added.

The old mobile heading, automatic close-button focus and single minutes input were visible in the baseline. The reported iPhone date clipping was not reproduced in desktop WebKit or Chrome. Shared date sizing now constrains the field, grid track and native editor. An intermediate build stretched the sheet to 763 px on an 812 px viewport. With fit-content, at 390 px width the sheet measures 442 px around 440 px of content in both engines. The short-height scenario simulates reduced space and scrolls the save button into view.

- [Study before](before-webkit/390-study.jpg) · [Study after](after-webkit/390-study.jpg) · [Bengali large text](after-chrome/320-study.jpg)
- [Sheet before](before-webkit/390-sheet.jpg) · [Sheet after](after-webkit/390-sheet.jpg) · [90 minutes](running/duration.jpg) · [Short viewport](after-webkit/320-short.jpg)

## Running version

The existing [release configuration](../../../src/release.mjs) provides the client label, document metadata, worker URL and notice revision. Increment the version for a new build and revision for a new acknowledgement. Historical 3.3 notes are expandable. No release date was inferred. A waiting worker activates through the browser lifecycle after the previous clients close. There is no forced reload or speculative update banner. The worker checks shell version metadata and caches immutable asset paths. It does not clear authentication or IndexedDB.

[Login](running/login.jpg) · [Registration](running/signup.jpg) · [Account](running/account.jpg) · [About](running/help.jpg) · [What's new](running/release.jpg)

## Verification and limits

- Next production build passed. 32 Node tests passed including isolated database coverage and date boundaries in Dhaka and Kolkata.
- 86 browser tests passed in the main run. Two additional distinct cases passed separately, covering worker replacement and narrow date fields in Calendar, Planner, assignments, exams and Analysis. The worker test installed a replacement URL for the same local build and checked that a running study timer and unsubmitted minutes remained intact.
- [Chrome measurements](after-chrome/checks.json) and [WebKit measurements](after-webkit/checks.json) cover 320, 360, 375, 390, 412, 430, 768 and 1440 CSS pixels. Across 64 final observations no horizontal page overflow, dialog width clipping or academic date field overrun was measured. [Chrome baseline](before-chrome/checks.json) · [WebKit baseline](before-webkit/checks.json). Run scripts/refine-audit.mjs with a local URL, stage and chrome or webkit.
- Browser emulation on Windows does not verify physical iPhone Safari, installed iOS PWA, Android hardware, a real virtual keyboard, or a cross-release production upgrade. Imported festival data was exercised with fixtures, not independently validated against temple publications.
