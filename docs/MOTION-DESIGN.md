# SADHANA 4.0 motion and interaction

Build 40014 shares React and CSS between Next.js and the Java WebView bundle. The signed-in shell owns the duration tokens in src/app/motion.css. Android bundles that stylesheet through src/app/layout.jsx. Keep new rules scoped to the shell so public authentication pages keep their appearance.

| Interaction | Duration | Behaviour |
| --- | --- | --- |
| Press | 100 ms | Small scale change. The click commits immediately. |
| Counts, feedback and selection | 160 ms | The real value replaces the previous value. No interpolation of text. |
| Surface and dialog | 210 ms | Theme colours settle. Dialog surfaces remain legible as the backdrop fades. |
| Page | 240 ms | Short horizontal entry, opposite direction for history return. No exit queue. |
| Mobile form | 280 ms open, 120 ms dismiss | Only clean manual dismissal animates out. Submission and urgent transitions do not wait. |
| Rings and bars | 390 ms | Actual progress and subtle chart entrance. Print removes motion. |
| Japa goal | 480 ms | A single lotus in the goal toast on crossing the existing threshold. |

## Behaviour

- Settings in My Account → Accessibility include the existing animation preference. System reduced motion takes precedence over animations. No decorative loop is required. Backgrounding pauses decorative CSS motion and display clocks. A changed sleep interval reuses the existing rest calculation. Missing endpoints stay hollow.
- Haptic feedback starts off. Only a compatible Android bridge with a vibrator exposes the switch. View.performHapticFeedback uses normal system controls and rate limiting. No new vibration permission. Rounds, timer changes and selected dialog saves can trigger it. It never confirms cloud sync.
- On supported Android pages a vertical pull past 88 CSS pixels from the outer scroll boundary requests the existing sync. Controls, nested scrollers, horizontal movement and open dialogs are excluded. Daily pages, Analysis and Calendar are eligible. No document reload.
- A header swipe on a mobile form follows the same dismiss path as Back. Changed mobile-sheet and record-modal form controls prompt to discard. Keep editing preserves the mounted form. Instant settings, non-form dialogs and mandatory update flows retain their own semantics. Native keyboard and date pickers remain in use.
- The existing Android icon and platform splash are retained. Android 12+ reads the day or night launch surface. The cached surface bridges WebView startup until signed-in preferences load. System bars take their contrast from the actual colour. Android 13+ uses OnBackInvokedDispatcher and older versions retain the back handler.

See [device QA](../qa/sadhana-4.0-native-experience/REPORT.md) for hardware limitations.
