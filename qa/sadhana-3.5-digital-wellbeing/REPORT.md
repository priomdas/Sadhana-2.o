# SADHANA 3.5 · Digital Wellbeing

Local review on 22 December 2026. Baseline main 08caa32, the released 3.4 build. No production database operation, push or deployment.

## Web implementation

My Account → My features → Manage features adds one optional switch. Existing Wellbeing, Study, Simple and Advanced settings remain independent. Enabling it opens separate device and privacy views without adding a dashboard widget or primary tab. My Account → Data & privacy also opens these privacy controls. The module uses a lazy route and checks a small status flag in account/report views. No device readings are collected in the browser or installed PWA. There is no manual usage form or Android download link.

Use the device selector and period ending date to view 1, 7 or 30 local dates. The first device is the most recently synced. Personal practice reports include a summary from the most recently synced device for periods up to 30 days. Printed mentor and admin reports use only server-approved fields. Workspace CSV and JSON exports contain no digital records. Personal goals are current targets for reflection. Categories are owner-selected. The module never blocks apps.

- Interactive minutes are distinct from foreground app duration. App percentages divide by recorded app minutes, never screen time. Missing data is unavailable. Recorded zero stays zero. Charts mark partial days. The total includes measured partial minutes. Daily averages and consistency use complete days with screen data. Comparisons require both periods to be complete.
- Balance lists timed Japa, reading, hearing, optional Study, actual sleep and interactive time individually. The activities can overlap. Japa duration uses recorded per-round milliseconds multiplied by count. No time is inferred for untimed rounds.
- Disabling stops uploads and revokes sharing while retaining records. Sync off alone retains access. Per-recipient grants have no default selected fields. One opening covers a fixed report. Rolling access allows subsequent matching windows until UTC expiry. The selected app list is opt-in and no share includes app denominators or excluded package identifiers.
- A trusted verified-adult record is required even for summary sharing. No automatic age inference or user-facing verification exists. An operator must establish the eligibility workflow before use. Existing practice report access alone exposes no digital data.

## Reproduction and results

- Next production build passed using an isolated copy on E. Next detected more than one workspace lockfile.
- npm test passed **26/26**. Local PGlite applied migrations 001–010. Tests exercised direct table denial, altered ownership, roles, default privacy, age unknown, omitted fields, selected apps, preview, dates, one opening, revocation, role removal and regrant, link changes, upload gates, older/duplicate revisions, two devices, disconnection, erasure and account deletion. No hosted Supabase execution.
- Playwright passed **73/73** against the local Next production build. Digital browser tests used intercepted device responses. Public route negative checks covered missing or invalid sessions. Owner and recipient database checks used SQL identities. These are separate tests, not an end-to-end hosted authentication result.
- Run node scripts/digital-audit.mjs http://127.0.0.1:3351 http://127.0.0.1:3348 against the new and baseline local builds. [49 browser checks](checks.json) covered 320, 360, 390, 412, 430, 768 and 1440 CSS px. No document overflow, observed page errors or axe WCAG 2/2.1 A/AA findings in scanned main or dialog regions. Full-page captures hide sticky chrome for stitching. Print media was emulated separately. Keyboard, screen reader, real print pagination and physical-device testing are still needed.

## Visual evidence

All usage values, recipients and device identities in screenshots are **isolated fixtures**. The dashboard, app bars, previews and native-shaped reports are demonstrations of the web renderer only.

| Surface | Evidence |
|---|---|
| Manage features | [Before](390-before-manage.jpg) · [After](390-manage.jpg) |
| My features | [Before](390-before-features.jpg) · [After](390-features.jpg) |
| Availability | [Phone](390-unavailable.jpg) · [Desktop](1440-unavailable.jpg) |
| Weekly report, apps, balance and goals | [Phone](390-dashboard.jpg) · [Tablet](768-dashboard.jpg) · [Desktop](1440-dashboard.jpg) |
| Language and themes | [Bengali large text](320-dashboard.jpg) · [Hindi night](360-dashboard.jpg) |
| Permissions | [Privacy](390-privacy.jpg) · [Mentor preview](390-mentor-preview.jpg) · [Admin preview](390-admin-preview.jpg) |
| Reports | [Personal](390-personal-report.jpg) · [Mentor](390-recipient-mentor.jpg) · [Administrator](1440-recipient-admin.jpg) |
| Print | [Mentor](1440-mentor-print.jpg) · [Administrator](1440-admin-print.jpg) |

## Release gates

1. Review [migration 010](../../supabase/migrations/202612220010_digital_wellbeing.sql), [security](../../SECURITY.md) and the privacy policy. Obtain authorization before hosted changes. Test after 009 in staging. Verify access denial for actual accounts, active and expired grants, repeated report requests, deletion and cross-device settings.
2. Review the trusted adult verification process, retention, incident response, API throttling, redaction and platform policy before enabling real usage collection. Revocation cannot recall delivered copies. Consent changes need connectivity.
3. Follow the [Android handoff](../../docs/DIGITAL-WELLBEING-ANDROID.md). Native permission management, collection, background jobs, offline queue, trustworthy hourly data, hardware coverage and actual Android sync remain future work. No synthetic readings ship in the application. No automatic tracking claim is made.
