# Security and data handling

Private practice, academic, journal, and wellbeing entries belong to the current workspace. Supabase Auth sessions use HTTP-only cookies. Mutating Next.js endpoints check the request origin, and servers use the authenticated identity from Supabase. The service-role key is used for deleting the signed-in user's account when the deployment enables self-service deletion.

## Database access

The first migration creates an owner-only RLS policy for the document table. Ordinary clients can read their own rows. Writes go through a revision-checked function that scopes every lookup and update to the current authenticated user. Deleted documents leave tombstones so a second device can synchronize a deletion. Deleting the Auth user cascades to their private documents. The document layout groups records by type and identifier and stores individual timing, attendance, and goal data in JSON. Fully normalized per-module relations remain a gap.

Guided setup uses the same private record policy for selected practices, preferences, dated routine templates, and reminder schedules. Applying a template writes its effective date and selected blocks. Earlier daily practice and schedule records retain their existing keys. Selecting reminders never grants browser notification permissions or mentor access. The email verification resend action uses the Auth provider's rate limits and gives the same confirmation for missing, verified, and pending addresses.

Connected data is served through an authorization-checked function. Accounts may hold multiple roles. The app's single Super Admin can grant or remove Admin and Mentor independently and can read a user's 7- or 30-day Japa, Mangal Arati, and study totals. Those reads and role changes enter the audit log. Super Admin assignment itself is restricted to the database operator. Ordinary Admins see account totals, groups, moderation reports, and connected action logs. Mentor progress requires an accepted connection and explicit sharing consent. It exposes only the three recent totals and can be disabled independently of manual snapshots. Removing the Mentor role disables access and clears existing sharing permissions for that mentor. Journals, study notes, and raw records are outside both reporting paths.

## Offline and browser data

The service worker caches the public shell and application assets. The workspace opens only after the server verifies a registered Supabase session. Auth and private API responses are excluded from the service worker cache. IndexedDB and the local recovery journal scope records to the verified account in the current browser profile. Workspace and connected requests include that account ID so a session change in another tab cannot direct a queued request to a different account. An already open workspace can queue offline edits and synchronize at record granularity. Reloading requires fresh session verification. If the cloud revision diverges, the inbox offers both versions for resolution. The browser profile holding the local database can read it, so use a trusted device for sensitive entries.

## Attachments and resources

Small, allowed image or PDF attachments remain private workspace fields. Timetable OCR and PDF extraction run in the browser with assets copied from locked packages. The original import file is discarded when the importer closes. The Sadhana banner and app icons are original assets. Devotional resources point to the publisher's site. Bhagavad-gita 2.47 appears as an original paraphrase with its source linked. Festival entries require a source or location supplied by the user.

## Verification boundary

Embedded database tests cover cross-user isolation, direct writes, optimistic concurrency, mentor approval, filtered sharing, revocation, and admin visibility. Browser tests cover the sign-in gate, registration pending verification, and sign-out. A hosted launch still needs an integration test of actual email delivery, Google consent and callback, session expiry, online sync, account deletion, and operational role provisioning with the deployed environment.
