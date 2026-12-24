# Firebase and server setup for Android build 40012

## Completed locally

The existing Firebase project is sadhana2. Its Android client matches app.sadhana.practice. The ignored android/google-services.json file is present. Gradle reads only the matching Android client, project number and project ID and supplies the Firebase Android resource values. The Messaging SDK is compiled in. No Firebase Authentication, Firestore or Analytics migration is required. The test APK uses the same production signing certificate as 40011. No new signing credentials were created.

A Firebase client configuration alone cannot send push. The APK does not contain a service account. The app obtains an FCM token only after remote categories and Android alerts are enabled. The server must also accept registration.

## Owner steps before enabling remote delivery

Use a separate approved staging environment and test accounts first. The current signed APK uses the existing production host. Do not point an unreviewed dispatcher at production. For end-to-end staging use a separate build with a matching isolated backend origin, OAuth callbacks and test accounts. Local reminders can be checked on 40012 before publishing any server changes.

1. In Firebase Console select sadhana2 → Project settings → General. Confirm the Android app ID. Under Cloud Messaging check that Firebase Cloud Messaging API (V1) is enabled in the corresponding Google Cloud project. Use a device with working Google Play services. If rebuilding elsewhere, download the matching Android config into android/google-services.json and verify git check-ignore android/google-services.json.
2. Grant a dedicated backend service identity only the Cloud Messaging send permission on this project. The predefined Firebase Cloud Messaging API Admin role is an option if a narrower role is unavailable. If your organization permits JSON keys, use the dedicated service account's Keys → Add key → Create new key → JSON. Keep this file outside the project. Never send its contents to chat, a client or GitHub. An Android google-services.json is not this credential.
3. In Vercel → Sadhana project → Settings → Environment Variables, configure FCM_SERVICE_ACCOUNT_JSON with the entire backend service account JSON as a sensitive server value. Set CRON_SECRET to an independently generated random secret of at least 32 characters. Verify SUPABASE_SERVICE_ROLE_KEY, NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY for the same isolated environment. Only the latter two are public. Never prefix a private setting with NEXT_PUBLIC_. Limit production secrets to the production environment. Redeploy only after approval.
4. Review and apply supabase/migrations/202612240014_gentle_alerts.sql after 013 in the authorized database. Apply once, before enabling the new API. It adds private device tokens, jobs, audit records, inbox fields and mentor feedback notifications. It does not send old records. Inspect the updated inbox and notify_connection functions before approval. Test removal of roles and links.
5. Deploy the reviewed backend. Enable the dispatcher only after correct registration is visible. Android → My Account → Notifications → turn reminders on → grant notification permission → choose Mentor updates or Announcements. Reopen Settings to refresh registration status. No broadcast is needed for registration.

## Scheduling

[Vercel Hobby cron limits](https://vercel.com/docs/cron-jobs/usage-and-pricing) allow one run per day per job with timing within an hour. That is unsuitable for the six-hour push expiry. The repository does not schedule automatic production dispatches. If the existing Supabase plan supports Cron and pg_net, an owner can enable those extensions and use [Supabase Vault and scheduled HTTP calls](https://supabase.com/docs/guides/functions/schedule-functions). Confirm project limits and operating costs first.

In Supabase Vault create sadhana_dispatch_url containing the full approved HTTPS endpoint ending in /api/push/dispatch, and sadhana_dispatch_secret containing the same CRON_SECRET as Vercel. Protect both Vault entries, cron definitions and network response logs. Use the following SQL only on an approved deployment. The check avoids HTTP calls while the queue is empty. The daily run handles cleanup.

~~~sql
select cron.schedule('sadhana-notifications-v1','*/5 * * * *',$job$
  select net.http_post(
    url := (select decrypted_secret from vault.decrypted_secrets where name='sadhana_dispatch_url'),
    headers := jsonb_build_object('Content-Type','application/json','Authorization',
      'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name='sadhana_dispatch_secret')),
    body := '{}'::jsonb,
    timeout_milliseconds := 60000
  )
  where exists(
    select 1 from sadhana_private.push_jobs
    where state in ('queued','claimed') and due<=now() and expires>now() and attempts<5
  ) or (extract(hour from now() at time zone 'UTC')=3 and extract(minute from now() at time zone 'UTC')<5);
$job$);
~~~

Pause with select cron.unschedule('sadhana-notifications-v1'). Use one scheduler. At five-minute intervals a continuously busy queue may invoke up to 288 functions/day with 20 jobs per invocation. Monitor Vercel function time, database connections, egress and backlog. Higher traffic may need a dedicated queue worker or paid capacity. No paid service was enabled.

The first staging check should target a single test mentor and a new synthetic request. Do not use a real-user announcement for testing. Check only aggregate job states. FCM acceptance is not a delivery receipt.

References include [FCM Android setup](https://firebase.google.com/docs/cloud-messaging/android/client), [HTTP v1](https://firebase.google.com/docs/cloud-messaging/send/v1-api) and [receiving data messages](https://firebase.google.com/docs/cloud-messaging/android/receive).
