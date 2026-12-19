# SADHANA 3.2 Account refinement

Implemented on feature/sadhana-3.2-account using deployed 3.1 commit e3119f0 as the baseline. Prepared for GitHub publication on feature/sadhana-3.2-account. Production deployment has not been performed.

## Delivered

- Compact personal hub with full name, spiritual name, lifestyle, photo or lotus fallback and profile editing.
- Dedicated experience selector with independent Simple/Advanced modes.
- Dedicated chanting, reading, hearing, bedtime and wake-up goals with validation, unsaved feedback and existing save queue. Reminder shortcuts use committed goals.
- Activity management groups with reversible visibility, keyboard-accessible reorder buttons and custom activities. Existing records remain stored.
- Enabled-tools directory and separate feature switches, including optional Study Management in either mode.
- Theme previews, Light/Dark/System selection, EN/BN/HI language controls and dedicated accessibility controls.
- Separate privacy and account-management destinations. Export, mentor consent navigation and confirmed account deletion reuse existing implementation.
- Role-authorized Management section. Mentor Dashboard filters incoming connections. Super Admin user and role tools reuse Administration.
- Standalone logout respects pending synchronization. Displayed version is 3.2.
- Deep-link destinations under #me, browser back handling, account scroll restoration and focused page headings.
- Categorized existing reminder schedules, including a visible indicator for disabled academic or achievement modules.
- Account auth response includes only available email/Google provider names. No credentials are returned.
- Previously malformed journal entries without dates no longer break the journal list.
- New labels and relevant existing account controls translated into Bengali and Hindi.

## Routes

Open #me then the desired row, or use #me/experience, #me/goals, #me/activities, #me/features, #me/manage, #me/appearance, #me/accessibility or #me/help.
Existing #settings, #privacy, #account-settings, #account, #mentor and #admin remain available. Legacy Settings retains additional goal and lifestyle controls.

## Verification

Production build succeeded under Next.js 16.5.1. Build emits the existing multiple-lockfile workspace warning.
All 59 Playwright tests passed against the final isolated production build at port 3326.
All 21 Node/PGlite tests passed, covering persistence, authorization, synchronization and existing calculations.
The account tests exercise saving validated goals, feature switches, browser back, language/theme/readability persistence, role separation, activity hiding and restoration, export, deletion confirmation and logout.
An initial new test used an incomplete journal fixture. The fixture was corrected, and handling undated existing journal entries was also hardened. The final complete suite passes.

Visual audit covered 320, 360, 375, 390, 412, 430, 768 and 1440 CSS pixels with Simple/Advanced, Student Study ON/OFF, ordinary, mentor, admin and Super Admin fixtures, all three themes and languages, dark appearance and larger text.
30 final screen checks reported zero page errors, horizontal overflow, inner overflow or axe WCAG A/AA violations. These checks are recorded in after.json.
Screenshots are under before/ and after/. Full-page after screenshots temporarily place the mobile bar at the bottom of the full image to avoid obscuring content. The actual app retains its fixed mobile navigation. Screenshots were manually reviewed, including small Bengali goals, dark Hindi account, desktop hub, feature management and accessibility.

## Local owner preview

Open http://127.0.0.1:3323/#me while the local preview processes are running.
This uses local sample records, with changes persisted to the E-drive preview snapshot. It does not authenticate or edit production accounts.
Build and proxy files are outside the checkout under ../../preview/review-3.2/.
The real application at http://127.0.0.1:3326/ still requires configured authentication.

## Limits and remaining manual checks

- No database migration is necessary for this change.
- Real hosted Google/email sign-in, provider display and cross-device Supabase synchronization were not exercised with production users. Browser tests use authorized local fixtures and database permission tests use PGlite.
- Browser notifications retain their current open-workspace delivery limitation. Background Web Push is not implemented.
- Accessibility scans supplement manual visual and keyboard checks. Physical-device screen readers and installed-PWA back gestures still need owner/device verification.
- Reduced motion uses existing app animation preference plus operating-system reduced-motion support. The accessibility control retains its existing Celebration animations label.
- Mentor connection status is displayed on the existing Mentor Connect destination, rather than fetched again on the hub.
- Activity ordering follows existing Daily Sadhana sections. Activities can move within their existing groups. Japa, reading and sleep keep their established logging positions.
- Existing advanced Settings remains available for additional lifestyle and optional routine targets.
- The release notice now describes 3.2 when reopened. Its acknowledgement revision stays at 3, preserving existing dismissal preferences.
- Review the local sample experience before authorizing a production release.
