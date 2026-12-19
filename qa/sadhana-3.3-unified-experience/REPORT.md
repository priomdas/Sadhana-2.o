# SADHANA 3.3 unified experience

Local review on main, based on 332ec24. The review uses local fixtures. No hosted data, deployment or schema changes.

## What changed

The original Advanced Home opened with a different progress calculation, shortcut grid and student rings. Sleep and the attendance rows were missing. It now embeds the Simple daily component and keeps its greeting, customization, shortcuts, student information and ordered widgets. The older optional practice cards are inside a disclosure with the personalized goal count. Weekly summaries and detailed analytics use the same logged practice records. Essential progress and personalized widget goals can differ when users choose additional activities.

My Account stays on the mobile bar in both modes. The top ellipsis keeps the full tool list accessible. Calendar appears on the bar without Study and in the tools menu and Home directory with Study. Advanced Analytics uses the basic totals component, adds sleep times, and keeps period comparisons, charts, heatmap, statistics, export and print. Chart gaps use a dashed mark for unrecorded days. Study has grouped tools, compact indigo accents and two columns on small phones. My Account retains the 3.2 interface.

## Evidence

- [Original Home](before/390-pair-home.jpg) and [updated Home](after/390-pair-home.jpg). Simple appears on the left.
- [Japa](after/390-pair-japa-crop.jpg), [rest](after/390-pair-rest-crop.jpg), [analysis](after/390-pair-analysis.jpg), [account](after/390-pair-me.jpg), [student](after/390-pair-study.jpg).
- [Bengali](after/320-pair-home.jpg), [dark](after/430-pair-home.jpg), [tablet](after/768-pair-home.jpg), [desktop](after/1440-pair-home.jpg), [tools](after/tools.jpg).
- Component crops hide fixed navigation for readability. Viewport captures show actual navigation.
- Next production build succeeded with the existing multiple-lockfile warning. The local demo on 127.0.0.1 port 3335 starts with an Advanced sample workspace and stores its changes separately.
- 60 Playwright tests passed against the production build on port 3334. Coverage includes changing modes twice with an active timer, a single shared round, saved goals, theme and modules, student combinations, dashboard order, attendance, exports, navigation, roles and offline recovery. 21 Node and PGlite checks passed.
- [Final browser checks](after/checks.json) cover 49 route and viewport combinations. No document overflow or page exceptions were reported. Axe scanned main content on the 29 Advanced captures with no violations under the configured tags. Widths were 320, 360, 375, 390, 412, 430, 768 and 1440. To repeat, run node scripts/unified-audit.mjs http://127.0.0.1:3334 after against a running local build.

## Remaining checks

Physical phones, screen readers, printing on paper, installed PWA gestures and hosted Supabase OAuth and cross-device sync require separate verification. Older detailed forms, reports and devotional quotations still have partial translation coverage. The version label changed without resetting existing notice acknowledgements. Existing timing, role, storage and synchronization services remain in use. No production release was requested.
