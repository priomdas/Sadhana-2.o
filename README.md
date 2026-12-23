# Sadhana

Sadhana is a devotional workspace for daily practice, study, service, and reflection. New workspaces begin with the daily chart in Simple Mode. Manage interface mode and optional features in **My Account**. Study Management works in either mode, with any lifestyle profile.

## SADHANA 3.5 · Local Digital Wellbeing review

My Account → My features → Manage features → Digital Wellbeing. Cloud sync and recipient sharing start off. Manage access from Data & privacy → Digital Wellbeing Privacy. Web and PWA users cannot capture device usage. The future Android app is required to populate real reports.

[Migration 010](supabase/migrations/202612220010_digital_wellbeing.sql) follows 009 and requires review and authorization for hosted use. Read [security controls](SECURITY.md), [Android handoff](docs/DIGITAL-WELLBEING-ANDROID.md) and [local verification](qa/sadhana-3.5-digital-wellbeing/REPORT.md) before rollout.

## SADHANA 3.4 local review

Advanced Home offers essential logs and **View full Sadhana**. Open **Sadhana Analysis** for the overview, then select **Detailed analysis** or **My Bhakti Journey**. Simple Mode keeps the daily chart. Study remains optional in both modes.

Review [calculation rules, screenshots and release checks](qa/sadhana-3.4/REPORT.md). Existing installations through migration 008 need [migration 009](supabase/migrations/202612200009_practice_accuracy.sql) for mentor and admin report parity. Test in staging before an approved release.

To reproduce the visual review, start a local production build and run `node scripts/maturity-audit.mjs http://127.0.0.1:3000 after` with the local server URL. Use `before` only against the baseline. These commands overwrite the corresponding screenshot set.

## Run locally

Use Node.js 24 and npm. Configure Supabase as described below, then create a verified email account or sign in with Google when its provider is enabled. The workspace opens after the server verifies the account session.

```sh
npm ci
npm run dev
```

Open [the workspace](http://localhost:3000) or [the public welcome page](http://localhost:3000/welcome). Choose **Guided setup** from My Account or Settings. The short setup covers language, lifestyle, and essential goals, with Study Management offered as a choice for students. The detailed setup also has routine templates, reminders, and dashboard customization. Routine templates start on the date you apply them. Existing personal events and enabled classes take priority over suggested blocks.

Open the bell to review recent mentor updates, role changes, and due reminders. **View all notifications** opens the full inbox. Use **Reminders** to schedule an alert and **Settings** to configure quiet hours or allow browser alerts while Sadhana is open. Quiet hours pause browser alerts. Due reminders remain in the inbox. Read and snooze state reset for the next daily occurrence.

In **Analysis**, select a day, week, month, or custom range. Use **Sadhana history** to open and edit a past day. Open **My Account → Spiritual goals** to prefill a daily bedtime or wake-up reminder.

See the [3.0 review, data rules, and rollback notes](qa/sadhana-3-simplified/REPORT.md) before applying the upgrade to a deployment.

The service worker runs in production builds. Use the following to test installation and offline behavior on localhost.

```sh
npm run build
npm start
```

## Configure accounts and synchronization

1. Create a Supabase project. Apply the SQL files in [supabase/migrations](supabase/migrations) in filename order using the Supabase SQL Editor or the Supabase CLI.
2. Copy [.env.example](.env.example) to `.env.local`. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` from that project. Set `SADHANA_ORIGIN` to the exact app origin when the app runs behind a reverse proxy. For a production-mode localhost run over HTTP, set `SADHANA_ALLOW_LOCAL_HTTP=true`. Leave it unset on public deployments.
3. In Supabase Auth, set the Site URL to your app origin and allow its `/auth/callback`, `/auth/callback?next=setup`, and `/auth/callback?next=reset` redirects. Keep email verification enabled and configure SMTP for public use. The verification dialog can request a fresh link through Supabase Auth. [Supabase verification resend](https://supabase.com/docs/reference/javascript/auth-resend)
4. For email verification and recovery links that work across browsers, update the Supabase email templates to use their token hash.

   ```text
   Verification link
   {{ .SiteURL }}/auth/callback?token_hash={{ .TokenHash }}&type=email

   Recovery link
   {{ .SiteURL }}/auth/callback?token_hash={{ .TokenHash }}&type=recovery
   ```

5. To enable Google login, create a Web application OAuth client in Google Cloud and add the Supabase callback shown on the Google provider screen to its authorized redirect URIs. In Supabase Auth, enable Google and save that OAuth client's Client ID and Client Secret. Allow the app origin's `/auth/callback` URL in Supabase. The sign-in screen checks the provider directly, so enabling it does not require a rebuild. A first Google sign-in creates an account if signups are enabled. [Supabase Google sign-in](https://supabase.com/docs/guides/auth/social-sign-in/auth-google)
6. Set `SUPABASE_SERVICE_ROLE_KEY` in the server environment if you want users to delete their cloud accounts from the profile dialog. Keep this key server-side.

Signed-in records are stored per account in the browser and synchronized with the cloud. An open authenticated workspace can queue offline edits. Opening or reloading requires an online session check. Records created by earlier guest versions remain in their separate browser-local workspace and are never copied to a signed-in account automatically.

For additional setup details, see the [Supabase Next.js Auth guide](https://supabase.com/docs/guides/auth/server-side/creating-a-client?framework=nextjs&queryGroups=framework&router=pages), [Supabase email templates](https://supabase.com/docs/guides/auth/auth-email-templates), and [Google sign-in setup](https://supabase.com/docs/guides/auth/social-login/auth-google).

### First Super Admin and role management

Apply all migrations before deploying this version. After verifying the account owner, assign the first Super Admin through the Supabase SQL Editor. Use the real verified user UUID and a display label. Existing Admin and Mentor assignments are retained.

```sql
insert into public.sadhana_roles (user_id, role, display_name)
values ('00000000-0000-0000-0000-000000000000', 'super_admin', 'Display name');
```

In `/#admin`, Admins can search **Member progress** by email or user ID. Super Admins use **Users and roles**, where they can also grant or remove Admin and Mentor independently. **View progress** opens a weekly (7-day) or monthly (30-day) report with a selectable end date, activity chart, daily breakdown and **Print / PDF**. Reports use synced practice records and the member's configured time zone, with the viewer's time zone as fallback. Detailed report reads and role changes enter the audit log.

Mentor Connect lists existing connections and pending requests first. **Suggested mentors** appears when new mentors are available. Members can review report sharing before sending a request. Mentors get access after acceptance. In **Manage connection**, devotees can adjust report sharing or remove a connection. **Share weekly totals** sends an optional manual snapshot. Both reporting paths exclude journals, personal notes, and raw workspace documents.

For an existing deployment with migration 003 applied, run `supabase/migrations/202612170004_detailed_practice_reports.sql` before deploying the detailed report UI.

Apply `supabase/migrations/202612180007_mentor_suggestions.sql` to match suggestions to existing connections by account ID. Older databases use display names until this migration is applied, so mentors who share a name can be hidden together.

## Deploy

Build with `npm run build` and serve with `npm start`, or import the project into Vercel as a Next.js application. Add environment variables in the hosting project, set production and preview redirect allowlists in Supabase, and use HTTPS for secure cookies, installation, and browser notifications.

The prebuild step copies the PDF and OCR workers and English recognition data from the locked npm packages. A build does not need a separate worker or OCR service. Timetable files remain in the browser while readers extract suggestions. Users edit or remove proposed rows before saving.

The repository includes a production service worker, manifest, raster app icons, and home-screen shortcuts. On browsers that lack a custom install prompt, use the browser's Install or Add to Home Screen command.

## Verify

```sh
npm test
npm run build
npm run test:e2e
```

Browser tests use installed Chrome on Windows when available. On other platforms, install Playwright Chromium with `npx playwright install chromium`. Screenshots are written into `qa/`. Workspace interaction tests use an isolated signed-in fixture. The database tests apply both migrations in embedded PostgreSQL with an Auth identity shim. Email delivery, Google consent and callback, and cross-device sync require a configured Supabase project for end-to-end verification.

See [FEATURES.md](FEATURES.md) for the full brief coverage and known gaps. See [SECURITY.md](SECURITY.md) for data handling and deployment boundaries.

See the [visual and interaction audit](qa/DESIGN-AUDIT.md) for responsive screenshots, accessibility results, and reproduction steps.


## Account refinement preview

SADHANA 3.2 organizes My Account into dedicated settings destinations. Open My Account to find Spiritual goals, Organize activities, My features, Appearance & language and Accessibility. Manage features is inside My features. Existing optional-module preferences and records use the same persistence architecture.

Implementation and local QA are documented in qa/sadhana-3.2-account-refinement/REPORT.md. This development branch has not been deployed.


## SADHANA 3.3 local preview

Use My Account → App experience to switch modes. Advanced Home keeps daily logging at the top and adds shortcuts, optional study information, weekly review and dashboard widgets. Open the ellipsis in the mobile toolbar for all enabled pages. Use Analytics for longer periods and detailed exports. [Review the comparison screenshots and checks](qa/sadhana-3.3-unified-experience/REPORT.md).

## SADHANA 3.5 study time and activities

Students can turn on Academic Study Tracking under My Account → Manage Features in either mode. Open Daily Sadhana to log minutes, use the shared timer or set a goal. Study history supports editing a session and moving the end date of a 7 or 30 day window. Study Management remains an independent option. Neither switch deletes records.

Organize Activities lets owners rename, reorder, hide and archive custom entries. Previous records lists the retained values by date. Built-in activities keep their existing controls.

Review [migration 011](supabase/migrations/202612220011_academic_visibility.sql) after 010 before releasing the client. Older report functions do not enforce these visibility settings. See the [local verification report](qa/sadhana-3.5-digital-wellbeing/REPORT.md).

## Smart reports in 3.6.0 (local candidate)

Open **Report builder** from Simple Analysis or Advanced Analytics. Choose an ending date, then a period or explicit start date. Expand **Customize report** to choose activities, summary fields, daily detail, charts or a comparison. Save a named template for reuse. **Print / PDF** opens the system print dialog. Choose Save as PDF there.

Authorized viewers can open the builder beside an eligible connection or directory member. Select up to 12 members in Administration for a group. Shared reports require the reviewed **202612230012_smart_reporting.sql** function update after migration 011. Test in staging before release. See [verification and limits](qa/sadhana-3.6-smart-reporting/REPORT.md).
