import Policy from '../policy';

export const metadata={title:'Privacy Policy | Sadhana',description:'How Sadhana uses Google sign-in, stores your records and handles sharing, export and account deletion.'};

const sections=[
 ['google','Google sign-in',<>
  <p>You can use email and password or choose Google to create or sign in to your Sadhana account. Google confirms your identity so you can return to the same workspace across devices. You enter your Google password with Google. Sadhana does not receive it.</p>
  <p>Through Supabase Auth, we receive a Google account identifier, email address and verification status, and basic profile information such as your name and, when supplied, a profile photo URL. Supabase stores identity details with your account. We use the identifier and email to match your account, your name as a default display name, and the provider name to show how you sign in. Sadhana’s profile editor lets you choose your own photo.</p>
  <p>Sign-in does not request access to Gmail messages, Drive files, contacts or Google Calendar. The devotional calendar uses a separate festival data source.</p>
  <p>We use Google data for the account and identity features described here. We do not sell it or use it for advertising. Our use and transfer of information received from Google APIs follows the <a href="https://developers.google.com/terms/api-services-user-data-policy">Google API Services User Data Policy</a>, including its Limited Use requirements.</p>
 </>],
 ['records','What you record',<>
  <p>Your workspace stores your settings and the information you choose to enter. Devotional records can reveal religious beliefs. Consider what you want to record, especially in free-text fields.</p>
  <ul>
   <li><strong>Practice and routines.</strong> Japa counts and timing, worship attendance, scripture reading, hearing, service, goals, schedules and reminders power your daily log and progress reports.</li>
   <li><strong>Profile and wellbeing.</strong> Details may include your spiritual name, photo, phone, temple, institution, blood group, sleep and exercise. These support your profile and personal tracking.</li>
   <li><strong>Study and reflection.</strong> Optional tools store subjects, timetables, attendance, assignments, grades, study sessions, notes, attachments and journal entries.</li>
   <li><strong>Connections.</strong> Group membership, mentor requests, sharing choices, feedback and notifications support the community features you use.</li>
  </ul>
 </>],
 ['digital','Optional Digital Wellbeing',<>
  <p>Digital Wellbeing starts off. The browser and installed web app cannot monitor your phone. There is no manual usage log. On supported Android devices, opt in and grant Usage Access to estimate screen interaction, unlocks and foreground app use. Collection begins after consent. The app processes Android events on the phone and keeps encrypted daily summaries for up to 730 days, including hourly totals. Raw events are not uploaded. Cloud sync and inclusion of app names and durations are separate choices. Revoke Usage Access in Android Settings or use the local deletion control to stop collection and erase local reports. Signing out stops collection but retains encrypted summaries.</p>
  <p>When you opt in, Supabase can store your goals, device labels, device identifiers, dates, time zones, coverage, sync times and device-reported daily totals. These may include interactive screen time, morning and bedtime usage, unlocks, app opens, app names, package identifiers, foreground minutes and categories. This feature does not request messages, URLs, searches or the content you view.</p>
  <p>Reports are private unless you explicitly share selected fields for a device and period with a particular connected mentor or administrator. Existing practice access does not grant digital access. Review the preview before granting one opening or rolling access. Printed and saved copies cannot be recalled.</p>
  <p>Use My Account → Data &amp; privacy → Digital Wellbeing Privacy to revoke access, stop uploads, disconnect or erase. Stopping sync retains reports and permissions. Turning the module off keeps saved data and revokes sharing. Erasing digital data removes device history, goals and grants. Account deletion also removes associated access and consent logs. These logs contain account identifiers, actions and times. Data on disconnected devices and copies outside Sadhana may remain.</p>
 </>],
 ['alerts','Android notifications',<>
  <p>Choose optional reminders in My Account → Notifications. Personal schedules and up to 50 recent alerts are stored locally in encrypted app storage. The app prunes alerts older than 30 days when it next runs its reminder checks. Turning off alerts stops future scheduling. You can archive alerts or sign out to remove the local history.</p>
  <p>When enabled and configured, mentor and announcement alerts use Google Firebase Cloud Messaging. Firebase processes installation and delivery identifiers. Sadhana links a device registration token to your account and chosen channels. Push messages use routing identifiers and a category. The app loads protected content after sign-in. Lock-screen previews hide details by default, subject to your Android settings.</p>
  <p>Signing out requests removal of the device registration. Failed requests may leave a registration on the server until cleanup. When the scheduler is running, inactive registrations expire after 45 days and server inbox items are removed after 90 days or sooner for expired announcements. Deleting the account removes its device registrations. Administrative broadcast records with the sender account reference removed may remain after deletion.</p>
 </>],
 ['storage','Storage and devices',<>
  <p>Vercel hosts the web app. Supabase handles authentication and stores synced records in PostgreSQL. These services process requests and may keep technical logs, including IP addresses and request times. Sadhana uses cookies for your session and sign-in preference.</p>
  <p>Your browser stores workspace data in IndexedDB and keeps recovery data locally. An open workspace can queue changes while offline and send them when you reconnect. The app also caches files for faster loading. Signing out can leave local data on the device. On a shared device, sync first, sign out and clear site data.</p>
  <p>When you select a calendar city, the server requests the relevant festival calendar from vaisnavacalendar.info. Timetable text extraction runs in your browser. Files you save as attachments become part of your workspace.</p>
 </>],
 ['sharing','Who can see your data',<>
  <p><strong>Administrators.</strong> Admins and Super Admins can search the account directory by name, email or account ID and view and print selected synced practice reports. The directory may show your Google name if you have not set a profile name. The Super Admin manages roles. This access is independent of mentor consent.</p>
  <p><strong>Mentors.</strong> A connection request shares your display name. To request a mentor you must confirm you are at least 18 and consent to reports. Once accepted, the authorized mentor can see the reports you allow. You can also share weekly totals. In Mentor Connect, use Manage connection to stop detailed reports, stop automatic sharing or remove the connection. Changing access cannot retrieve previously printed or saved copies.</p>
  <p>Reports can include Japa, worship attendance, reading, hearing, service and study minutes. They exclude journal text, personal notes, grades and academic files. Group membership and moderation are separate from mentor report access. Sadhana records some administrative actions and report access in audit logs.</p>
 </>],
 ['controls','Your choices',<>
  <p>Use <strong>My Account → Edit profile</strong> to correct profile details. Use <strong>Data &amp; privacy → Export workspace</strong> to download your workspace records. Keep that file private. Hiding an activity or disabling a feature preserves its records.</p>
  <p>You can remove Sadhana’s access in <a href="https://myaccount.google.com/connections">Google Account connections</a>. Revoking access does not delete your Sadhana account or stored records. If you plan to delete the account, do so while you can still sign in.</p>
 </>],
 ['deletion','Retention and deletion',<>
  <p>We keep synced records while your account exists unless you delete them. Deleted records can leave a deletion marker for synchronization. There is no automatic expiry for inactive accounts in the app.</p>
  <p>Sync pending changes, then go to <strong>My Account → Account management → Delete account</strong>. Check the confirmation box and confirm deletion. When the server completes deletion, it removes your Supabase sign-in account and linked private workspace documents, memberships and mentor connections. The app also attempts to clear your workspace on that browser.</p>
  <p>Group listings, moderation records and audit entries can remain, including references to affected account IDs. Other devices, downloads and printed reports can retain copies. Hosting logs and backups follow the providers’ retention schedules. We cannot promise an exact removal date for those copies.</p>
 </>],
 ['contact','Contact',<p>For a privacy question or if account deletion is unavailable, contact the Sadhana team at <a href="mailto:priomkantidas22@gmail.com">priomkantidas22@gmail.com</a>. Never send a password or a sign-in code.</p>],
];

export default function Privacy(){
 return <Policy title="Privacy Policy" intro="What Sadhana stores, who can read your practice reports and how to manage your information." sections={sections}/>;
}
