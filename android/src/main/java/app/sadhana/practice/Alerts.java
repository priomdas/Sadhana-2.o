package app.sadhana.practice;

import android.app.*;
import android.content.*;
import android.os.Build;
import android.provider.Settings;
import android.net.Uri;
import android.net.ConnectivityManager;
import android.net.NetworkCapabilities;
import androidx.work.*;
import com.google.firebase.FirebaseApp;
import com.google.firebase.messaging.FirebaseMessaging;
import java.time.*;
import java.util.*;
import java.util.concurrent.TimeUnit;
import org.json.*;

final class Alerts {
 static final String[] groups={"morning","japa","reading","sleep","missing","yesterday","calendar","verse","academic","digital","reports","personal","mentor","admin","updates"};
 static java.lang.ref.WeakReference<MainActivity> foreground=new java.lang.ref.WeakReference<>(null);
 static void refresh(){
  MainActivity h=foreground.get();
  if(h!=null&&!h.isDestroyed())h.changed();
 }
 static final String job="sadhana-reminder";
 final Context c;
 final Session vault;
 final NotificationManager nm;
 final JSONObject data;
 Alerts(Context context)throws Exception{
  c=context.getApplicationContext();
  vault=new Session(c,"sadhana.alerts");
  data=vault.read();
  nm=c.getSystemService(NotificationManager.class);
 }
 static List<String> keysOf(JSONObject object){
  List<String> ids=new ArrayList<>();
  for(Iterator<String> it=object.keys();it.hasNext();)ids.add(it.next());
  return ids;
 }
 JSONObject obj(String name)throws Exception{
  if(data.optJSONObject(name)==null)data.put(name,new JSONObject());
  return data.getJSONObject(name);
 }
 String label(String k){return data.optJSONObject("labels")==null?"Sadhana":data.optJSONObject("labels").optString(k,"Sadhana");}
 boolean active(String group){
  if(!data.optBoolean("on")||!nm.areNotificationsEnabled())return false;
  JSONArray enabled=data.optJSONArray("enabled");
  for(int i=0;enabled!=null&&i<enabled.length();i++)if(group.equals(enabled.optString(i))){
   NotificationChannel ch=nm.getNotificationChannel(group);
   return ch!=null&&ch.getImportance()!=NotificationManager.IMPORTANCE_NONE;
  }
  return false;
 }
 void channels(){
  for(String g:groups){
   NotificationChannel ch=new NotificationChannel(g,label(g),NotificationManager.IMPORTANCE_DEFAULT);
   ch.setLockscreenVisibility(Notification.VISIBILITY_PRIVATE);
   nm.createNotificationChannel(ch);
  }
 }
 static synchronized void unbind(Context context,String owner){
  try{
   Alerts a=new Alerts(context);
   if(owner!=null&&owner.equals(a.data.optString("owner")))return;
   a.nm.cancelAll();
   WorkManager.getInstance(a.c).cancelUniqueWork(job);
   WorkManager.getInstance(a.c).cancelUniqueWork(job+"-watch");
   if(a.data.has("registered")&&!FirebaseApp.getApps(a.c).isEmpty())FirebaseMessaging.getInstance().deleteToken();
   a.vault.destroy();
  }catch(Exception ignored){}
 }
 static void revoke(MainActivity h){
  try{
   Alerts a=new Alerts(h);
   if(a.data.has("registered")&&a.data.optString("owner").equals(h.authenticated))
    h.session.send("/api/push","POST",new JSONObject().put("action","remove").put("device",a.data.getString("deviceId")).toString(),h.authenticated);
  }catch(Exception ignored){}
 }
 static synchronized JSONObject run(MainActivity h,String owner,String command,JSONObject args)throws Exception{
  Alerts a=new Alerts(h);
  JSONObject d=a.data;
  if(!owner.equals(h.authenticated))throw new SecurityException();
  if(!owner.equals(d.optString("owner"))){
   unbind(h,owner);
   a=new Alerts(h);d=a.data;
   d.put("owner",owner).put("deviceId",UUID.randomUUID().toString());
  }
  if("permission".equals(command)&&Build.VERSION.SDK_INT>=33&&!d.optBoolean("asked")){
   d.put("asked",true);
   h.runOnUiThread(()->h.requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"},440));
  }
  if("settings".equals(command)){
   String group=args.optString("group");
   Intent intent=new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE,h.getPackageName());
   if(Arrays.asList(groups).contains(group))intent.setAction(Settings.ACTION_CHANNEL_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_CHANNEL_ID,group);
   h.runOnUiThread(()->{try{h.startActivity(intent);}catch(Exception ignored){}});
  }
  if("plan".equals(command)){
   if(args.optBoolean("on")&&!d.optBoolean("on"))d.put("started",System.currentTimeMillis());
   if(args.toString().length()>800000)throw new JSONException("size");
   for(String k:new String[]{"events","labels","on","enabled","from","to","zone","lang","private","snooze","cap","calendarQuiet","fresh","device"})d.put(k,args.opt(k));
   a.channels();
   for(String id:keysOf(a.obj("history")))if(!a.active(a.obj("history").getJSONObject(id).getString("cat")))a.nm.cancel(id,1);
   if(!d.optBoolean("on")||!a.nm.areNotificationsEnabled()){
    a.nm.cancelAll();d.remove("delays");d.remove("events");
    WorkManager.getInstance(a.c).cancelUniqueWork(job);
    WorkManager.getInstance(a.c).cancelUniqueWork(job+"-watch");
   }else{
    a.schedule();
    WorkManager.getInstance(a.c).enqueueUniquePeriodicWork(job+"-watch",ExistingPeriodicWorkPolicy.KEEP,new PeriodicWorkRequest.Builder(AlertWorker.class,6,TimeUnit.HOURS).build());
   }
  }
  if("test".equals(command)&&d.optBoolean("on")&&a.nm.areNotificationsEnabled())a.show(new JSONObject().put("key","test").put("cat","personal").put("route","notifications"),a.label("test"),true);
  if("read".equals(command)||"archive".equals(command)){
   JSONObject history=a.obj("history");
   for(String key:new ArrayList<>(keysOf(history)))if(args.optString("key").equals(key)||args.optString("key").equals("*")){
    a.nm.cancel(key,1);
    if(command.equals("archive"))history.remove(key);
    else history.getJSONObject(key).put("read",args.optBoolean("read",true));
   }
  }
  JSONObject reply=new JSONObject();
  a.trim();
  if("state".equals(command)&&h.notificationTap!=null){
   JSONObject event=a.obj("history").optJSONObject(h.notificationTap);
   h.notificationTap=null;
   if(event!=null){event.put("read",true);reply.put("tap",event);}
  }
  JSONArray disabled=new JSONArray();
  for(String g:groups)if(a.nm.getNotificationChannel(g)!=null&&a.nm.getNotificationChannel(g).getImportance()==0)disabled.put(g);
  boolean firebase=!FirebaseApp.getApps(a.c).isEmpty();
  if("plan".equals(command)||"state".equals(command)){
   if(!a.active("mentor")&&!a.active("admin")){
    if(d.has("registered")){revoke(h);d.remove("registered");if(firebase)FirebaseMessaging.getInstance().deleteToken();}
   }else if(firebase)a.register(h,false);
  }
  a.vault.save(d);
  return reply.put("history",a.obj("history")).put("allowed",a.nm.areNotificationsEnabled()).put("asked",d.optBoolean("asked")||Build.VERSION.SDK_INT<33)
   .put("firebase",firebase).put("registered",d.has("registered")).put("disabled",disabled);
 }
 ZoneId zone(String id){try{return ZoneId.of(id);}catch(Exception e){return ZoneId.systemDefault();}}
 long instant(JSONObject event,String field)throws Exception{
  return LocalDateTime.parse(event.getString("date")+"T"+event.getString(field)).atZone(zone(event.optString("zone",data.optString("zone")))).toInstant().toEpochMilli();
 }
 long due(JSONObject e)throws Exception{
  long at=e.optLong("absolute");
  if(at==0)at=instant(e,"time");
  return obj("delays").optLong(e.getString("key"),at);
 }
 long expiry(JSONObject e,long at)throws Exception{
  if(!e.optString("end").isEmpty())return instant(e,"end");
  return e.optLong("expires",at+5400000L);
 }
 void schedule()throws Exception{
  long now=System.currentTimeMillis(),next=Long.MAX_VALUE;
  JSONArray list=data.optJSONArray("events");
  Set<String> keys=new HashSet<>();
  JSONObject sent=obj("sent"),delays=obj("delays");
  for(int i=0;list!=null&&i<list.length();i++){
   JSONObject e=list.getJSONObject(i);
   String key=e.getString("key");
   keys.add(key);
   if(e.optLong("absolute")>sent.optLong(key)&&sent.has(key)&&e.has("reminder"))delays.put(key,e.getLong("absolute"));
   if(sent.has(key)&&!delays.has(key))continue;
   try{
    long at=due(e);
    if(at>=data.optLong("started")-60000&&now<expiry(e,at))next=Math.min(next,at);
   }catch(DateTimeException ignored){}
  }
  for(String key:new ArrayList<>(keysOf(delays)))if(!keys.contains(key))delays.remove(key);
  for(String key:new ArrayList<>(keysOf(sent))){
   if(sent.optLong(key)<now-35L*86400000)sent.remove(key);
   if(!keys.contains(key)&&!key.startsWith("remote:")&&!key.startsWith("release:"))nm.cancel(key,1);
  }
  if(next==Long.MAX_VALUE)WorkManager.getInstance(c).cancelUniqueWork(job);
  else WorkManager.getInstance(c).enqueueUniqueWork(job,ExistingWorkPolicy.REPLACE,new OneTimeWorkRequest.Builder(AlertWorker.class)
   .setInitialDelay(Math.max(1000,next-now),TimeUnit.MILLISECONDS).build());
 }
 boolean fresh(long now){
  ConnectivityManager m=c.getSystemService(ConnectivityManager.class);
  NetworkCapabilities n=m.getNetworkCapabilities(m.getActiveNetwork());
  long age=now-data.optLong("fresh");
  return age>=0&&age<300000&&n!=null&&n.hasCapability(NetworkCapabilities.NET_CAPABILITY_VALIDATED);
 }
 String usage(boolean bedtime)throws Exception{
  UsageStore u=new UsageStore(c,data.getString("owner"));
  if(!u.allowed())return null;
  JSONObject local=u.vault.read(),goals=obj("device");
  if(!local.has("since")||!goals.optBoolean("enabled"))return null;
  u.collect(local,System.currentTimeMillis(),null);
  if(!u.allowed()||!local.has("since"))return null;
  JSONObject rows=local.optJSONObject("rows");
  JSONObject row=rows==null?null:rows.optJSONObject(LocalDate.now().toString());
  if(row==null||!row.optString("zone").equals(ZoneId.systemDefault().getId()))return null;
  if(bedtime){
   JSONArray hours=row.optJSONArray("hours");
   return hours!=null&&hours.optInt(LocalTime.now().getHour())>0?label("phone"):null;
  }
  double limit=goals.optDouble("limit",0),ratio=limit>0?row.getJSONObject("metrics").getInt("screen")/limit:0;
  JSONObject limits=goals.optJSONObject("limits");
  JSONArray apps=row.optJSONArray("apps");
  for(int i=0;limits!=null&&apps!=null&&i<apps.length();i++){
   JSONObject app=apps.getJSONObject(i);
   double cap=limits.optDouble(app.getString("id"),0);
   if(cap>0)ratio=Math.max(ratio,app.optInt("minutes")/cap);
  }
  return ratio>=1?label("reached"):ratio>=.85?label("near"):null;
 }
 static synchronized void tick(Context c)throws Exception{
  Alerts a=new Alerts(c);
  if(!a.data.optBoolean("on"))return;
  a.trim();
  JSONArray list=a.data.optJSONArray("events");
  long now=System.currentTimeMillis();
  int count=0;
  for(int i=0;list!=null&&i<list.length();i++){
   JSONObject e=list.getJSONObject(i);
   String key=e.getString("key");
   if(a.obj("sent").has(key)&&!a.obj("delays").has(key))continue;
   try{
    long at=a.due(e);
    if(at>now)continue;
    a.obj("delays").remove(key);
    a.obj("sent").put(key,now);
    if(at<a.data.optLong("started")-60000||now>=a.expiry(e,at)||!a.active(e.getString("cat")))continue;
    if(count>=2)continue;
    String text=e.has("neutral")&&!a.fresh(now)?e.getString("neutral"):e.getString("text");
    if(e.optBoolean("usage"))text=a.usage(e.optBoolean("phone"));
    if(text!=null&&a.show(e,text,false))count++;
   }catch(Exception ignored){}
  }
  a.vault.save(a.data);a.schedule();if(count>0)refresh();
 }
 boolean show(JSONObject e,String text,boolean test)throws Exception{
  String group=e.getString("cat"),key=e.getString("key"),route=e.optString("route");
  ZonedDateTime now=ZonedDateTime.now(zone(data.optString("zone")));
  String date=now.toLocalDate().toString(),time=now.toLocalTime().toString().substring(0,5);
  String from=data.optString("from","22:00"),to=data.optString("to","07:00");
  boolean after=time.compareTo(from)>=0,before=time.compareTo(to)<0;
  boolean quiet=from.compareTo(to)>0?after||before:after&&before;
  int used=date.equals(data.optString("day"))?data.optInt("used"):0;
  if(!test){
   if(!active(group)||used>=Math.min(10,data.optInt("cap",3))||quiet&&!(group.equals("calendar")&&data.optBoolean("calendarQuiet")))return false;
   if(group.equals("admin")&&date.equals(data.optString("adminDay")))return false;
  }
  JSONObject history=obj("history");
  String handle=UUID.randomUUID().toString();
  JSONObject item=new JSONObject().put("handle",handle).put("key",key).put("cat",group).put("route",route)
   .put("target",e.optString("target")).put("text",text).put("at",System.currentTimeMillis()).put("reminder",e.opt("reminder")).put("read",false);
  Intent intent=new Intent(c,MainActivity.class).setAction("app.sadhana.practice.OPEN."+handle);
  PendingIntent open=PendingIntent.getActivity(c,0,intent,PendingIntent.FLAG_IMMUTABLE);
  int icon=R.drawable.notification_lotus;
  Notification.Builder b=new Notification.Builder(c,group).setSmallIcon(icon).setColor(0xff205043)
   .setContentTitle("Sadhana · "+label(group)).setContentText(text).setStyle(new Notification.BigTextStyle().bigText(text))
   .setContentIntent(open).setAutoCancel(true).setTimeoutAfter(5400000L).setOnlyAlertOnce(true);
  if(data.optBoolean("private",true)||Arrays.asList("digital","mentor","academic","admin").contains(group))
   b.setVisibility(Notification.VISIBILITY_PRIVATE).setPublicVersion(new Notification.Builder(c,group).setSmallIcon(icon).setContentTitle("Sadhana").setContentText(label("generic")).build());
  else b.setVisibility(Notification.VISIBILITY_PUBLIC);
  String action=obj("labels").optString(route+"Open",label("open"));
  b.addAction(new Notification.Action.Builder(null,action,open).build());
  if(!test&&!key.startsWith("remote:")&&!key.startsWith("release:")){
   String snooze=label("later")+" · "+data.optInt("snooze",30)+" "+label("mins");
   b.addAction(new Notification.Action.Builder(null,snooze,broadcast("later",handle)).build());
  }
  b.setDeleteIntent(broadcast("dismiss",handle));
  nm.notify(key,1,b.build());
  if(!test){
   data.put("day",date).put("used",used+1);
   if(group.equals("admin"))data.put("adminDay",date);
   history.put(key,item);
   trim();
  }
  return true;
 }
 void trim()throws Exception{
  JSONObject h=obj("history");
  List<String> ids=new ArrayList<>(keysOf(h));
  ids.sort(Comparator.comparingLong(k->h.optJSONObject(k).optLong("at")));
  for(int i=0;i<ids.size();i++)if(i<ids.size()-50||h.getJSONObject(ids.get(i)).optLong("at")<System.currentTimeMillis()-2592000000L)h.remove(ids.get(i));
 }
 PendingIntent broadcast(String action,String handle){
  return PendingIntent.getBroadcast(c,0,new Intent(c,AlertAction.class).setAction(action+"."+handle),PendingIntent.FLAG_IMMUTABLE);
 }
 static synchronized String interact(Context c,String action)throws Exception{
  if(action==null)return null;
  Alerts a=new Alerts(c);
  JSONObject h=a.obj("history");
  for(String key:keysOf(h)){
   JSONObject item=h.getJSONObject(key);
   String id=item.getString("handle");
   if(action.equals("app.sadhana.practice.OPEN."+id))return key;
   if(action.equals("later."+id)||action.equals("dismiss."+id)){
    item.put("read",true);
    a.nm.cancel(key,1);
    if(action.startsWith("later.")){
     a.obj("delays").put(key,System.currentTimeMillis()+60000L*a.data.optInt("snooze",30));
     a.schedule();
    }
    a.vault.save(a.data);refresh();break;
   }
  }
  return null;
 }
 static synchronized void incoming(Context c,String device,String group,String key,String version)throws Exception{
  Alerts a=new Alerts(c);
  if(!a.active(group)||a.obj("sent").has(key))return;
  if(device!=null&&!device.equals(a.data.optString("deviceId")))return;
  if(!a.data.optString("owner").equals(c.getSharedPreferences("usage_owner",0).getString("owner",null)))return;
  String text=version==null?a.label("generic"):"Sadhana v"+version;
  JSONObject event=new JSONObject().put("cat",group).put("key",key).put("route",version==null?"notifications":"updates");
  a.obj("sent").put(key,System.currentTimeMillis());
  a.show(event,text,false);
  a.vault.save(a.data);refresh();
 }
 void register(MainActivity h,boolean force)throws Exception{
  String flags=active("mentor")+":"+active("admin");
  if(!force&&System.currentTimeMillis()-data.optLong("lastTokenTry")<60000&&flags.equals(data.optString("triedFlags")))return;
  if(!force&&flags.equals(data.optString("registered"))&&System.currentTimeMillis()-data.optLong("registeredAt")<86400000L)return;
  data.put("lastTokenTry",System.currentTimeMillis()).put("triedFlags",flags);
  String key=data.getString("deviceId");
  FirebaseMessaging.getInstance().getToken().addOnSuccessListener(token->MainActivity.queue.execute(()->{
   try{upload(c,h.session,key,token);}catch(Exception ignored){}
  }));
 }
 static void upload(Context c,Session session,String device,String token)throws Exception{
  String owner,flags;
  JSONObject body;
  synchronized(Alerts.class){
   Alerts a=new Alerts(c);
   if(device!=null&&!device.equals(a.data.optString("deviceId"))||!a.active("mentor")&&!a.active("admin"))return;
   device=a.data.getString("deviceId");owner=a.data.getString("owner");
   flags=a.active("mentor")+":"+a.active("admin");
   body=new JSONObject().put("device",device).put("token",token).put("action","register").put("mentor",a.active("mentor")).put("admin",a.active("admin"));
  }
  Session.Result response=session.send("/api/push","POST",body.toString(),owner);
  synchronized(Alerts.class){
   Alerts a=new Alerts(c);
   if(!device.equals(a.data.optString("deviceId")))return;
   if(response.status==200)a.data.put("registered",flags).put("registeredAt",System.currentTimeMillis());
   else a.data.remove("registered");
   a.vault.save(a.data);
  }
 }
}
