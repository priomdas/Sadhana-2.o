# Sadhana

Sadhana is a devotional workspace for daily practice, study, service, and reflection. The Student Devotee profile adds academics and wellbeing to the same workspace.

## Run locally

Use Node.js 24 and npm. The browser workspace works immediately and stores its records on the current device.

```sh
npm ci
npm run dev
```

Open [the workspace](http://localhost:3000) or [the public welcome page](http://localhost:3000/welcome). Start **Guided setup** in Settings or select **Personalize this workspace** in the profile menu. Choose a lifestyle, dashboard practices, and optional daily inbox reminders. The routine preview uses your chosen hours and starts on the date you apply it. Existing personal events and classes take priority over suggested blocks. To activate the Student Edition, select **Student Devotee** during setup or in Settings.

Manage recurring reminders under **Notifications → Schedule**. Read and snooze state reset for the next daily occurrence. Guided setup schedules inbox reminders with your approval. Browser alerts require separate permission in **Notifications → Preferences**.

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

5. To enable Google login, configure the Google provider in Supabase Auth with your Google OAuth credentials and authorize the provider callback shown by Supabase. Set `NEXT_PUBLIC_GOOGLE_LOGIN=true` and rebuild.
6. Set `SUPABASE_SERVICE_ROLE_KEY` in the server environment if you want users to delete their cloud accounts from the profile dialog. Keep this key server-side.

Local records and cloud-account records use separate workspaces. Local records are exportable from Settings. Signing in starts or opens the account's cloud workspace.

For additional setup details, see the [Supabase Next.js Auth guide](https://supabase.com/docs/guides/auth/server-side/creating-a-client?framework=nextjs&queryGroups=framework&router=pages), [Supabase email templates](https://supabase.com/docs/guides/auth/auth-email-templates), and [Google sign-in setup](https://supabase.com/docs/guides/auth/social-login/auth-google).

### First administrator and approved mentors

After verifying the account owner and completing your operator’s approval process, add the role through the Supabase SQL Editor. Use the real verified user UUID and a display label. The private workspace retains its owner-only record policies for both roles.

```sql
insert into public.sadhana_roles (user_id, role, display_name)
values ('00000000-0000-0000-0000-000000000000', 'admin', 'Display name');
```

Use `mentor` for an approved mentor account. Open `/#admin` as an administrator to publish and moderate groups. Mentor connections apply to adults and use selected weekly totals and preset encouragement.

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

Browser tests use installed Chrome on Windows when available. On other platforms, install Playwright Chromium with `npx playwright install chromium`. Screenshots are written into `qa/`. The database tests apply both migrations in embedded PostgreSQL with an Auth identity shim. Hosted verification, OAuth, and cross-device sync still require an actual Supabase project.

See [FEATURES.md](FEATURES.md) for the full brief coverage and known gaps. See [SECURITY.md](SECURITY.md) for data handling and deployment boundaries.

See the [visual and interaction audit](qa/DESIGN-AUDIT.md) for responsive screenshots, accessibility results, and reproduction steps.
