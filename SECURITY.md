# Security and data handling

Private practice, academic, journal, and wellbeing entries belong to the current workspace. Supabase Auth sessions use HTTP-only cookies. Mutating Next.js endpoints check the request origin, and servers use the authenticated identity from Supabase. The service-role key is used for deleting the signed-in user's account when the deployment enables self-service deletion.

## Database access

The first migration creates an owner-only RLS policy for the document table. Ordinary clients can read their own rows. Writes go through a revision-checked function that scopes every lookup and update to the current authenticated user. Deleted documents leave tombstones so a second device can synchronize a deletion. Deleting the Auth user cascades to their private documents. The document layout groups records by type and identifier and stores individual timing, attendance, and goal data in JSON. Fully normalized per-module relations remain a gap.

Guided setup uses the same private record policy for selected practices, preferences, dated routine templates, and reminder schedules. Applying a template writes its effective date and selected blocks. Earlier daily practice and schedule records retain their existing keys. Selecting reminders never grants browser notification permissions or mentor access. The email verification resend action uses the Auth provider's rate limits and gives the same confirmation for missing, verified, and pending addresses.

The second migration keeps connected data in relational tables and grants ordinary clients access through an authorization-checked function. Group membership and reports use the authenticated user. Mentor requests require adult attestation, and the assigned mentor must accept before a devotee can share totals. Permission can be revoked by removing a link, and a devotee can clear the snapshot separately. The share function allowlists four numeric fields. Direct messages are absent. Administrators see account totals, groups, moderation reports, and connected action logs.

## Offline and browser data

The service worker caches the public shell, application assets, and offline routes. It leaves private API responses out of its cache. The private local workspace lives in IndexedDB and is scoped to the browser profile. A small synchronous recovery journal protects in-flight edits if the browser is closed or reloaded before IndexedDB commits. Signed-in edits enter a queue and synchronize at record granularity. If the cloud revision diverges, the inbox offers both versions for resolution. The browser profile holding the local database can read it, so use a trusted device for sensitive entries.

## Attachments and resources

Small, allowed image or PDF attachments remain private workspace fields. Timetable OCR and PDF extraction run in the browser with assets copied from locked packages. The original import file is discarded when the importer closes. The Sadhana banner and app icons are original assets. Devotional resources point to the publisher's site. Bhagavad-gita 2.47 appears as an original paraphrase with its source linked. Festival entries require a source or location supplied by the user.

## Verification boundary

Embedded database tests cover cross-user isolation, direct writes, optimistic concurrency, mentor approval, filtered sharing, revocation, and admin visibility. Browser tests cover the local workflow and missing configuration. A hosted launch still needs an integration test of actual email delivery, provider callbacks, session expiry, online sync, account deletion, and operational role provisioning with the deployed environment.
