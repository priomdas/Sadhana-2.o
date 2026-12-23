'use client';

import { ChartNoAxesColumnIncreasing, GraduationCap } from 'lucide-react';
import { release } from './release.mjs';
import { Lotus, Modal, useText } from './ui';

const previous=[
 [Lotus,'My Account','Find goals, tools and settings in My Account.'],
 [ChartNoAxesColumnIncreasing,'Analysis and history','See your weekly or monthly summary and open past days.'],
 [GraduationCap,'Study Management is optional','Choose optional tools in My features, then Manage features.'],
];

const lastRelease=[
 [GraduationCap,'Academic Study Tracking','Log hours and minutes or start a study timer.'],
 [Lotus,'Vaishnava Calendar','Browse festivals by month or see upcoming dates.'],
 [ChartNoAxesColumnIncreasing,'Digital Wellbeing','Review available device records and privacy controls.'],
];
const updates=[
 [Lotus,'Report builder','Build a report with the activities you choose.'],
 [ChartNoAxesColumnIncreasing,'Compare periods','Save reporting preferences and compare recorded days.'],
 [GraduationCap,'Print / PDF','Print a compact or detailed report.'],
];
export default function ReleaseNotice({close,openAccount}) {
 const t=useText();
 return <Modal title={t('What’s new in Sadhana {version}?',{version:release.version})} close={close} className="mobile-sheet release-notice" focusHeading>
  <ul className="release-updates">
   {updates.map(([Icon,title,copy])=><li key={title}>
    <span className="release-symbol"><Icon size={20} aria-hidden="true"/></span>
    <div><strong>{t(title)}</strong><p>{t(copy)}</p></div>
   </li>)}
  </ul>
  <details><summary>SADHANA v3.5.0</summary>{lastRelease.map(([,title,copy])=><p key={title}><strong>{t(title)}</strong> · {t(copy)}</p>)}</details>
  <details><summary>SADHANA v3.3</summary>{previous.map(([,title,copy])=><p key={title}><strong>{t(title)}</strong> · {t(copy)}</p>)}</details>
  <footer className="release-actions">
   <button type="button" className="secondary" onClick={openAccount}>{t('Open My Account')}</button>
   <button type="button" className="primary" onClick={close}>{t('Got it')}</button>
  </footer>
 </Modal>;
}
