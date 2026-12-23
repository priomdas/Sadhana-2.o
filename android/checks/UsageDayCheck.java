package app.sadhana.practice;
import java.time.*;

public class UsageDayCheck {
 public static void main(String[] args){
  ZoneId zone=ZoneId.of("Asia/Dhaka");
  LocalDate date=LocalDate.of(2026,12,23);
  long t=date.atStartOfDay(zone).toInstant().toEpochMilli(), minute=60000;
  UsageDay d=new UsageDay(date,zone,t-minute,t+90000000);
  d.bedAt=t+3600000;
  d.event(t-minute,15,null,null);
  d.event(t-minute,1,"app.one","main");
  d.event(t,1,"app.one","main");
  d.event(t+minute,1,"app.two","main");
  d.event(t+2*minute,2,"app.one","main");
  d.event(t+3*minute,16,null,null);
  d.advance(d.end);
  assert d.screen==3*minute&&d.apps.get("app.one")==2*minute&&d.apps.get("app.two")==2*minute;
  assert d.bedtime==3*minute&&d.hours[0]==3*minute&&!d.partial;
  UsageDay partial=new UsageDay(date,zone,t+minute,t+120000);
  partial.event(t+minute,15,null,null);
  partial.event(t+minute,18,null,null);
  partial.advance(partial.end);
  assert partial.partial&&partial.screen==minute&&partial.unlocks==1;
  UsageDay missing=new UsageDay(date,zone,t,t+90000000);
  missing.advance(t+minute);
  missing.event(t+minute,27,null,null);
  assert missing.partial&&!missing.known;
  UsageDay dst=new UsageDay(LocalDate.of(2026,11,1),ZoneId.of("America/New_York"),0,t);
  dst.event(dst.start,15,null,null);dst.advance(dst.end);
  assert dst.screen==25*3600000L&&dst.hours[1]==7200000;
  System.out.println("UsageDay checks passed");
 }
}
