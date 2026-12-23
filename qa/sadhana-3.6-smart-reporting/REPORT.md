# SADHANA 3.6.0 • Smart reporting QA

23 December 2026 · Local release candidate · Single-temple pilot

## What changed

Simple Analysis, Advanced Analytics, approved detailed mentor connections and Administration use the same report dialog. Administrators can combine up to 12 authorized people. Four presets and saved templates select metrics, period type and display options. Dates, recipients, app identities, grants and report values are not saved in templates. Compact mode omits graphs and daily detail. Detailed mode adds both. Print / PDF uses the browser's print dialog.

## Counting rules

- Date ranges include both ends, up to 366 days. Select the last day of a month or year for the entire calendar period. Other end dates give rolling intervals. Comparisons show the previous interval with its own coverage.
- Each metric has its own denominator. Blank entries count as missing. Explicit zeroes and missed activities count as records. Exempt dates do not contribute. Five recorded days with 80 rounds give 16 per recorded day and two missing days in a week. Attendance divides attended by recorded. Goal rates compare recorded values against known positive targets on applicable days.
- Clock times use a circular mean. Rest and actual sleep are separate durations. Japa duration uses timed rounds only. Before-target counts require sufficient timing information. Saved Japa targets and dated changes to academic targets and chanting deadlines take precedence. Where older preferences lack history the current setting is a fallback.
- Student tracking uses existing study sessions once. Management alone does not enable the new academic section. Archived custom activities stop at the archive date. Text notes are excluded. Legacy records cannot establish unknown creation dates or recover permanently erased data.
- Group totals sum the selected members' recorded values. The per-person figure averages contributing members' totals. The daily mean weights recorded person-days equally. Participants and coverage are metric-specific. There is no ranking.
- Personal device data comes from the first synchronized device, in blocks of up to 62 days. Partial screen time contributes to totals but only complete days contribute to the mean. Device data is optional and excluded from groups.

## Access and export

Migration 012 replaces the existing private practice projection after 011. Existing role, RLS and consent boundaries remain. Each remote source is requested individually. A restricted weekly summary or old schema cannot open a detailed report. Lifestyle, custom fields and private notes stay outside shared projections. Digital fields require the independent recipient and period grant. A single-use view can be consumed before printing. A fresh server request at export may therefore deny access. Remote previews expire after two minutes and are invalidated when hidden. Revocations cannot recall prior copies.

## Local evidence

Tests used isolated fixtures, browser route interception and local PGlite with migrations. No production account, database migration or deployment was used.

- Production build succeeded. Node tests passed 39/39, including SQL permission changes, missing versus explicit zero, historical goals, management without tracking, archived fields, group coverage, midnight and leap dates.
- Playwright passed 95/95 on the full regression run before the final management-only exclusion. After that change the final build passed all 18 targeted Playwright tests for academic tracking, role management and smart reporting. Browser tests cover report selection, saved templates, comparison, group reporting, denied export after revocation, existing logging, calendar, roles, digital privacy, public pages and offline behavior.
- [Chrome checks](chrome/checks.json) and [WebKit checks](webkit/checks.json) cover summary, options and detail at 320, 360, 390, 430, 768 and 1440 CSS pixels. All 36 samples had no detected dialog or viewport overflow, page errors or scoped axe WCAG 2.0/2.1 A/AA findings. Tests sample three languages, all three themes and enlarged text at 320. They do not certify full accessibility.
- [Bengali mobile](webkit/320-detail.jpg) · [Hindi mobile](chrome/360-summary.jpg) · [English options](chrome/390-options.jpg) · [Tablet](webkit/768-detail.jpg) · [Desktop](chrome/1440-detail.jpg)
- Chromium A4 print captures from the temporary print view, two pages each, with rendered page images alongside each PDF. [বাংলা](chrome/bn.pdf) · [English](chrome/en.pdf) · [हिन्दी](chrome/hi.pdf). The audit script is scripts/smart-audit.mjs. The images use tracking-enabled student fixtures and predate the final management-only exclusion.

## Still to verify

Hosted staging with real authenticated test roles, cross-device template sync, physical iOS Safari and Android Chrome, native print dialogs and long multi-member annual exports remain unverified. Desktop browser engines with mobile viewports do not replace physical devices. The local checks do not measure production database latency. No Android tracker, new sharing grants or multi-temple support were introduced. Production migration and deployment require owner authorization.
