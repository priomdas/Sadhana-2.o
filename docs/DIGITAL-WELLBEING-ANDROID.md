# Sadhana Android • Digital Wellbeing

## Test on a phone

1. Keep the existing 40002 installation. Install android/build/Sadhana-4.0.0-40003-debug.apk over it. Verify versionCode 40003 with Android package tools if needed. Use an isolated test account. The APK uses the existing live sign-in service. Do not uninstall a build with unsynced records.
2. Under My Account → Manage Features verify Digital Wellbeing starts off for a new account. Turn it on. Open Digital Wellbeing from the features list if necessary. Review the explanation. Enabling the module does not grant Android access.
3. Tap Grant Usage Access. First return without granting. Confirm tracking stays off. Then grant Sadhana access under Android Settings → Special app access → Usage access. On devices where Android restricts sideloaded apps, respect the device's security policy. Android 9 or newer is required for interactive screen events.
4. Return to the app. Keep cloud sync and sharing off. Switch to a reader for three minutes and another app for two minutes. Turn the screen off for a minute, unlock and reopen Sadhana. Refresh reports and select Daily. Compare the interval after consent with Settings → Digital Wellbeing. Record phone model, OS, timezone and measurements without exposing private apps.
5. Check app labels, daily hourly breakdown, last 7 and 30 days, app categories, goals, local personal reports and Android print preview. Repeat after midnight. Partial days contribute to totals but not complete-day averages.
6. In an authenticated session, turn off connectivity, use other apps, return and retry. Reconnect. Test force-stop, reboot, switching accounts and sign-out. Cold start requires online session verification. Existing account history should not appear in another account.
7. Revoke Android access and reopen the app. Expect collection and new uploads to stop. Stop collection in the UI to pause explicitly. Re-enable and check that the paused interval was omitted. Erase on this phone destroys the local encryption key and summaries. Cloud deletion and revoking Android permission are separate controls.

## Consent and synchronization

The account feature flag, personal goals and global sync switch use the existing service. Phone summaries work without enabling cloud sync. On-device collection and uploading from this phone are separate choices. In Privacy & sharing enable Sync device usage, then Upload daily summaries from this phone. A further switch includes app names, package IDs and minutes. Sync can include previously saved consented days. Setting categories or goals for named apps stores those preferences, including their app identifiers, in the existing account options. No hourly buckets or icons are uploaded. Disabling sync does not erase prior uploads or revoke existing shares.

**Deployment dependency.** Apply 013 after 012 before publishing the new sharing controls. Older APKs continue receiving the legacy eligibility flag for enabled modules. No verification record is needed. Failed uploads stay pending and retry on resume, view, reconnect or refresh.

After authorized staging rollout, verify registration and one row per owner/device/local day. Retry unchanged data, test offline retry, inspect the server sync timestamp and compare web reports. Try summary-only first. Verify no app data in the uploaded day. Test explicit app consent separately. Use independent eligible mentor and admin accounts, narrow fields and test revocation, expiration, one-use views and export. Verify members with no age record can share voluntarily and unrelated accounts cannot access reports. Disconnect or erase and check that old devices do not automatically register again.

## Measurement and storage

UsageStatsManager.queryEvents runs while the app is open. No permanent service, VPN, accessibility service, screen capture, notification listener or unrestricted app visibility. The Java collector folds interactive intervals separately from active package sets, splits at device-local day and hour boundaries, counts keyguard-hidden events and estimates foreground transitions. Multi-window use can exceed the screen total. Picture-in-picture, lock screens, system activities, multiple instances and OEM event filtering may differ from Android's dashboard. Unknown labels use package names. The first 20 available icons are resolved locally.

Morning means 05:00–09:00. Late night means 22:00–05:00 within each local day. Bedtime estimates use a recorded bedtime with the previous hour inside the same consented date. Cross-midnight windows are omitted. Partial days, restarts and unknown initial screen state affect coverage. Missing or delayed OEM events can still skew estimates. Current day and two previous dates are recomputed with up to one prior day of permitted context. Longer gaps may remain missing. Timezone changes start a new interval; existing dates from a different timezone are preserved instead of merging unlike zones. Revocation is checked on access, not continuously while the app is closed.

Only summaries and sync metadata persist in per-account AES-GCM storage under an Android Keystore key. Old daily rows are pruned on collection after 730 days. Sign-out suspends collection and retains local history. WebView calls require the account established by the native session. The server enforces caller, device, consent and revision checks. These measurements are self-reported estimates with no hardware attestation. A lost device registration response may require removing a redundant device. The existing ingest limit is 300 apps and 96 KiB per request.

## Version 1 RPC example for isolated tests

Register with action register and args {"version":1,"label":"Android"}. Keep the returned UUID in encrypted storage. There is a 12-device limit including disconnected history. Ingest replaces one full local date per device when the revision increases.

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
