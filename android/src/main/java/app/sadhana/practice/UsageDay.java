package app.sadhana.practice;

import java.time.*;
import java.util.*;

// Milliseconds are accumulated before rounding. Never sum foreground apps to derive screen time.
final class UsageDay {
 final ZoneId zone;
 final long start,end;
 final Map<String,Long> apps=new HashMap<>();
 final Map<String,Set<String>> active=new HashMap<>();
 final long[] hours=new long[24];
 long cursor,screen,bedAt,bedtime;
 boolean interactive,known,partial;
 int opens,unlocks;
 UsageDay(LocalDate day,ZoneId zone,long since,long now){
  this.zone=zone;
  start=day.atStartOfDay(zone).toInstant().toEpochMilli();
  end=Math.min(now,day.plusDays(1).atStartOfDay(zone).toInstant().toEpochMilli());
  cursor=Math.max(start,since);
  partial=since>start||end==now;
 }
 void advance(long at){
  long stop=Math.min(end,at);
  if(cursor>=stop)return;
  if(!known)partial=true;
  if(interactive){
   long duration=stop-cursor;
   screen+=duration;
   if(bedAt>0)bedtime+=Math.max(0,Math.min(stop,bedAt)-Math.max(cursor,bedAt-3600000L));
   for(String pkg:active.keySet())apps.merge(pkg,duration,Long::sum);
   while(cursor<stop){
    ZonedDateTime here=Instant.ofEpochMilli(cursor).atZone(zone);
    long next=Math.min(stop,here.withMinute(0).withSecond(0).withNano(0).plusHours(1).toInstant().toEpochMilli());
    if(next<=cursor)next=stop;
    hours[here.getHour()]+=next-cursor;
    cursor=next;
   }
  }
  cursor=stop;
 }
 void event(long at,int kind,String pkg,String activity){
  if(at>=end)return;
  advance(at);
  switch(kind){
   case 15: known=true;interactive=true;break; // SCREEN_INTERACTIVE
   case 16: known=true;interactive=false;active.clear();break;
   case 18: if(at>=start)unlocks++;break; // KEYGUARD_HIDDEN
   case 26: case 27:
    if(at>=start)partial=true;
    active.clear();interactive=false;known=false;break;
   case 1:
    if(pkg==null)return;
    if(!active.containsKey(pkg)&&at>=start)opens++;
    active.computeIfAbsent(pkg,k->new HashSet<>()).add(activity);
    break;
   case 2: case 23:
    Set<String> set=active.get(pkg);
    if(set!=null){set.remove(activity);if(set.isEmpty())active.remove(pkg);}
    break;
  }
 }
 static int minutes(long ms){return (int)Math.round(ms/60000.0);}
}
