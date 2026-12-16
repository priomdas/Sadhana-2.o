const eventDate=/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z)?)?$/;
const unescapeText=value=>value.replace(/\\([nN,;\\])/g,(_,char)=>char.toLowerCase()==='n'?'\n':char).trim();

export function importVaishnavaCalendar(content,zone) {
 const formatter=new Intl.DateTimeFormat('en-CA',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
 function readDate(property) {
  const match=property?.value.match(eventDate);
  if(!match)return null;
  const [,year,month,day,hour,minute,second,utc]=match;
  const date=year+'-'+month+'-'+day;
  const time=hour?hour+':'+minute:'';
  const moment=new Date(date+'T'+(time||'00:00')+':'+(second||'00')+'Z');
  if(!Number.isFinite(moment.getTime())||moment.toISOString().slice(0,10)!==date)return null;
  if(!time||(!utc&&!['UTC','Etc/UTC'].includes(property.zone)))return {date,time};
  const parts=Object.fromEntries(formatter.formatToParts(moment).map(part=>[part.type,part.value]));
  return {date:[parts.year,parts.month,parts.day].join('-'),time:parts.hour+':'+parts.minute};
 }
 const lines=content.replace(/^\uFEFF/,'').replace(/\r?\n[ \t]/g,'').split(/\r?\n/);
 if(!lines.some(line=>line.toUpperCase()==='BEGIN:VCALENDAR'))throw new Error('Choose a GCal iCalendar (.ics) export.');
 const events=[];
 let event;
 let inAlarm=false;
 for(const line of lines){
  const separator=line.indexOf(':');
  if(separator<0)continue;
  const [name,...params]=line.slice(0,separator).split(';');
  const value=line.slice(separator+1);
  if(line.toUpperCase()==='BEGIN:VEVENT'){event={};inAlarm=false;continue;}
  if(!event)continue;
  if(line.toUpperCase()==='BEGIN:VALARM'){inAlarm=true;continue;}
  if(line.toUpperCase()==='END:VALARM'){inAlarm=false;continue;}
  if(inAlarm)continue;
  if(line.toUpperCase()==='END:VEVENT'){
   const start=readDate(event.DTSTART);
   const end=readDate(event.DTEND);
   const title=unescapeText(event.SUMMARY?.value||'').slice(0,220);
   if(event.RRULE||event.RDATE)throw new Error('Export the GCal dates as individual events, without recurrence rules.');
   if([event.DTSTART,event.DTEND].some(p=>p?.zone&&p.zone!==zone&&p.zone!=='UTC'&&p.zone!=='Etc/UTC')){
    throw new Error('The file uses a different time zone. Select the time zone used in the export.');
   }
   if(start&&title&&event.STATUS?.value.toUpperCase()!=='CANCELLED'){
    const notes=unescapeText(event.DESCRIPTION?.value||'').slice(0,650);
    const text=title.normalize('NFD').replace(/\p{Diacritic}/gu,'');
    const category=/paran|break[ -]?(?:the )?fast/i.test(text)?'Parana':/ekada[sd]|mahadvada/i.test(text)?'Ekadashi':'Festival';
    events.push({...start,end:end?.date===start.date?end.time:'',title,notes,category});
   }
   event=null;
   continue;
  }
  event[name.toUpperCase()]={value,zone:params.find(param=>param.toUpperCase().startsWith('TZID='))?.slice(5).replace(/^"|"$/g,'')};
 }
 if(!events.length)throw new Error('The file contains no dated calendar events.');
 const unique=[...new Map(events.map(event=>[JSON.stringify(event),event])).values()].sort((a,b)=>a.date.localeCompare(b.date)||a.time.localeCompare(b.time));
 if(new TextEncoder().encode(JSON.stringify(unique)).length>150000)throw new Error('Export a smaller date range, such as one calendar year.');
 return unique;
}
export const calendarCities=[
 {id:'dhaka',city:'Dhaka',zone:'Asia/Dhaka',fileCity:'Dhaka [Bangladesh]'},
 {id:'mayapur',city:'Mayapur',zone:'Asia/Kolkata',fileCity:'Mayapur [India]'},
 {id:'kolkata',city:'Kolkata',zone:'Asia/Kolkata',fileCity:'Calcutta [India]'},
];
export const publishedCalendarYears=[2026,2027];
