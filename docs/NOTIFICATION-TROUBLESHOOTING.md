# Notification troubleshooting

## First test on build 40012

1. Confirm your current build. If it is production 40011, finish any timer and wait for Synced before opening Sadhana-40012-test.apk and choosing Update. Both production certificates match. If Android rejects the file, stop. Never uninstall just to get a test update. Returning to 40011 in place is a downgrade and may be blocked.
2. Use a test account. Open My Account → Notifications → Settings. Enable Remind me on this phone, then choose Allow notifications. Android 13 and newer may show a separate permission dialog. A denial is respected. Use Android settings if you want to change your answer.
3. Tap Test notification. Check the system shade. This is an explicit local test on the Scheduled reminders channel, separate from the normal time and frequency filters. It does not test Firebase or write a devotional entry.
4. Set a reminder a few minutes ahead, outside quiet hours. Keep the category enabled. Background the app, lock the phone, then check the notification and use Snooze. Repeat with Wi-Fi and mobile data off after the plan has synced. Specific remaining-round claims should change to neutral text when the device cannot verify current records.
5. Reopen the app and check the Bell inbox. Tap a reminder and confirm its route. Test a second time after swiping the app away, and again after rebooting and unlocking. Force-stop is different from normal process death. Android can suspend scheduled work until the next manual launch.

## If nothing appears

- Check Android → Apps → Sadhana → Notifications and the individual channel. The gear opens channel settings for sound and vibration. DND, battery saver, sleeping-app restrictions and work profiles can affect display.
- Check quiet hours and the daily cap. The default quiet period is 22:00 to 07:00 unless changed. Early morning reminders within this interval are suppressed. A daily cap of three is the default. Only calendar alerts have an optional in-app quiet exception. Android system restrictions still apply.
- Check app timezone, calendar city and current date. Check whether the goal is complete, hidden or already notified. For Digital Wellbeing, enable tracking, grant Usage Access and choose a positive goal. A reminder can only use device-reported data. For study, check the student profile and independent study toggles.
- Reopen periodically to refresh the local 30-day schedule. A stale event can expire without being shown. A deleted schedule or a changed record can remove a pending alert.
- On 40012 before migration and server deployment, remote registration, account archive, server-wide mark-all and admin announcements may be unavailable. Use the existing single-item Mark read action. See [FCM setup](FCM-SETUP.md).

## Remote diagnostics for an authorized operator

Use a test Firebase project or isolated test recipients only. Confirm the matching Android client, Google Play services, a working sign-in, remote category opt-in and network access. Check the scheduler endpoint returns 401 without an authorization secret. Check aggregate states from the database with an authorized SQL account.

~~~sql
select state,count(*) from sadhana_private.push_jobs group by state;
select count(*) as recent_devices from sadhana_private.push_devices
 where updated_at > now()-interval '24 hours';
~~~

Do not log or share token values, session cookies or credentials. Queued means waiting. Claimed means a worker holds a lease. Accepted means FCM accepted the request. A read mark is separate. Skipped means the job no longer qualified. Check expiry, scheduler health and token freshness before changing retry policy. An invalid provider registration is removed. Never send an all-member test broadcast.
