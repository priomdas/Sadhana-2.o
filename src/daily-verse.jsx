'use client';
import {ArrowUpRight} from 'lucide-react';
import {dailyVerse} from './model.mjs';
import {Lotus,useText} from './ui';

export function DailyVerse({today,language}){
 const t=useText();
 const verse=dailyVerse(today);
 const script={bn:'sa-Beng',hi:'sa-Deva',en:'sa-Latn'}[language]||'sa-Latn';
 const ref=verse.ref.split('.').map(part=>Number(part).toLocaleString(language)).join('.');
 return <section className="panel verse daily-verse" aria-label={t('Verse of the day')}>
  <span className="verse-motif" aria-hidden="true"><Lotus size={102}/></span>
  <h2 className="eyebrow"><Lotus size={20} aria-hidden="true"/>{t('Verse of the day')}</h2>
  <blockquote lang={script} cite={verse.url}>{verse.sanskrit[language]||verse.sanskrit.en}</blockquote>
  {verse.translation[language]&&<p lang={language}><strong>{t('Translation')} · </strong>{verse.translation[language]}</p>}
  <a href={verse.url+'#'+verse.translationId} target="_blank" rel="noopener noreferrer">
   <span>{t('Bhagavad-gita')} {ref}</span>
   <span>{t('Read original translation in English')} <ArrowUpRight size={15} aria-hidden="true"/></span>
  </a>
 </section>;
}
