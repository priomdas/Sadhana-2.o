import Link from 'next/link';
import { ArrowRight, BookOpen, CalendarDays, CircleDot, GraduationCap } from 'lucide-react';
import { Lotus } from '../../ui';
import { PublicLinks } from '../public-links';
export const metadata={title:'Sadhana | Your Daily Spiritual Journey',description:'Track Japa, worship, reading and service, review progress and organize study and rest with Sadhana.'};
export default function Welcome() {
  return <main className="welcome"><header className="welcome-nav"><Link className="wordmark" href="/"><span className="brand-mark"><Lotus size={29}/></span>Sadhana</Link><Link href="/#account" className="secondary">Sign in</Link></header>
    <section className="hero welcome-hero"><div><span className="eyebrow">A space for daily practice</span><h1>Your Daily<br/>Spiritual Journey</h1><p>Sadhana is a daily devotional journal. Track Japa rounds, worship, reading and service, then review your week or month.</p><Link className="hero-button" href="/">Explore Sadhana <ArrowRight size={17}/></Link></div></section>
    <section className="welcome-features">{[[CircleDot,'Chant with intention','Count each round or settle into a distraction-free Japa session.','japa'],[BookOpen,'Make time to read','Keep a devotional bookshelf and pick up where you left off.','library'],[GraduationCap,'Optional study tools','Organize classes, assignments, exams and focused study sessions.','study'],[CalendarDays,'Plan a balanced day','Bring practice, classes, and rest into one schedule.','planner']].map(([Icon,title,copy,id])=><Link key={id} href={'/#'+id} className="panel"><Icon/><h2>{title}</h2><p>{copy}</p></Link>)}</section>
    <section className="public-intro"><h2>One practice, two ways to use Sadhana</h2>
     <p>Start with Simple Mode for daily logging and progress summaries. Switch to Advanced Mode for planning, charts and detailed reports. Both use the same records. You can also connect with a mentor and choose which practice reports to share.</p>
     <p>Sign in with email or Google to save your records across devices. Google provides your account ID, email and basic profile so Sadhana can recognize you. <Link href="/privacy#google">Learn about Google sign-in</Link></p>
    </section>
    <section className="panel faq"><h2>Frequently asked questions</h2><details><summary>How do I start using Sadhana?</summary><p>Create an account and sign in to open your private workspace.</p></details><details><summary>Can I change my chanting goal?</summary><p>Yes. Set your target in Japa or Settings. Past daily targets are preserved when recorded.</p></details><details><summary>Who can see my journal?</summary><p>Your journal is private to your workspace. Download an entry if you choose to share it yourself.</p></details><Link className="primary" href="/#signup">Create an account <ArrowRight size={16}/></Link></section><footer className="welcome-nav public-footer"><PublicLinks about={false}/><a className="android-download" href="/download">Download our Android app</a><Link href="/">Open workspace</Link></footer>
  </main>;
}
