# SADHANA 3.0 review

This is a local review branch. The stable application is commit 563fd6e, tagged locally as sadhana-v2-before-simplification. The [baseline inventory](BASELINE.md) records the original behavior. Review the upgraded build before a hosted rollout.

## Compare the experience

| Journey | Previous experience | Review build |
| --- | --- | --- |
| Mobile entry | [Dashboard](before/mobile-home.jpg) and [Daily chart](before/mobile-daily.jpg) | [Daily Sadhana Home](after/home-390.jpg), [Japa entry](after/japa-entry.jpg) and [bedtime entry](after/bedtime-entry.jpg) |
| Desktop entry | [Dashboard](before/desktop-home.jpg) | [Daily Sadhana Home](after/home-1440.jpg) and [Analysis](after/analysis-desktop.jpg) |
| Reports and history | Existing Advanced Analytics and Calendar | [Basic Analysis](after/basic-analysis.jpg), [history](after/history.jpg) and [Calendar](after/vaishnava-calendar.jpg) |
| Personalization | Student profile drove academic visibility | [My Account and mode selection](after/my-account-and-mode.jpg), [Simple Student](after/student-simple-bengali.jpg), [Simple with Study](after/student-simple-study.jpg), [Study Hub](after/study-hub-simple.jpg), and [Advanced Student](after/student-advanced.jpg) |
| Theme and reading | Existing light and dark themes | [Bengali with Divine Night](after/dark-bengali.jpg), [tablet](after/home-820.jpg) and [320px empty state](after/home-320.jpg) |

## Data and rollout

- A workspace with existing documents and no interface preference initially uses Advanced Mode. Its existing feature visibility is retained. Study is enabled for an existing Student profile or a workspace with historical academic records. A previously registered account with no saved workspace data follows the first-use rule and opens in Simple Mode.
- Interface mode, module preferences, and reading size live in the existing owner-scoped preferences document. The app checks local or cloud records before applying the first-use default.
- Bedtime and wake-up are linked to the waking date. The bedtime field retains its actual calendar date, time zone and resolved instant. If a local clock time repeats, the editor lets the user choose an occurrence. Nonexistent local times are rejected. Legacy clock values use the configured time zone because they lack a saved instant. Actual sleep can be entered independently of the elapsed interval. There is one paired rest interval per wake date.
- Hearing sessions update the existing daily hearing total used by authorized reports. Reading, Japa and service use their existing records. Basic Analysis uses stored Japa day goals and dated goal changes. Days with unknown targets are excluded from target totals.
- Run [migration 008](../../supabase/migrations/202612190008_generic_attendance.sql) on a staging database before reviewing hosted reports. It extends the attendance values accepted by existing reporting functions. Tables, records, grants, consent and report privacy rules stay in place. Rest and hearing notes remain private.

## Validation

The production build, 21 Node and database tests, and 55 Playwright tests passed. Browser cases cover the four Student combinations, cross-browser preference recovery with fixtures, offline Simple Mode logging, timed Japa, overnight rest, and the existing authentication and Study flows. They also verify that the release notice can be dismissed once per account and reopened from My Account. The migration was exercised in embedded PostgreSQL with existing mentor and admin permissions.

The [automated visual audit](results.json) captured 20 screen states at six mobile widths, tablet and desktop. It reported zero horizontal viewport overflows, uncaught page errors or axe violations in those states. The before screenshots come from the checked-in V2 mobile refinement audit. The after screenshots use isolated browser fixtures.

The quick logging exercise took 538 ms in the final Chrome automation run for four browser actions to log Arati, a Japa round, and a reading session. The measurement excludes human reading and decision time. Basic Analysis also produced a CSV with the expected records and an A4 PDF in a browser check.

## Local review and rollback

Use Node.js 24, then install and build in the review checkout.

```sh
npm ci
npm run build
npm start -- --hostname 127.0.0.1 --port 3277
```

Use a test Supabase project for manual signed-in review. The fixture-based Playwright tests and the browser audit use synthetic data. Start the build before running the audit.

```sh
node scripts/sadhana-first-audit.mjs http://127.0.0.1:3277
```

Set SADHANA_TEST_URL to the address of an already running build for Playwright. Set SADHANA_SCREENSHOT_DIR to test-results/legacy-visual to write older visual regression output outside the baseline assets.

If an approved deployment later needs rollback, redeploy the last approved Vercel deployment or build the stable tag from a separate checkout. Leave the additive reporting migration and new private fields in place so recorded 3.0 data remains available for a subsequent upgrade. The v2 interface cannot edit fields introduced by v3. Review edits made in v2 to the same dates before reintroducing v3.

Hosted OAuth, email delivery, actual multi-device synchronization, physical-device keyboards and manual screen-reader checks still require staging or device testing. Reminders can deliver browser alerts while Sadhana is open. Newly modified screens have Bengali and Hindi coverage for common controls. Some advanced subpages and validation messages still use English.
