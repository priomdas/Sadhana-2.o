# SADHANA 3.0 baseline

The stable baseline is `563fd6e`, the checked-out `main` and local tracking reference for GitHub. Local branch `backup/sadhana-v2-before-simplification` and tag `sadhana-v2-before-simplification` identify it. Development occurs in a separate checkout of `feature/sadhana-3-simplified-experience`. The E: drive had no free space for linked worktree metadata, so the development copy is on C:.

| Area | Working baseline and upgrade boundary |
| --- | --- |
| Identity and storage | Registered email and Google sessions, owner-scoped Supabase documents, IndexedDB and recovery journal, record revisions, conflicts, tombstones and pending sync. Reuse all of these. |
| Daily practice | Date-keyed daily charts, per-round Japa, reading and study sessions, service records and quick forms. Keep the same keys and historic goals. |
| Rest | Daily chart holds wake and bedtime clock values. Wellbeing holds a wake-day pair and private check-in data. Reconcile at read time before any correction. |
| Reports | Daily totals, charts, heatmaps, calendar and weekly/monthly printable reports. Keep detailed and authorized reports. Add an essential personal summary. |
| Student and planning | Study Hub, dashboard, timetable import, focus, routine and lifestyle presets. Separate visibility from the lifestyle without removing records. |
| Connected and administration | Mentor consent and reports, role-controlled administration, groups, notifications and existing database functions. Preserve eligibility and scope. |
| Presentation | Vrindavan, Mayapur, Divine Night, reduced motion, Bengali and Hindi, profile, mobile bottom navigation and section notes. Build on the same components and artwork. |

See the [previous mobile review](../mobile-refinement-v2/REPORT.md) and [design audit](../DESIGN-AUDIT.md) for rendered baseline captures and verification boundaries.
