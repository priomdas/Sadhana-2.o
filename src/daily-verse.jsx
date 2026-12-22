'use client';
import {ArrowUpRight} from 'lucide-react';
import {dailyVerse} from './model.mjs';
import {Lotus,useText} from './ui';

export function DailyVerse({today,language}){
 const t=useText();
 const verse=dailyVerse(today);
 const ref=verse.ref.split('.').map(part=>Number(part).toLocaleString(language)).join('.');
 return <section className="panel verse daily-verse" aria-label={t('Verse of the day')}>
  <span className="verse-motif" aria-hidden="true"><Lotus size={102}/></span>
  <h2 className="eyebrow"><Lotus size={20} aria-hidden="true"/>{t('Verse of the day')}</h2>
  <blockquote lang="sa" cite={verse.url}>{verse.sanskrit}</blockquote>
  <p><strong>{t('Paraphrase')} · </strong>{verse.meaning[language]||verse.meaning.en}</p>
  <a href={verse.url} target="_blank" rel="noopener noreferrer">
   <span>{t('Bhagavad-gita')} {ref}</span>
   <span>{t('Read full verse')} <ArrowUpRight size={15} aria-hidden="true"/></span>
  </a>
 </section>;
}
