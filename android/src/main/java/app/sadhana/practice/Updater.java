package app.sadhana.practice;

import android.content.*;
import android.content.pm.*;
import android.os.Build;
import android.net.Uri;
import android.provider.Settings;
import java.io.*;
import java.util.*;
import java.util.concurrent.*;
import java.security.MessageDigest;

import java.time.Instant;
import org.json.*;
import okhttp3.*;

final class Updater {
 private static final ExecutorService worker=Executors.newSingleThreadExecutor();
 private static final String channel=BuildConfig.DEBUG?"internal":"stable";
 private static final long interval=6*3600000L;
 private final Backend backend=new Backend();
 private final MainActivity host;
 private final SharedPreferences prefs;
 private final PackageManager pm;
 private final PackageInfo installed;
 private final File part,apk;
 private final OkHttpClient http=new OkHttpClient.Builder().followRedirects(false).followSslRedirects(false)
    .connectTimeout(15,TimeUnit.SECONDS).readTimeout(30,TimeUnit.SECONDS).callTimeout(20,TimeUnit.MINUTES).build();
 private volatile boolean busy,cancelled,closed;
 private volatile Call call;
 private JSONObject release;
 private boolean local;
 private long attempt;
 private static final int flags=Build.VERSION.SDK_INT>=28?PackageManager.GET_SIGNING_CERTIFICATES:PackageManager.GET_SIGNATURES;
 Updater(MainActivity activity){
  host=activity;pm=host.getPackageManager();
  prefs=host.getSharedPreferences("android_updates_"+channel,0);
  apk=UpdateProvider.apk(host);
  part=new File(host.getCacheDir(),"pending.apk");

  try{installed=pm.getPackageInfo(host.getPackageName(),flags);}
  catch(Exception e){throw new IllegalStateException(e);}
 }
 private static long code(PackageInfo info){return Build.VERSION.SDK_INT>=28?info.getLongVersionCode():info.versionCode;}
 String identity(){
  try{return new JSONObject().put("name",installed.versionName).put("code",code(installed)).put("channel",channel).toString();}
  catch(Exception e){return "{}";}
 }
 private void emit(String state,long bytes){
  if(closed)return;
  try{
   String json=new JSONObject().put("state",state).put("release",release).put("bytes",bytes)
    .put("last",prefs.getLong("last",0)).toString();
   host.runOnUiThread(()->{if(!closed&&!host.isDestroyed())host.web.evaluateJavascript("window.onUpdate?.(JSON.parse("+JSONObject.quote(json)+"))",null);});
  }catch(Exception ignored){}
 }
 void detach(){closed=true;stop();}
 private void stop(){cancelled=true;Call active=call;if(active!=null)active.cancel();}
 synchronized void command(String cmd){
  if("cancel".equals(cmd)){stop();return;}
  if(busy||closed)return;
  if(!Arrays.asList("auto","check","download","install","settings").contains(cmd))return;
  busy=true;cancelled=false;
  worker.execute(()->{
   try{
    if(cmd.equals("check")||cmd.equals("auto"))check(cmd.equals("auto"));
    else if(release!=null&&release.getInt("versionCode")>code(installed)&&release.getInt("minSdk")<=Build.VERSION.SDK_INT){
     if(cmd.equals("settings"))open(true);
     else if(cmd.equals("download"))download();
     else if(verify(apk))open(false);
    }
   }catch(JSONException|IllegalArgumentException e){release=null;emit("invalid",0);}
   catch(Exception e){emit(cancelled?"cancelled":"error",0);}
   finally{call=null;busy=false;}
  });
 }
 private static boolean recent(long now,long then,long duration){return then>0&&then<=now&&now-then<duration;}
 private void check(boolean auto)throws Exception{
  long now=System.currentTimeMillis();
  if(auto&&recent(now,attempt,900000))return;
  attempt=now;
  long target=prefs.getLong("target",0);
  if(target!=0&&code(installed)>=target){
   prefs.edit().remove("target").remove("cache").remove("last").apply();
   apk.delete();part.delete();emit("updated",0);return;
  }
  if(apk.exists()&&!recent(now,apk.lastModified(),86400000L))apk.delete();
  if(part.exists()&&!recent(now,part.lastModified(),86400000L))part.delete();
  boolean cached=auto&&recent(now,prefs.getLong("last",0),interval)&&prefs.contains("cache");
  local=BuildConfig.DEBUG&&Arrays.asList(host.getAssets().list("")).contains("internal.json");
  release=null;
  if(!cached)emit("checking",0);
  String raw;
  if(cached)raw=prefs.getString("cache","");
  else if(local){
   try(InputStream in=host.getAssets().open("internal.json");ByteArrayOutputStream buf=new ByteArrayOutputStream()){
    byte[] block=new byte[4096];int n;
    while((n=in.read(block))!=-1){if(buf.size()+n>32768)throw new IOException();buf.write(block,0,n);}
    raw=buf.toString("UTF-8");
   }
  }
  else {
   Request req=new Request.Builder().url(Backend.HOST+"/android/"+channel+".json").header("Cache-Control","no-cache").build();
   try(Response res=backend.execute(req)){
    if(res.code()!=200)throw new IOException();
    raw=res.peekBody(32769).string();
   }
  }
  if(raw.length()>32768)throw new JSONException("size");
  JSONObject r=new JSONObject(raw);
  if(!(r.get("schema") instanceof Integer)||r.getInt("schema")!=1||!channel.equals(r.getString("channel")))throw new JSONException("channel");
  boolean none=r.isNull("release")&&r.has("release");
  if(!none){
   for(String k:new String[]{"schema","versionCode","minimumVersionCode","bytes","minSdk"})
    if(!(r.get(k) instanceof Integer))throw new JSONException(k);
   int v=r.getInt("versionCode");
   if(!UpdatePolicy.valid(r.getString("applicationId"),r.getString("versionName"),v,r.getInt("minimumVersionCode"),
     r.getString("channel"),channel,r.getString("url"),r.getLong("bytes"),r.getString("sha256"),r.getInt("minSdk"),r.getString("importance"))
     ||Instant.parse(r.getString("date")).toEpochMilli()>now+300000)throw new JSONException("metadata");
   for(String lang:new String[]{"en","bn","hi"}){
    JSONArray notes=r.getJSONObject("notes").getJSONArray(lang);
    if(notes.length()<1||notes.length()>12)throw new JSONException("notes");
    for(int i=0;i<notes.length();i++)if(!(notes.get(i) instanceof String)||notes.getString(i).trim().isEmpty()||notes.getString(i).length()>500)throw new JSONException("note");
   }
  }
  if(!none&&r.getInt("versionCode")==prefs.getInt("lastVersion",-1)&&!r.getString("sha256").equals(prefs.getString("hash","")))throw new JSONException("Asset changed");
  if(local)r.put("offlineDemo",true);else r.remove("offlineDemo");
  release=none?null:r;
  String hash=r.optString("sha256","");
  if(!hash.equals(prefs.getString("hash",""))){part.delete();apk.delete();}
  if(!cached)prefs.edit().putLong("last",now).putString("cache",raw).putString("hash",hash).putInt("lastVersion",r.optInt("versionCode",-1)).apply();
  if(none||r.getInt("versionCode")<=code(installed)){part.delete();apk.delete();emit(none?"empty":"current",0);}
  else if(r.getInt("minSdk")>Build.VERSION.SDK_INT)emit("unsupported",0);
  else {
   emit("available",0);
   try{Alerts.incoming(host,null,"updates","release:"+r.getInt("versionCode"),r.getString("versionName")+" ("+r.getInt("versionCode")+")");}catch(Exception ignored){}
  }
 }
 private void download()throws Exception{
  long size=release.getLong("bytes");
  if(apk.isFile()){if(verify(apk))emit("ready",size);return;}
  if(part.length()>size)part.delete();
  long offset=part.length();
  if(!UpdateTransfer.enough(host.getCacheDir().getUsableSpace(),size,offset)){emit("space",offset);return;}
  emit("downloading",offset);
  if(offset<size){
   if(local&&BuildConfig.DEBUG){
    try(InputStream stream=host.getAssets().open("internal.apk")){
     copy(stream,0,size);
    }
   }else{
    String url=release.getString("url");
    for(int hop=0;hop<2;hop++){
     Request.Builder b=new Request.Builder().url(url).header("Accept-Encoding","identity");
     if(offset>0)b.header("Range","bytes="+offset+"-");
     call=http.newCall(b.build());
     if(cancelled)throw new IOException();
     try(Response res=call.execute()){
      if(hop==0&&res.isRedirect()){
       url=res.header("Location");
       if(url==null||!UpdatePolicy.redirect(java.net.URI.create(url)))throw new IOException();
       continue;
      }
      if(res.code()==200){offset=0;if(!UpdateTransfer.enough(host.getCacheDir().getUsableSpace()+part.length(),size,0)){emit("space",0);return;}}
      else if(res.code()!=206||!("bytes "+offset+"-"+(size-1)+"/"+size).equals(res.header("Content-Range"))){part.delete();throw new IOException();}
      copy(res.body().byteStream(),offset,size);break;
     }
    }
   }
  }
  if(cancelled||part.length()!=size)throw new IOException();
  if(verify(part)){
   if(cancelled||!part.renameTo(apk))throw new IOException();
   emit("ready",size);
  }
 }
 private void copy(InputStream in,long count,long size)throws Exception{
  UpdateTransfer.copy(part,in,count,size,()->cancelled,bytes->emit("downloading",bytes));
 }
 private static Signature[] signers(PackageInfo p){
  return Build.VERSION.SDK_INT>=28?p.signingInfo.getApkContentsSigners():p.signatures;
 }
 private boolean verify(File file)throws Exception{
  emit("verifying",file.length());
  try{
   if(file.length()!=release.getLong("bytes"))throw new IOException();
   MessageDigest digest=MessageDigest.getInstance("SHA-256");
   try(InputStream in=new FileInputStream(file)){
    byte[] b=new byte[65536];int n;
    while((n=in.read(b))!=-1)digest.update(b,0,n);
   }
   StringBuilder hash=new StringBuilder();
   for(byte b:digest.digest())hash.append(String.format(Locale.ROOT,"%02x",b&255));
   if(!release.getString("sha256").equals(hash.toString()))throw new IOException();
   PackageInfo p=pm.getPackageArchiveInfo(file.getAbsolutePath(),flags);
   if(p==null||!release.getString("versionName").equals(p.versionName)||!channel.equals(release.getString("channel"))
     ||!UpdatePolicy.accepts(p.packageName,code(installed),code(p),release.getInt("versionCode"),
     signers(installed).length>0&&Arrays.equals(signers(installed),signers(p)),Build.VERSION.SDK_INT,p.applicationInfo.minSdkVersion,
     release.getInt("minSdk"),release.getString("sha256"),hash.toString()))throw new IOException();
   return true;
  }catch(Exception failure){file.delete();emit("rejected",0);return false;}
 }
 private void open(boolean settings){
  host.runOnUiThread(()->{
   if(closed||cancelled||!host.hasWindowFocus()){emit("ready",0);return;}
   try{
    if(!pm.canRequestPackageInstalls()){
     if(settings)host.startActivityForResult(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,Uri.parse("package:"+UpdatePolicy.ID)),901);
     else emit("permission",0);
     return;
    }
    if(settings){emit("ready",0);return;}
    host.web.evaluateJavascript("Boolean(window.safeToInstall?.())",safe->{
     if(!"true".equals(safe)||cancelled||closed||!host.hasWindowFocus()){emit("blocked",0);return;}
     try{
      prefs.edit().putLong("target",release.optInt("versionCode")).commit();
      Intent intent=new Intent(Intent.ACTION_INSTALL_PACKAGE,UpdateProvider.URI)
       .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION).putExtra(Intent.EXTRA_RETURN_RESULT,true);
      host.startActivityForResult(intent,902);
     }catch(Exception e){emit("failed",0);}
    });
   }catch(Exception e){emit("failed",0);}
  });
 }
 void result(int request,int result){
  if(request==901)emit(pm.canRequestPackageInstalls()?"ready":"denied",0);
  else emit(result==android.app.Activity.RESULT_CANCELED?"stopped":result==android.app.Activity.RESULT_OK?"restart":"failed",0);
 }
}
