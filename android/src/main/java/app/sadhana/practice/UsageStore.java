package app.sadhana.practice;

import android.app.AppOpsManager;
import android.app.usage.*;
import android.content.*;
import android.content.pm.*;
import android.graphics.*;
import android.graphics.drawable.Drawable;
import android.os.Build;
import android.os.PowerManager;
import android.util.Base64;
import java.io.*;
import java.time.*;
import java.util.*;
import org.json.*;

final class UsageStore {
 final Context context;
 final String owner;
 final Session vault;
 final UsageStatsManager manager;
 UsageStore(Context c,String id){
  context=c;owner=id;
  vault=new Session(c,"sadhana.usage."+id);
  manager=c.getSystemService(UsageStatsManager.class);
 }
 boolean supported(){return Build.VERSION.SDK_INT>=28&&manager!=null;}
 boolean allowed(){
  AppOpsManager ops=context.getSystemService(AppOpsManager.class);
  return supported()&&ops!=null&&ops.checkOpNoThrow(AppOpsManager.OPSTR_GET_USAGE_STATS,
   android.os.Process.myUid(),context.getPackageName())==AppOpsManager.MODE_ALLOWED;
 }
 static void stop(JSONObject data)throws Exception{
  data.remove("since");data.remove("pending");data.remove("send");data.remove("details");
 }
 JSONObject run(String command,JSONObject args)throws Exception{
  if(command.equals("erase")){vault.destroy();return new JSONObject();}
  JSONObject data=vault.read();
  boolean access=allowed();
  long now=System.currentTimeMillis();
  if(!access&&data.has("since"))stop(data);
  switch(command){
   case "stop":stop(data);break;
   case "cancel":data.remove("send");data.remove("details");break;
   case "grant":
    if(!supported())throw new IOException();
    data.put("pending",now);break;
   case "return":
    if(data.has("pending")){
     if(access&&now-data.getLong("pending")<600000&&!data.has("since")){
      data.put("since",now).put("zone",ZoneId.systemDefault().getId());
      JSONObject history=data.optJSONObject("rows");
      data.put("prefix",history==null?null:history.optJSONObject(LocalDate.now().toString()));
     }
     data.remove("pending");
    }
    break;
   case "send":
    if(!access||!data.has("since"))throw new IOException();
    if(data.optBoolean("details")!=args.optBoolean("details")){
     JSONObject rows=data.optJSONObject("rows");
     if(rows!=null)for(Iterator<String> i=rows.keys();i.hasNext();)rows.getJSONObject(i.next()).put("revision",now);
    }
    data.put("send",args.getBoolean("on")).put("details",args.optBoolean("details")&&args.getBoolean("on"));
    break;
   case "device":
    if(!data.optBoolean("send"))throw new IOException();
    data.put("device",UUID.fromString(args.getString("device")).toString());break;
   case "unlink":data.remove("device");data.remove("send");data.remove("details");data.remove("sent");break;
   case "ack":
    if(data.optBoolean("send")&&data.optString("device").equals(args.getString("device"))){
     JSONObject sent=data.optJSONObject("sent");
     if(sent==null)sent=new JSONObject();
     data.put("sent",sent.put(args.getString("date"),args.getString("token")));
    }
    break;
   case "days":{
    JSONArray result=new JSONArray();
    Map<String,String> labels=new HashMap<>();
    JSONObject rows=data.optJSONObject("rows");
    if(rows!=null)for(Iterator<String> i=rows.keys();i.hasNext();){
     String key=i.next();
     if(key.compareTo(args.getString("from"))>=0&&key.compareTo(args.getString("to"))<=0){
      JSONObject row=rows.getJSONObject(key);
      JSONArray apps=row.getJSONArray("apps");
      for(int j=0;j<apps.length();j++){
       JSONObject app=apps.getJSONObject(j);
       String pkg=app.getString("id");
       if(pkg.equals(app.optString("name",pkg)))app.put("name",labels.computeIfAbsent(pkg,this::labelFor));
      }
      result.put(row);
     }
    }
    return new JSONObject().put("rows",result);
   }
   case "refresh":
    if(access&&data.has("since"))collect(data,now,args.optJSONArray("beds"));
    break;
   case "icons":return icons(data,args);
   case "status":break;
   default:throw new IOException();
  }
  if(!command.equals("status")||!access) vault.save(data);
  JSONObject summary=new JSONObject().put("supported",supported()).put("access",access)
    .put("tracking",data.has("since")).put("send",data.optBoolean("send")).put("details",data.optBoolean("details"))
    .put("device",data.optString("device")).put("count",data.optJSONObject("rows")==null?0:data.getJSONObject("rows").length())
    .put("today",LocalDate.now().toString());
  if(command.equals("refresh"))summary.put("sent",data.optJSONObject("sent"));
  return summary;
 }
 String labelFor(String pkg){
  PackageManager pm=context.getPackageManager();
  try{
   String name=pm.getApplicationLabel(pm.getApplicationInfo(pkg,0)).toString().trim();
   if(!name.isEmpty()&&!name.equals(pkg))return name.substring(0,Math.min(80,name.length()));
  }catch(PackageManager.NameNotFoundException|SecurityException ignored){}
  switch(pkg){
   case "com.google.android.youtube":return "YouTube";
   case "com.instagram.android":return "Instagram";
   case "com.facebook.katana":return "Facebook";
   case "com.facebook.orca":return "Messenger";
   case "com.whatsapp":return "WhatsApp";
   case "com.android.chrome":return "Chrome";
   default:return pkg;
  }
 }
 JSONObject icons(JSONObject data,JSONObject args)throws Exception{
  JSONObject result=new JSONObject();
  JSONArray ids=args.getJSONArray("ids");
  JSONObject rows=data.optJSONObject("rows");
  if(rows==null)return result;
  Set<String> known=new HashSet<>();
  for(Iterator<String> it=rows.keys();it.hasNext();){
   JSONArray apps=rows.getJSONObject(it.next()).getJSONArray("apps");
   for(int j=0;j<apps.length();j++)known.add(apps.getJSONObject(j).getString("id"));
  }
  for(int i=0;i<Math.min(20,ids.length());i++){
   String pkg=ids.getString(i);
   if(!known.contains(pkg))continue;
   try{
    Drawable d=context.getPackageManager().getApplicationIcon(pkg);
    Bitmap bmp=Bitmap.createBitmap(64,64,Bitmap.Config.ARGB_8888);
    d.setBounds(0,0,64,64);d.draw(new Canvas(bmp));
    ByteArrayOutputStream out=new ByteArrayOutputStream();
    bmp.compress(Bitmap.CompressFormat.PNG,100,out);
    result.put(pkg,"data:image/png;base64,"+Base64.encodeToString(out.toByteArray(),Base64.NO_WRAP));
   }catch(Exception ignored){}
  }
  return result;
 }
 void collect(JSONObject data,long now,JSONArray beds)throws Exception{
  ZoneId zone=ZoneId.systemDefault();
  long since=data.getLong("since");
  if(!zone.getId().equals(data.optString("zone"))||since>now){
   data.put("zone",zone.getId()).put("since",now);
   return;
  }
  JSONObject rows=data.optJSONObject("rows");
  if(rows==null)rows=new JSONObject();
  LocalDate today=LocalDate.now(zone);
  for(Iterator<String> i=rows.keys();i.hasNext();)if(LocalDate.parse(i.next()).isBefore(today.minusDays(729)))i.remove();
  JSONObject prefixRow=data.optJSONObject("prefix");
  if(prefixRow!=null&&LocalDate.parse(prefixRow.getString("date")).isBefore(today.minusDays(2)))data.remove("prefix");
  long begin=Math.max(since,today.minusDays(3).atStartOfDay(zone).toInstant().toEpochMilli());
  UsageEvents events=manager.queryEvents(begin,now);
  if(events==null)return;
  List<UsageDay> days=new ArrayList<>();
  for(int i=2;i>=0;i--){
   UsageDay day=new UsageDay(today.minusDays(i),zone,since,now);
   if(day.end<=since)continue;
   if(begin==since){day.known=true;day.interactive=true;}
   if(beds!=null)for(int b=0;b<beds.length();b++){
    long at=beds.optLong(b);
    if(at<=day.end&&at-3600000>=Math.max(day.start,since))day.bedAt=at;
   }
   days.add(day);
  }
  UsageEvents.Event event=new UsageEvents.Event();
  long first=Long.MAX_VALUE;
  while(events.hasNextEvent()){
   events.getNextEvent(event);
   long when=event.getTimeStamp();
   if(when<begin||when>=now)continue;
   first=Math.min(first,when);
   for(UsageDay day:days)day.event(when,event.getEventType(),event.getPackageName(),event.getClassName());
  }
  for(UsageDay day:days){
   if(first>=day.end)continue;
   day.advance(day.end);
   if(day.screen==0&&!day.known)continue;
   String date=Instant.ofEpochMilli(day.start).atZone(zone).toLocalDate().toString();
   JSONObject old=rows.optJSONObject(date);
   JSONObject prefix=data.optJSONObject("prefix");
   if(prefix!=null&&(!date.equals(prefix.getString("date"))||!zone.getId().equals(prefix.getString("zone"))))prefix=null;
   if(old!=null&&(!old.getString("zone").equals(zone.getId())||old.optLong("epoch")!=since&&prefix==null))continue;
   if(old!=null&&old.getJSONObject("metrics").optBoolean("complete")&&(day.partial||day.bedAt==0||old.getJSONObject("metrics").has("bedtime")))continue;
   if(first>Math.max(day.start,since)+60000)day.partial=true;
   if(day.end==now&&day.interactive!=context.getSystemService(PowerManager.class).isInteractive())day.partial=true;
   JSONArray hourly=new JSONArray(),apps=new JSONArray();
   long morning=0,late=0;
   for(int i=0;i<24;i++){
    int firstHour=Instant.ofEpochMilli(Math.max(since,day.start)).atZone(zone).getHour();
    int lastHour=Instant.ofEpochMilli(day.end-1).atZone(zone).getHour();
    hourly.put(i<firstHour||i>lastHour?JSONObject.NULL:UsageDay.minutes(day.hours[i]));
    if(i>=5&&i<9)morning+=day.hours[i];
    if(i>=22||i<5)late+=day.hours[i];
   }
   JSONObject m=new JSONObject().put("screen",UsageDay.minutes(day.screen)).put("complete",!day.partial)
     .put("openings",day.opens).put("morning",UsageDay.minutes(morning)).put("late",UsageDay.minutes(late));
   if(day.bedAt>0&&(!day.partial||first<=day.bedAt-3600000))m.put("bedtime",UsageDay.minutes(day.bedtime));
   if(day.unlocks>0)m.put("unlocks",day.unlocks);
   for(Map.Entry<String,Long> app:day.apps.entrySet()){
    String id=app.getKey();
    if(!id.matches("[a-zA-Z][a-zA-Z0-9_]*(\\.[a-zA-Z0-9_]+)+")||id.length()>160)continue;
    String label=labelFor(id);
    apps.put(new JSONObject().put("id",id).put("name",label).put("minutes",UsageDay.minutes(app.getValue())));
   }
   // Add the frozen summary only once to each new recomputation after re-consent.
   if(prefix!=null){
    JSONObject prior=prefix.getJSONObject("metrics");
    for(String k:new String[]{"screen","openings","morning","late","unlocks"}){
     if(prior.has(k))m.put(k,m.optInt(k)+prior.getInt(k));
    }
    JSONArray buckets=prefix.getJSONArray("hours"), priorApps=prefix.getJSONArray("apps");
    for(int i=0;i<24;i++)if(!buckets.isNull(i))hourly.put(i,buckets.getInt(i)+hourly.optInt(i));
    Map<String,JSONObject> byId=new HashMap<>();
    for(int i=0;i<apps.length();i++)byId.put(apps.getJSONObject(i).getString("id"),apps.getJSONObject(i));
    for(int i=0;i<priorApps.length();i++){
     JSONObject before=priorApps.getJSONObject(i),after=byId.get(before.getString("id"));
     if(after==null)apps.put(before);else after.put("minutes",after.getInt("minutes")+before.getInt("minutes"));
    }
   }
   if(old!=null&&old.getJSONObject("metrics").has("bedtime")&&!m.has("bedtime"))m.put("bedtime",old.getJSONObject("metrics").getInt("bedtime"));
   if(old!=null&&old.getJSONObject("metrics").getInt("screen")>m.getInt("screen"))continue;
   JSONObject row=new JSONObject().put("date",date).put("zone",zone.getId()).put("metrics",m).put("apps",apps).put("hours",hourly).put("epoch",since);
   if(old!=null&&old.getJSONObject("metrics").toString().equals(m.toString())&&old.getJSONArray("apps").toString().equals(apps.toString()))continue;
   rows.put(date,row.put("revision",now));
  }
  if(!allowed()){stop(data);return;}
  data.put("rows",rows);
 }
}
