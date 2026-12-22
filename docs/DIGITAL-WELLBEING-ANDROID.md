# Digital Wellbeing · Android handoff

## Status and boundaries

3.5 provides authenticated aggregate storage and a web reader. No Android binary, store URL, Usage Access prompt, background worker or app blocker ships here. An installed web app has browser privileges. A future trusted wrapper may expose window.SadhanaNative with platform "android", version 1 and usageAccess true to identify an available capability. That flag affects a label only. It cannot authorize access.

## Proposed collector for 4.0

1. Authenticate with the user's Supabase session. Check public.sadhana_digital('state',{}). Start no collector unless enabled is true. A disabled module must stop collection. If permission or current consent cannot be established, fail closed. Use short-lived consent refreshes, and recheck on resume, before each scan and before sending a queued batch. Never start from the existence of a device ID alone.
2. Explain what daily aggregates would be collected and retained. Ask the user to opt in locally before opening Android [Usage Access settings](https://developer.android.com/reference/android/provider/Settings#ACTION_USAGE_ACCESS_SETTINGS). Declare PACKAGE_USAGE_STATS where applicable. Check the effective grant when returning and whenever the app resumes. Handle unsupported settings activities, locked devices and revoked access. See [UsageStatsManager](https://developer.android.com/reference/android/app/usage/UsageStatsManager).
3. Use supported [usage events](https://developer.android.com/reference/android/app/usage/UsageEvents.Event) in memory. Pair SCREEN_INTERACTIVE and SCREEN_NON_INTERACTIVE boundaries where reliable. Screen-interactive minutes include an interactive screen without proof of user attention. Split intervals at local midnight using actual offsets including DST. Use the union of valid interactive intervals. Collapse overlapping foreground intervals within one package. App foreground times can overlap across packages. Do not derive total screen time by adding app times. Do not infer unlocks from every interactive transition or launches from every foreground transition.
4. If an interval is incomplete or history was lost, mark complete false and omit metrics that cannot be measured. Only mark a finished, adequately covered local day complete. Validate device/OS behavior before supporting new metrics. Proposed morning window is local 04:00–07:00, late night 22:00–04:00 and bedtime the last hour before a known actual bedtime. Split at day boundaries, omit missing signals and document these windows to users before launch. Hourly histograms would require a later version. Never collect content, URLs, messages, queries or a complete installed-app inventory.
5. Sync only when syncing is true. Store any local pending aggregates in a private encrypted queue scoped to the signed-in account and device. Clear it on sign-out, withdrawal, disconnect or deletion. Keep raw events out of storage, logs and crash reports. Use bounded exponential backoff with jitter for transient failures. Offline devices cannot observe cloud revocation instantly. Stop when consent cannot be refreshed. Recheck state on reconnect before upload. Never automatically re-register a disconnected device.

## Version 1 RPC

Use Supabase RPC sadhana_digital with the publishable key and the signed-in user's token over TLS. Never embed a service key. The browser API excludes registration and ingestion. The database trusts auth.uid() for the account. It treats usage as device-reported and cannot prove native provenance. A client-controlled identifier is not attestation. Add proof-of-device if required before shipping Android.

- Register once after opt-in using action register and args {"version":1,"label":"Personal phone"}. Persist the returned server-generated device UUID privately. After a lost registration response reconcile state.devices before retrying. Twelve devices per account including disconnected history. Do not send hardware identifiers.
- Send one full replacement per device and local day. Example contract for test environments only:

```json
{
  "action": "ingest",
  "args": {
    "version": 1,
    "device": "11111111-1111-4111-8111-111111111111",
    "date": "2026-12-20",
    "zone": "Asia/Dhaka",
    "revision": 2,
    "metrics": {"complete": false, "screen": 61, "morning": 9, "unlocks": 4},
    "apps": [{"id":"org.example.reader","name":"Reader","minutes":20}]
  }
}
```

Use an IANA zone and ISO date. Keep local dates stable on travel. Recompute affected buckets under a documented zone policy when correcting history. Increasing revisions up to 2^53−1 replace that device/date atomically. Equal or older revisions respond with updated false and leave sync timestamps unchanged. Never send deltas. Do not combine phones. Daily uploads accept the current local day and up to 730 days back. This window is an ingestion bound, not a deletion schedule.

Required complete boolean. Optional whole-minute screen, morning, bedtime and late in 0–1560, unlocks and openings counts in 0–50000. Missing means unknown. Zero requires a measured zero. Up to 300 distinct package entries, names up to 80 characters, package IDs up to 160. JSON argument bound 96 KiB at the SQL boundary. Omit unavailable apps. Package-level goals and categories live in user options. No raw event endpoint exists.

- Read days with device, from and to (inclusive, up to 62 days). Report dates belong to that device. Synced timestamps represent successful server writes. A disconnect request takes device and blocks future uploads to it. Stop collection locally when Usage Access is removed. Present instructions to turn off Usage Access in system settings, a separate control for cloud sync and a separate erase action.
- Profile birth dates and mentor self-declarations never establish sharing eligibility. Only a trusted external process can provision digital_adults. See [security notes](../SECURITY.md).

## Release gates

Test Android device/OS coverage, consent expiry, crash recovery, work scheduling, clock changes, sign-out, conflicting revisions, offline revocation and account deletion on real hardware. Review platform policy and applicable privacy requirements before distribution. Review storage for app aggregates and index growth, provision ingress quotas and monitor request volumes without logging payloads. No paid third-party intelligence or new hosted service is required by the web implementation.
