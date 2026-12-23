import Link from 'next/link'
import {notFound} from 'next/navigation'
import {Lotus} from '../../ui'
import {PublicLinks} from '../public-links'
import manifest from '../../../public/android/stable.json'
import styles from './download.module.css'

export const metadata={title:'Sadhana for Android',description:'Official Android releases and installation guidance for Sadhana.'}

export default function Download(){
 const r=manifest
 const approved=r.schema===1&&r.channel==='stable'&&r.applicationId==='app.sadhana.practice'&&
  Number.isSafeInteger(r.versionCode)&&r.versionCode>0&&/^\d+\.\d+\.\d+$/.test(r.versionName)&&
  r.url==='https://github.com/priomdas/Sadhana-2.o/releases/download/android-stable-'+r.versionCode+'/Sadhana-'+r.versionCode+'.apk'&&
  r.bytes>0&&/^[a-f0-9]{64}$/.test(r.sha256)&&r.notes?.en?.length>0
 if(process.env.VERCEL && (!approved||process.env.SADHANA_DOWNLOAD_APPROVED==='0'))notFound()
 return <main className={'welcome '+styles.page}>
  <header className="welcome-nav"><Link href="/" className="wordmark"><span className="brand-mark"><Lotus/></span>Sadhana</Link><Link href="/" className="secondary">Open web app</Link></header>
  <section className={styles.intro}><div className="eyebrow">Growing together</div>
   <h1>Sadhana for Android</h1><p>Carry your daily practice, Japa counter and study tools with you. Digital Wellbeing is optional and requires Usage Access.</p></section>
  <section className="panel">{approved?<><h2>Version {r.versionName} · {r.versionCode}</h2>
   <p>{r.date.slice(0,10)} · {r.minSdk===26?"Android 8.0+": "Android API "+r.minSdk+"+"} · {(r.bytes/1048576).toFixed(2)} MB</p>
   <a className="primary" href={r.url}>Download Android APK</a>
   <p><strong>Using a test build?</strong> This release uses a different signing key. Verify your synced records before switching. Uninstalling erases data stored only on your phone.</p>
   <h3>What’s new</h3><ul>{r.notes.en.map((note,i)=><li key={i}>{note}</li>)}</ul>
   <details><summary>Verify the SHA-256 checksum</summary><code>{r.sha256}</code></details></>:
   <><h2>Public release coming soon</h2><p>No Android APK has been approved for public download yet. You can keep using Sadhana on the web.</p></>}</section>
  <section><h2>Installing safely</h2><ol>
   <li>Use the official link on this page when available. Save your work and finish syncing first.</li>
   <li>Open the APK. If prompted, allow installation from your browser for this download. Review Android’s checks before confirming.</li>
   <li>Turn off that permission afterwards. For future updates, open My Account → Help &amp; guided setup.</li>
  </ol><p>If Android rejects an update, keep your existing app installed. Contact <a href="mailto:priomkantidas22@gmail.com">support</a> before changing anything.</p>
  <p>The app checks for releases on Sadhana’s website. APK downloads go through GitHub. These requests expose network information such as your IP address. The updater does not send your practice records.</p></section>
  <footer className="welcome-nav public-footer"><PublicLinks/></footer>
 </main>
}
