# Sadhana visual and interaction audit

The review ran against the application in Chromium at 1440 × 960, 820 × 1050, and 390 × 844. Each run used a separate browser profile. The populated views use audit fixtures stored only in those isolated profiles.

| Area | Finding | Design change |
| --- | --- | --- |
| Workspace and navigation | Active destinations and compact controls were visually quiet, and several labels clipped at tablet widths. | Refined the desktop sidebar, kept the header in view, created a grouped mobile navigation sheet, and added keyboard focus to the destination on navigation. |
| Dashboard and Student Edition | Separate borders gave nearly every card the same weight. | Grouped devotional measures in one panel, emphasized daily progress, simplified the weekly chart, and added the recorded goal values to the student rings. |
| Daily Sadhana, Planner, Seva, Journal, and Wellbeing | Repeated bordered boxes made records and input grids difficult to scan. | Used section rules, quieter record rows, clearer fields, contextual empty states, and a hydration display based on the logged water goal. |
| Japa and Focus | The bead strip looked disconnected from the count. The timer competed with decorative styling. | Arranged round markers around the count, grouped the logging controls, and composed Focus around an editorial still life, the mantra, and a tabular timer. |
| Grantha Adhyayan and Resources | Books repeated the same title and category in multiple places. Filters could produce a blank view. | Created a compact bookshelf, surfaced reading position or completion where recorded, and made resources readable as a list. Both libraries now distinguish empty collections from searches with no matches. |
| Analytics, Calendar, Journey, and Achievements | The chart baseline, selected calendar date, and milestone status were difficult to distinguish. | Added chart axes and keyboard navigation, a keyed heatmap, clear current and selected dates, a separate calendar agenda, and distinct earned milestone treatments. |
| Study Hub | Subject and assignment views shared the same layout as the dashboard. | Clarified the view selector, kept the controls reachable on small screens, and separated upcoming exams and assignments from study totals. |
| Notifications, Settings, Community, Mentor Connect, and Administration | Feedback and hosted access states used generic panels. | Added context-specific inbox and access states, a retry action for connected errors, and a common loading treatment. |
| Welcome, account, onboarding, and forms | Control hierarchy, form feedback, and focus behavior varied across entry points. | Unified the brand mark, buttons, fields, modal descriptions, validation feedback, and touch targets. |

The existing Vrindavan illustration remains the dashboard artwork. The new [Tulasi Japa image](../public/tulasi-japa.webp) is used in Japa and Focus. It was generated with the built-in image generation tool from this prompt.

> Use case: photorealistic-natural. Asset: a landscape 3:2 photograph for the quiet focus and Japa workspace of Sadhana. On a matte dark forest-green handloom cloth, a single strand of warm brown tulasi japa beads rests in a natural arc from the lower right toward center. One fine peacock feather at right catches a little light, with one fresh Tulasi sprig on the stone at the lower edge. Tight editorial still life, tactile sandalwood-brown tones, late afternoon window light, restrained warm highlights, restful composition. Left third mostly deep shaded negative space. No people or hands, no text, no logos, no lamp, no extra jewelry, no glossy effects. Original scene, photographed as for a high-end devotional journal.

## Reproduce the review

Start the production build on port 3005. Run the browser and model suites, then generate the screenshots and axe report.

    npm test
    $env:SADHANA_TEST_URL = 'http://127.0.0.1:3005'
    npm run test:e2e
    $env:SADHANA_AXE = '1'
    $env:SADHANA_STRICT_AUDIT = '1'
    node scripts/design-audit.mjs final

[Baseline captures](design-before/) · [Final desktop](design-final/desktop/) · [Final tablet](design-final/tablet/) · [Final mobile](design-final/mobile/) · [Scan results](design-final/results.json)

The production build passed, along with 13 unit and database tests and 21 browser tests. The browser suite covers keyboard chart navigation, calendar selection, the mobile menu, library search, reduced-motion theme changes, and the existing logging, timer, offline, and student workflows. The final run captured 121 view states with zero detected axe violations, page errors, or horizontal viewport overflow.

The automation samples detectable accessibility issues and verifies page layout at the selected viewport widths. Manual screen-reader testing and full accessibility conformance assessment remain open. Hosted sign-in and authenticated connected states still require a configured Supabase project. [WCAG 2.2](https://www.w3.org/TR/WCAG22/)

## Inline usage notes and form requirements

The follow-up review checked all 20 workspace screens in Chromium at 390 × 844, 820 × 1050, and 1440 × 960. Every screen displayed a usage note without horizontal overflow. The notes on Daily Sadhana, Study Hub in dark mode, and Home passed scoped axe scans. Browser tests cover the active-tab guidance, Bengali localization, and a reading entry saved and reloaded with optional fields blank.

[Daily Sadhana on mobile](guide-mobile.png) · [Study Hub on tablet in dark mode](guide-tablet.png) · [Home on desktop](guide-desktop.png)
