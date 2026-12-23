# Security and data handling

Private practice, academic, journal, and wellbeing entries belong to the current workspace. Supabase Auth sessions use HTTP-only cookies. Mutating Next.js endpoints check the request origin, and servers use the authenticated identity from Supabase. The service-role key is used for deleting the signed-in user's account when the deployment enables self-service deletion.

## Digital Wellbeing 3.5

The module, synchronization and every mentor and administrator grant default to off. Migration 010 creates RLS-enabled tables in sadhana_private. No direct authenticated or anonymous table access is granted. The narrowly scoped public.sadhana_digital RPC derives the owner from auth.uid(), rejects anonymous sessions and uses an empty search path. Keep sadhana_private unexposed. Never run the application as a database owner.

Web requests use same-origin POST, an expected account header and a verified user. Responses are no-store. Registration and ingestion use the authenticated digital endpoint. Recipient reads go through the practice report endpoint. The report API obtains a digital projection only after a successful practice report. The RPC also checks the authenticated recipient independently. It returns no data for unavailable or unauthorized reports. The database is the enforcement boundary because authenticated clients can call Supabase directly. Only a successful matching report read consumes a one-opening grant. A lost response may consume it too. A previously displayed, printed or downloaded report cannot be withdrawn.

Migration 013 removes the age checks for mentor requests and Digital Wellbeing. Any signed-in member can choose to share. No report is shared by default. The legacy eligibility table stays private and unused after the transition. Previously inaccessible grants are expired during the first upgrade. Mentor access requires the original active, approved, auto-progress link and role. Admin scopes name one administrator including an eligible super admin. Role removal and link changes invalidate affected permissions. A grant binds one device, recipient, role, 7 or 30 days, dates and field allowlist. The preview projection must match at submission. Later record corrections can change the report. Only selected package names and durations and explicitly selected categories can appear. The recipient projection excludes raw IDs for apps, hidden rows and app-share percentages. Shared aggregates can still reveal habits.

Data remains outside sadhana_documents, offline storage, service-worker caches and workspace CSV/JSON exports. Losing connectivity does not queue a consent change. Confirm the server saved withdrawals. Disabling the module revokes grants and stops sync without erasing data. Sync off alone keeps existing shares. Disconnect retains history but cancels device grants. Erase removes devices, usage, goals, categories and grants. Settings and minimal timestamped action logs remain until account deletion. Account foreign keys cascade. Audit logs contain identifiers, actions and timestamps, never usage payloads. Operators still need a retention policy for infrastructure logs and backups.

RPC checks limit JSON size, accepted fields, app count, device count, date range and revision ordering. There is a per-actor sensitive audit threshold with withdrawal exceptions. This does not throttle every attempted call. Before native release add ingress quotas for registration and ingestion, ensure platform logs redact bodies, verify the schema and policy grants in staging, and review age assurance, permission expiry, deletion, read races and client integrity. Device input is self-reported. No Android attestation is claimed.

## Database access

The first migration creates an owner-only RLS policy for the document table. Ordinary clients can read their own rows. Writes go through a revision-checked function that scopes every lookup and update to the current authenticated user. Deleted documents leave tombstones so a second device can synchronize a deletion. Deleting the Auth user cascades to their private documents. The document layout groups records by type and identifier and stores individual timing, attendance, and goal data in JSON. Fully normalized per-module relations remain a gap.

Guided setup uses the same private record policy for selected practices, preferences, dated routine templates, and reminder schedules. Applying a template writes its effective date and selected blocks. Earlier daily practice and schedule records retain their existing keys. Selecting reminders never grants browser notification permissions or mentor access. The email verification resend action uses the Auth provider's rate limits and gives the same confirmation for missing, verified, and pending addresses.

Connected data is served through an authorization-checked function. Admins and the Super Admin can view and print whitelisted daily practice metrics for individual accounts. Role management remains with the Super Admin, whose own assignment is reserved for the database operator. Detailed report reads and role changes enter the audit log. Mentor reports require an accepted connection, a current Mentor role, and the devotee's explicit sharing consent. Existing weekly totals remain available under the original consent. The devotee controls detailed access separately and can stop all automatic sharing. Removing the Mentor role clears sharing access. Report responses exclude journals, personal notes, free-text activities, and raw workspace records.

## Offline and browser data

The service worker caches the public shell and application assets. The workspace opens only after the server verifies a registered Supabase session. Auth and private API responses are excluded from the service worker cache. IndexedDB and the local recovery journal scope records to the verified account in the current browser profile. Workspace and connected requests include that account ID so a session change in another tab cannot direct a queued request to a different account. An already open workspace can queue offline edits and synchronize at record granularity. Reloading requires fresh session verification. If the cloud revision diverges, the inbox offers both versions for resolution. The browser profile holding the local database can read it, so use a trusted device for sensitive entries.

## Attachments and resources

Small, allowed image or PDF attachments remain private workspace fields. Timetable OCR and PDF extraction run in the browser with assets copied from locked packages. The original import file is discarded when the importer closes. The Sadhana banner and app icons are original assets. Devotional resources point to the publisher's site. Bhagavad-gita 2.47 appears as an original paraphrase with its source linked. Festival entries require a source or location supplied by the user.

## Verification boundary

Embedded database tests cover cross-user isolation, direct writes, optimistic concurrency, mentor approval, filtered sharing, revocation, and admin visibility. Browser tests cover the sign-in gate, registration pending verification, and sign-out. A hosted launch still needs an integration test of actual email delivery, Google consent and callback, session expiry, online sync, account deletion, and operational role provisioning with the deployed environment.

## 3.5 academic visibility and activity archives

Migration 011 scopes session rows before calculating connected totals or recording flags. Only Student profiles with tracking on expose the dedicated summary under existing detailed report permissions. Limited totals never grant detailed access. Management alone includes ordinary study sessions and excludes tracker-only sessions. Notes are outside the connected projection. Preferences control visibility, not ownership. Private workspace synchronization still returns the owner's records so they can be restored when enabled. Owner exports omit hidden study sessions and timers. Previously distributed copies cannot be recalled.

An archive-activity document is scoped to the authenticated workspace like the original daily document. Its identifier takes precedence over stale activity lists. A database trigger blocks changes to existing archive values. This is removal from active use, not erasure of historical records. Account deletion is unchanged.

## Smart reporting boundary

The connected endpoint uses the caller's existing session and practice-report actions. Migration 012 changes the existing private projection without new grants. A detailed builder requires schema 36 and the requested interval. A limited weekly mentor summary cannot satisfy it. Each selected member is checked independently. Failed reads invalidate the group preview. Reopening a template or printing requests new remote data. An open preview is time limited. Revocation cannot recall an already rendered screen, screenshot or saved file.

Digital sharing remains separately scoped to viewer, interval, fields and existing grant conditions. A single-use grant can be consumed on preview, leaving export unavailable. Groups exclude device data. Templates are workspace documents. They hold names and configuration, never a cached report or a viewer grant. Avoid putting personal data into template names.
