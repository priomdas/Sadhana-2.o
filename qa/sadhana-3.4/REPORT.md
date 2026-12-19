# SADHANA 3.4 · Local release review

20 December 2026 · Baseline eb10697 · Local production build, fixture accounts and isolated PostgreSQL via PGlite. No hosted data changes, push or deployment.

## Findings and changes

- The [320 px student card before](before/320-advanced-home-student.jpg) overlaid an academic ring on the devotional ring. The [new student card](after/320-advanced-home-student.jpg) separates minutes and optional wellbeing with responsive bars. Study follows the module switch independently of lifestyle.
- 33% and 25% both came from one completed activity. Three visible daily goals and four personalized goals including reflection had different denominators. Home now shows one daily percentage. Personal practices remain available in a disclosure. The student panel has no second devotional score.
- Advanced Home repeated the entire daily form and then presented up to 19 shortcuts. It keeps round entry, rest editing, essential logs and a link to the full chart. More and My features retain tool access. Weekly totals and the rhythm chart share the weekly widget. The calendar shortcut appears with Study on mobile. Simple Mode retains its chart and My Account keeps its existing structure.
- One Sadhana Analysis sidebar item opens Overview. Advanced navigation links to Detailed analysis and My Bhakti Journey. Existing #analysis, #analytics and #journey links still work. Detailed charts start with Japa, and Study remains selectable when enabled.
- Bengali bottom labels use shorter words, more space for পড়াশোনা and single-line text. English single-day labels now use the singular. Repositioned guides explain the nearby controls.

## Home comparison

Document height in CSS pixels at 860 px viewport height. Each linked height opens the corresponding full page. Screenshots hide fixed chrome only for stitched images and component crops. The comparison includes a Study-off state at 375, an empty day at 430 and large Bengali text at 320.

| Width | Before | After | Shorter | Directory buttons |
|---:|---:|---:|---:|---:|
| 320 | [5354](before/320-advanced-home-full.jpg) | [3740](after/320-advanced-home-full.jpg) | 30% | 19 → 6 |
| 360 | [4680](before/360-advanced-home-full.jpg) | [3243](after/360-advanced-home-full.jpg) | 31% | 19 → 6 |
| 375 | [3665](before/375-advanced-home-full.jpg) | [2529](after/375-advanced-home-full.jpg) | 31% | 16 → 5 |
| 390 | [4194](before/390-advanced-home-full.jpg) | [2980](after/390-advanced-home-full.jpg) | 29% | 19 → 6 |
| 412 | [4322](before/412-advanced-home-full.jpg) | [3079](after/412-advanced-home-full.jpg) | 29% | 19 → 6 |
| 430 | [4186](before/430-advanced-home-full.jpg) | [2963](after/430-advanced-home-full.jpg) | 29% | 19 → 6 |
| 768 | [3622](before/768-advanced-home-full.jpg) | [2762](after/768-advanced-home-full.jpg) | 24% | 19 → 6 |
| 1024 | [3253](before/1024-advanced-home-full.jpg) | [2404](after/1024-advanced-home-full.jpg) | 26% | 19 → 6 |
| 1440 | [3196](before/1440-advanced-home-full.jpg) | [2436](after/1440-advanced-home-full.jpg) | 24% | 19 → 6 |

[Before checks](before/checks.json) · [After checks](after/checks.json) · [Bengali navigation](after/320-pair-home.jpg) · [Study Hub](after/320-pair-study.jpg) · [My Account](after/390-pair-me.jpg) · [Analysis](after/390-pair-analysis.jpg) · [Detailed analysis](after/390-advanced-analytics.jpg) · [Japa](after/390-pair-japa.jpg) · [Rest](after/390-pair-rest-crop.jpg) · [Scrolled phone](after/390-advanced-home-scroll.jpg) · [Dark tablet](after/1024-advanced-home.jpg) · [Desktop sidebar](after/1440-advanced-home.jpg).

## Task paths

Control activations from Advanced Home, excluding scrolling, date/time typing and optional details. These are interface path counts, not participant timings.

| Task | Before | After |
|---|---:|---:|
| Add one round | 1 | 1 |
| Mark Arati at home via quick form | 2 | 2 |
| Log preset reading or Seva | 2 | 2 |
| Open previous bedtime editor | 1 | 1 |
| Open detailed daily chart | 1 | 1 |
| Open detailed analysis from desktop sidebar | 1 | 2 |

The specific Arati location uses two actions. The direct generic attendance button remains on the Simple chart. Advanced users now choose a status in the quick form. The extra analysis step keeps related views in one place.

## Calculation checks

- Daily completion counts visible Mangal Arati, Japa with a known goal, reading and an optional hearing goal. Full attendance includes temple, home, online and unspecified attendance. Partial, missed, unscheduled, exempt and missing remain separate. One attendance entry over a week shows both the attended count and coverage of seven days.
- Period totals include all saved rounds. The Japa average uses days with a round entry. Completion excludes rest days and days without a Japa entry or known goal. Prefer a saved daily target, then the latest goal effective on that day. Only today can fall back to current preferences. Unknown historical targets appear as a dash. Blank CSV cells preserve missing entries.
- The monthly fixture totals 24 rounds across three days. One rest day leaves 16 rounds against 24 target rounds and one goal reached in two eligible days. Separate tests cover 06:59 vs 07:00, unknown time, deleted records, session plus manual reading, hearing edits and scheduled Seva exclusion.
- Rest uses the wake date and previous bedtime. Clock means wrap midnight. Missing pairs do not supply durations. Estimated intervals and entered actual sleep stay separate. Sleep targets use current preferences. Tests cover overnight edits and repeated times across daylight saving.
- The earlier SQL used current targets on past dates and counted partial attendance as full. Migration 009 updates report functions, preserves the role/consent checks and prioritizes valid saved round times over legacy periods. Database tests check missing and effective goals, a daily override, partial attendance, permissions and private field exclusion.

## Evidence and release gates

- Next production build passed. Next warned about multiple lockfiles in the nested checkout. No new packages.
- npm test passed 23/23. Playwright passed 67/67 in 56.4 seconds against the local build. Includes auth fixtures, authorized reports, mode changes, offline queueing, conflict handling, active timers, 108 taps, historical edits, exports, keyboard navigation and Bengali portrait/landscape checks.
- scripts/maturity-audit.mjs captured 54 route/viewport combinations per version across nine widths, English, Bengali, Hindi, three themes and both modes. No document overflow or page exceptions were reported. Axe found no flagged WCAG 2.0/2.1 A/AA violations in scanned main regions. This is sampled coverage. No complete accessibility certification or measured speedup is claimed.
- Run the [voluntary pilot](PILOT-TESTING.md). Check physical iOS and Android keyboards, safe areas, system text scaling, screen readers, print output and real offline recovery. Verify Google OAuth, two-device synchronization and role/consent revocation with authorized staging accounts.
- Before release compare hosted report definitions with migration 008 for custom changes, back up, apply [009](../../supabase/migrations/202612200009_practice_accuracy.sql) after 008 in staging, verify old and new records and get owner approval. Only then apply to production and deploy main. No real user tests or hosted migration have been performed.
