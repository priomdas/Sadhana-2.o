export const categories=['Spiritual','Education','Productivity','Communication','Social media','Entertainment','Other'];
export const fields={screen:'Total screen time',average:'Daily average',daily:'Daily screen time',goal:'Goal consistency',morning:'Morning usage',bedtime:'Before bedtime',unlocks:'Unlocks',apps:'Selected app names and durations',category:'App categories'};
export function platform(host){
 if(!host?.navigator)return 'Unsupported platform';
 if(host.SadhanaNative?.version===1&&host.SadhanaNative?.usageAccess===true&&host.SadhanaNative?.platform==='android')return 'Android companion';
 return host.navigator.standalone||host.matchMedia?.('(display-mode: standalone)').matches?'Installed web app':'Web browser';
}
const commonNames={'com.google.android.youtube':'YouTube','com.instagram.android':'Instagram','com.facebook.katana':'Facebook','com.facebook.orca':'Messenger','com.whatsapp':'WhatsApp','com.android.chrome':'Chrome'}
export function displayApp(app){
 if(app.name&&app.name!==app.id)return app
 const parts=String(app.id).split('.').filter(s=>!['com','org','net','android','app','mobile'].includes(s))
 const word=parts.at(-1)||'App'
 return {...app,name:commonNames[app.id]||word.charAt(0).toUpperCase()+word.slice(1).replaceAll('_',' ')}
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
  apps.set(app.id,{...displayApp(app),minutes:(apps.get(app.id)?.minutes||0)+app.minutes});
 }
 const list=[...apps.values()].sort((a,b)=>b.minutes-a.minutes);
 return {...totals,apps:list,appTotal:sum(list.map(a=>a.minutes)),days:complete.length,
  average:complete.length?Math.round(sum(complete.map(r=>r.metrics.screen))/complete.length):null,
  met:options.limit?complete.filter(r=>r.metrics.screen<=options.limit).length:null,
  latest:rows.map(r=>r.synced).sort().at(-1)};
}
