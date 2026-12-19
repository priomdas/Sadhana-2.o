import Link from 'next/link';
import { ArrowUp, ChevronRight } from 'lucide-react';
import { Lotus } from '../ui';
import { PublicLinks } from './public-links';

export default function Policy({title,intro,sections}) {
 return <div className="policy" id="top">
  <header className="welcome-nav">
   <Link className="wordmark" href="/welcome"><span className="brand-mark"><Lotus size={29}/></span>Sadhana</Link>
   <Link className="secondary" href="/">Sign in</Link>
  </header>
  <main>
   <div className="policy-lead">
    <Lotus size={220} className="policy-lotus"/>
    <p className="eyebrow">Sadhana · Your daily spiritual journey</p>
    <h1>{title}</h1><p>{intro}</p>
   </div>
   <div className="policy-body">
    <nav aria-label="Contents"><h2>On this page</h2>
     {sections.map(([id,heading])=><a key={id} href={'#'+id}>{heading}<ChevronRight size={16} aria-hidden="true"/></a>)}
    </nav>
    <article aria-label={title}>
     {sections.map(([id,heading,content])=><section key={id} aria-labelledby={id}>
      <h2 id={id} tabIndex={-1}>{heading}</h2>{content}
     </section>)}
     <a href="#top" className="policy-top">Back to top <ArrowUp size={16} aria-hidden="true"/></a>
    </article>
   </div>
  </main>
  <footer><PublicLinks/></footer>
 </div>;
}
