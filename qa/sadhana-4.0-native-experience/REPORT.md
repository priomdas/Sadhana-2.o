# SADHANA 4.0 · Phase E pilot candidate

24 December 2026 · Local signed Android build 40014 · version 4.0.0

Production remains on build 40013. No release, database change, push broadcast or signing-key change was made. App shell implementation is React in a Java WebView. There is no Capacitor or Kotlin host to migrate.

## Verification

| Check | Observed result |
| --- | --- |
| Next.js production build | Passed |
| Node unit, database, model and sync tests | 48 passed |
| Playwright browser suite | 101 passed in 1.6 minutes. The initial 1 px notification sheet offset was fixed before the full rerun. |
| Java updater and transfer checks | 22 passed, including signer, package, hash and Android version rejection |
| Release assembly | Passed. Android emitted deprecated API warnings. |
| APK asset tests in Chrome | Authentication retry, DNS and timeout states, usage in en/bn/hi, Simple and Advanced reports, alert permission and notification routing fixtures, update cancellation, installation permission and retry fixtures passed. |
| Interaction tests | Opt-in haptic bridge, no web control, goal and extra rounds, 108 taps and undo, draft retention, reduced motion, study and focus pause/resume, offline queueing, pull sync, roles and permissions covered. |
| Physical Android, emulator, real Firebase and OAuth round trips | Pending. No ADB device or AVD was available. |

The simulated device registered one feedback call for one Quick Add and three system surface changes. These are bridge events. Real vibration and system bars require device verification. API failures and server responses were mocked. Eight daily logging actions took 1,566 ms in the browser suite.

## Visual evidence

[Before video](before/walkthrough.webm) · [After video](after/walkthrough.webm) · [Performance notes](../../docs/ANDROID-PERFORMANCE.md) · [Motion rules](../../docs/MOTION-DESIGN.md)

| Area | Baseline | Candidate |
| --- | --- | --- |
| Simple Home and Daily Progress | [40013](before/simple-en-home.png) | [40014](after/simple-en-home.png) |
| Advanced Home | [40013](before/advanced-en-home.png) | [40014](after/advanced-en-home.png) |
| Japa | [40013](before/advanced-en-japa.png) | [40014](after/advanced-en-japa.png) |
| Goal | [40013](before/simple-en-goal.png) | [40014](after/simple-en-goal.png) |
| Mobile form | [40013](before/simple-en-sheet.png) | [40014](after/simple-en-sheet.png) |
| Academic | [40013](before/simple-en-academic.png) | [40014](after/simple-en-academic.png) |
| Analysis | [40013](before/analysis.png) | [40014](after/analysis.png) |
| Digital Wellbeing | [40013](before/usage.png) | [40014](after/usage.png) |
| Notifications | [40013](before/advanced-en-notifications.png) | [40014](after/advanced-en-notifications.png) |
| Update download | [40013](before/update/en-download.png) | [40014](after/update/en-download.png) |
| Appearance | [40013](before/appearance.png) | [40014](after/appearance.png) |
| Bengali, Divine Night, 320 px | [40013](before/simple-bn-home.png) | [40014](after/simple-bn-home.png) |

The 49 screenshots and two walkthroughs are browser captures of the packaged UI. Update dialogs use simulated 40009 → 40010 metadata. The digital error state and the populated sample are separate cases. Native splash and system screens have no physical capture yet. [Haptic preference](after/accessibility.png) is shown with simulated hardware.

## Release preparation

- File in the checkout is android/build/Sadhana-40014.apk. SHA-256 is 77fce91d2ec7ef3cab907d75c9374deb97da6f07104da5126620233606cdbea6.
- Existing and candidate APKs use app.sadhana.practice, minSdk 26 and the same release certificate SHA-256 e93fd52bc6b4ecbf4894b8b52ea59174559761e7af6c0055d5b812e7c7c35074. Build code advances from 40013 to 40014. Both APK hashes match the respective published and draft metadata. No permissions were added to the source manifest. Automatic approval review hit its usage limit during an additional side-by-side SDK manifest comparison. That extra check did not run.
- Test as an in-place upgrade on an authorized device with 40013. Finish active work and sync first. Do not uninstall. Check the installer offers Update and retains the account and practice records. If the candidate is installed locally it will not see a later release with the same code as newer.
- Before public release, repeat APK permission comparison, complete device checks and obtain owner approval. Follow [release guide](../../docs/ANDROID-RELEASE-GUIDE.md). Publish a release from the matching approved source commit. Run android/prepare.ps1 with the signed APK, android/notes-stable.json, stable channel and VerifyPublished. Only activate public/android/stable.json after matching the public download. Never commit local credentials or a draft manifest.

## Device checks before pilot

1. Use a low-end Android 8–10 phone with 2–3 GB RAM and three-button navigation, a modern gesture device with a cutout and Android 15 or 16. Test portrait, landscape, dark startup, keyboard resizing, native date/time controls, TalkBack, large text, disabled motion and system haptics off.
2. Test email and Google callback, signed-out and warm notification opens, quiet hours, Android notification denial, real targeted FCM with permission, usage access and revocation. No general announcement.
3. Tap 108 times, undo, pass the goal, change days, cross midnight in the sleep timeline, pause and restore timers after background and process death. Verify pending edits survive a controlled restart and reconnect once without duplicate sessions. Confirm Back and header swipe protect unsaved entries.
4. Recheck physical printing and PDF charts, permissions, installer denial and retry. Capture the native splash, system bars and real update sequence. Battery impact, hardware latency, network delivery and actual upgrade retention remain unverified.
