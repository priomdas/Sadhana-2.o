# Android experience measurements

Compared assets extracted from the released APK 40013 and the local signed APK 40014. Desktop Chrome opened the actual bundles using Playwright request routing at the Android asset origin. Account and data responses were fixtures. Each column below is a single run, at 390 × 844 CSS pixels. OS launch, network latency, ART, WebView, storage on a phone and GPU frame times are outside this measurement.

| Probe | 40013 | 40014 |
| --- | ---: | ---: |
| Navigation start to Playwright finding the signed-in view | 484.5 ms | 479.0 ms |
| Hash change to Japa button visible | 50.1 ms | 46.1 ms |
| 108 clicks paced by requestAnimationFrame | 1795.6 ms | 1798.8 ms |
| p95 click to next frame callback | 16.9 ms | 17.1 ms |
| JS heap sample after taps, bytes | 9,509,119 | 9,634,871 |
| Idle Focus 250 ms callbacks in 3.1 seconds | 13 | 0 |
| APK bytes | 13,723,904 | 13,729,668 |

The idle timer improvement is clear. The other differences are small and noisy. These samples do not show a general speedup, a memory leak or a real phone frame rate. The click test includes frame pacing. It measures neither Android input latency nor time to display pixels.

## Engineering findings

- Focus used to tick four times a second while idle. Focus and academic study now wake near a second boundary only while running and visible. Session elapsed time still comes from stored start and elapsed values. Returning to the foreground refreshes immediately.
- An unchanged bead count can skip rendering the 108 bead nodes. Workspace preference derivation uses the documents object as its invalidation boundary. Academic charts now use one peak calculation and a set of recorded dates instead of scanning all rows and sessions inside each bar.
- Ten-second workspace polling skips hidden tabs. Pending writes retain their own flush path. Inbox events from simultaneous focus and visibility changes are coalesced. Unchanged inbox data reuses state. The private write journal, pending identifiers, conflict checks and session requirements are unchanged.
- Usage refresh already shares in-flight work per user. Alert scheduling already coalesces calls and checks freshness. Keep both behaviours. Authentication, image assets, cloud functions and the existing APK verification algorithm were left intact. No new library or network service was added.
- Retest on an inexpensive phone with Android Studio profiler, cold and warm launches, a long history, 30-day charts, rapid Japa, pending offline records and battery saver. Measure p50 and p95 across repeated runs before comparing devices.

## Reproduction

Use the checkout root. Extract each APK assets directory into android/build/before-client and android/build/after-client with the assets path component stripped. Run node qa/sadhana-4.0-native-experience/capture.mjs and walkthrough.mjs with before or after as the last argument. The latter needs Playwright FFmpeg. The updater and alert fixture scripts use the corresponding bundle and local test release metadata. No live notification or update is needed.
