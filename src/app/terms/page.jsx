import Link from 'next/link';
import Policy from '../policy';

export const metadata={title:'Terms of Service | Sadhana',description:'Terms for using Sadhana, including your account, practice records, mentor connections and community participation.'};

const sections=[
 ['service','Using Sadhana',<>
  <p>By creating an account or using Sadhana, you agree to these terms. If you do not agree, please do not use the workspace. Read the <Link href="/privacy">Privacy Policy</Link> before entering personal information.</p>
  <p>Sadhana helps you record devotional activities, review progress and organize study and daily routines. Simple and Advanced modes use the same records. Progress indicators summarize what you log. They do not measure spiritual worth.</p>
 </>],
 ['account','Your account',<>
  <p>Use an email address or Google account you control. Google sign-in is optional and lets us identify your account and open your workspace. See <Link href="/privacy#google">how Google sign-in works</Link>.</p>
  <p>Keep your credentials private, use a trusted device and sign out when finished. If you need permission from a parent or guardian to use the service, obtain it before creating an account. You must be at least 18 to request a mentor connection.</p>
 </>],
 ['content','Records and uploads',<>
  <p>You retain your rights to your original content. You allow Sadhana to store, process, display and synchronize it to provide the features you use, including authorized reports. Only upload material you have permission to use and share.</p>
  <p>Check imported timetables, reports and calendar dates for accuracy. Confirm fasting and observance times with your local temple. Sleep and wellbeing tools are personal logs and do not provide medical advice.</p>
 </>],
 ['community','Mentors and community',<>
  <p>Requesting a mentor requires your consent to report sharing after acceptance. Review sharing in Mentor Connect and change it or remove the connection at any time. Authorized administrators can separately review and print selected practice reports as described in the <Link href="/privacy#sharing">sharing policy</Link>.</p>
  <p>Respect other members. Do not harass anyone, impersonate a mentor, send spam or publish private information without permission. Mentors and administrators must use records only for their authorized responsibilities and protect any copies they make.</p>
  <p>Do not bypass access controls, interfere with synchronization or attempt to read another person’s private workspace. Access or roles may be restricted to address misuse.</p>
 </>],
 ['availability','Availability and backups',<>
  <p>Internet access is required to verify sign-in and sync records. An open workspace can hold pending changes locally. Check the sync status before switching devices or clearing browser storage. Export a copy of important records regularly.</p>
  <p>Availability depends on hosting, authentication and other services. Outages, device settings and browser permissions can affect access or reminders. Check schedules independently for time-sensitive commitments. External websites have their own terms and privacy practices.</p>
 </>],
 ['leaving','Leaving Sadhana',<p>You can stop using Sadhana at any time. To close your account, sync your records, export anything you need, then open <strong>My Account → Account management → Delete account</strong> and confirm. Read <Link href="/privacy#deletion">what deletion removes and what may remain</Link>.</p>],
 ['contact','Changes and contact',<p>We will publish updated terms on this page. For questions about these terms, contact the Sadhana team at <a href="mailto:priomkantidas22@gmail.com">priomkantidas22@gmail.com</a>.</p>],
];

export default function Terms(){
 return <Policy title="Terms of Service" intro="The responsibilities that come with keeping a personal practice log, sharing reports and participating in Sadhana." sections={sections}/>;
}
