import { calendarCities, importVaishnavaCalendar, publishedCalendarYears } from '../../../vaishnava-calendar.mjs';

export async function GET(request) {
 const id=new URL(request.url).searchParams.get('city');
 const location=calendarCities.find(item=>item.id===id);
 if(!location)return Response.json({error:'Choose a supported calendar city.'},{status:400});

 const schedules=await Promise.allSettled(publishedCalendarYears.map(async year=>{
  const name=encodeURIComponent(location.fileCity+'-a'+year+'-ICS.ics');
  const response=await fetch('https://www.vaisnavacalendar.info/wp2020/wp-content/uploads/ICS/'+year+'/'+name,{
   next:{revalidate:86400},signal:AbortSignal.timeout(8000),redirect:'error',
  });
  if(!response.ok)throw new Error('Calendar file unavailable.');
  const text=await response.text();
  if(text.length>2_000_000)throw new Error('Calendar file too large.');
  const events=importVaishnavaCalendar(text,location.zone).filter(event=>event.date.startsWith(year+'-'));
  if(!events.length)throw new Error('Calendar file has no dates for the selected year.');
  return {year,events};
 }));
 const years=schedules.flatMap(item=>item.status==='fulfilled'?[item.value]:[]);
 if(!years.length)return Response.json({error:'The calendar source is unavailable. Try again shortly.'},{status:502});
 return Response.json({city:location.city,zone:location.zone,years,partial:years.length!==publishedCalendarYears.length});
}
