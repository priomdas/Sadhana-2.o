export const special={
 id:'narottama-kirtan-2027',date:'2027-02-19',through:'2027-02-21',allDay:true,
 title:'Narottama Kirtan Mohotsava 2027',category:'Kirtan & Special Events'
};
export function calendarEvents(items){
 const result=new Map([[special.id,special]]);
 for(const item of items){
  if(item.date>=special.date&&item.date<=special.through&&
    /^(Narottama Kirtan Mohotsava( 2027)?|নরোত্তম কীর্তন মহোৎসব( ২০২৭)?)$/i.test(item.title.trim()))continue;
  const category=item.category==='Festival'?(/disappearance/i.test(item.title)?'Disappearance Day':/appearance/i.test(item.title)?'Appearance Day':item.category):item.category;
  const key=JSON.stringify([item.date,item.title,item.time,item.end,item.notes,category]);
  result.set(key,{...item,category,id:key});
 }
 return [...result.values()].sort((a,b)=>a.date.localeCompare(b.date)||(a.time||'').localeCompare(b.time||''));
}
export const onDate=(event,date)=>date>=event.date&&date<=(event.through||event.date);
export const upcomingEvents=(events,today)=>events.filter(e=>(e.through||e.date)>=today);
