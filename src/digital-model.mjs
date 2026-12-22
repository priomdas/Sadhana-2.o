export const categories=['Spiritual','Education','Productivity','Communication','Social media','Entertainment','Other'];
export const fields={screen:'Total screen time',average:'Daily average',daily:'Daily screen time',goal:'Goal consistency',morning:'Morning usage',bedtime:'Before bedtime',unlocks:'Unlocks',apps:'Selected app names and durations',category:'App categories'};
export function platform(host){
 if(!host?.navigator)return 'Unsupported platform';
 if(host.SadhanaNative?.version===1&&host.SadhanaNative?.usageAccess===true&&host.SadhanaNative?.platform==='android')return 'Android companion';
 return host.navigator.standalone||host.matchMedia?.('(display-mode: standalone)').matches?'Installed web app':'Web browser';
}
export function aggregate(rows,options={}){
 const apps=new Map();
 const sum=values=>values.length?values.reduce((a,b)=>a+b,0):null;
 const totals={};
 for(const k of ['screen','morning','bedtime','late','unlocks','openings']){
  totals[k]=sum(rows.map(r=>r.metrics[k]).filter(Number.isFinite));
 }
 const complete=rows.filter(r=>r.metrics.complete&&Number.isFinite(r.metrics.screen));
 for(const row of rows)for(const app of row.apps){
  apps.set(app.id,{...app,minutes:(apps.get(app.id)?.minutes||0)+app.minutes});
 }
 const list=[...apps.values()].sort((a,b)=>b.minutes-a.minutes);
 return {...totals,apps:list,appTotal:sum(list.map(a=>a.minutes)),days:complete.length,
  average:complete.length?Math.round(sum(complete.map(r=>r.metrics.screen))/complete.length):null,
  met:options.limit?complete.filter(r=>r.metrics.screen<=options.limit).length:null,
  latest:rows.map(r=>r.synced).sort().at(-1)};
}
