'use client';

import { ChartNoAxesColumnIncreasing, GraduationCap } from 'lucide-react';
import { release } from './release.mjs';
import { Lotus, Modal, useText } from './ui';

const updates=[
 [Lotus,'Daily Sadhana on Home','Log Japa, Arati, reading, and sleep in Simple Mode.'],
 [ChartNoAxesColumnIncreasing,'Analysis and history','See your weekly or monthly summary and open past days.'],
 [GraduationCap,'Study Management is optional','Turn on Study Management or switch to Advanced Mode from My Account.'],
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
  <footer className="release-actions">
   <button type="button" className="secondary" onClick={openAccount}>{t('Open My Account')}</button>
   <button type="button" className="primary" onClick={close}>{t('Got it')}</button>
  </footer>
 </Modal>;
}
