const weekdays=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
const dayPattern=new RegExp('\\b('+weekdays.map(day=>day.slice(0,3)+'(?:'+day.slice(3)+')?').join('|')+')\\b','i');
const hours=/(\d{1,2})(?:[:.]([0-5][0-9]))?\s*([ap]\.?m\.?)?\s*[-\u2013\u2014]\s*(\d{1,2})(?:[:.]([0-5][0-9]))?\s*([ap]\.?m\.?)?/i;
const toMinutes=(h,m,period)=>{
 const hour=Number(h);
 if(hour>23 || (period&&(hour>12||hour<1)))return NaN;
 return (period?(hour%12)+(/^p/i.test(period)?12:0):hour)*60+Number(m||0);
};
const time=value=>String(Math.floor(value/60)).padStart(2,'0')+':'+String(value%60).padStart(2,'0');
export function timetableSuggestions(text) {
 const result=[];
 let day='';
 for(const original of text.split(/\r?\n/)) {
  const line=original.trim();
  const found=line.match(dayPattern);
  if(found)day=String(weekdays.findIndex(item=>item.toLowerCase().startsWith(found[0].toLowerCase().slice(0,3))));
  const match=line.match(hours);
  if(!match||!day)continue;
  const [,h,m,period,rightH,rightM,rightPeriod]=match;
  if(!m&&!period&&!rightM&&!rightPeriod)continue;
  const start=toMinutes(h,m,period||rightPeriod);
  const end=toMinutes(rightH,rightM,rightPeriod||period);
  const title=line.replace(match[0],' ').replace(dayPattern,' ').replace(/^[\s,;|:–—-]+|[\s,;|:–—-]+$/g,'').trim();
  if(!title||!Number.isFinite(start)||end<=start||end-start>480)continue;
  result.push({title:title.slice(0,120),weekday:day,time:time(start),duration:end-start});
 }
 return result.slice(0,60);
}
