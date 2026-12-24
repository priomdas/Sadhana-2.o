package app.sadhana.practice;
import android.app.*;
import android.content.*;
import android.os.*;
import android.net.Uri;
import android.webkit.*;
import android.view.*;
import android.print.PrintManager;
import java.io.*;
import java.util.concurrent.*;
import org.json.JSONObject;

public class MainActivity extends Activity {
 static final String ROOT="https://appassets.androidplatform.net/";
 WebView web;
 WebViewClient localAssets;
 static final ExecutorService queue=Executors.newSingleThreadExecutor();
 Session session;
 Updater updates;
 public void onCreate(Bundle state){
  super.onCreate(state);
  updates=new Updater(this);
  session=new Session(getApplicationContext());
  web=new WebView(this);
  setContentView(web);
  applySurface(getSharedPreferences("surface",0).getInt("background",getColor(R.color.launch_background)));
  if(Build.VERSION.SDK_INT>=33)getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
    android.window.OnBackInvokedDispatcher.PRIORITY_DEFAULT,this::navigateBack);
  if(Build.VERSION.SDK_INT>=35)web.setOnApplyWindowInsetsListener((v,w)->{
   android.graphics.Insets i=w.getInsets(WindowInsets.Type.systemBars()|WindowInsets.Type.ime()|WindowInsets.Type.displayCutout());
   if(v.getPaddingLeft()!=i.left||v.getPaddingTop()!=i.top||v.getPaddingRight()!=i.right||v.getPaddingBottom()!=i.bottom)
    v.setPadding(i.left,i.top,i.right,i.bottom);
   return WindowInsets.CONSUMED;
  });
  WebSettings s=web.getSettings();
  s.setJavaScriptEnabled(true);s.setDomStorageEnabled(true);
  s.setAllowFileAccess(false);s.setAllowContentAccess(false);
  s.setBlockNetworkLoads(true);
  web.setWebChromeClient(new WebChromeClient());
  localAssets=new WebViewClient(){
   public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r){
    Uri u=r.getUrl();
    if(u.toString().startsWith(ROOT+"#"))return false;
    if(r.isForMainFrame()&&"https".equals(u.getScheme())&&!u.toString().startsWith(ROOT)){
     try{startActivity(new Intent(Intent.ACTION_VIEW,u).addCategory(Intent.CATEGORY_BROWSABLE));}
     catch(ActivityNotFoundException e){web.evaluateJavascript("location.hash='sign-in-error'",null);}
    }
    return true;
   }
   public WebResourceResponse shouldInterceptRequest(WebView v,WebResourceRequest r){
    String url=r.getUrl().toString();
    if(url.startsWith(ROOT)){
     String p=r.getUrl().getPath().substring(1);
     if(p.isEmpty())p="index.html";
     if(!p.contains("..")&&p.matches("[a-zA-Z0-9._/-]+"))try{
      String type=MimeTypeMap.getSingleton().getMimeTypeFromExtension(MimeTypeMap.getFileExtensionFromUrl(p));
      return new WebResourceResponse(p.endsWith(".js")?"application/javascript":type,null,getAssets().open(p));
     }catch(IOException ignored){}
    }
    return new WebResourceResponse("text/plain","UTF-8",null);
   }
  };
  web.setWebViewClient(localAssets);
  web.addJavascriptInterface(new Bridge(),"Native");
  handleTap(getIntent());
  if(!callback(getIntent()))web.loadUrl(ROOT);
 }
 protected void onNewIntent(Intent intent){super.onNewIntent(intent);handleTap(intent);callback(intent);}
 boolean callback(Intent intent){
  Uri u=intent.getData();
  if(u==null||!"https".equals(u.getScheme())||!"sadhana-2-o.vercel.app".equals(u.getAuthority())||!"/auth/callback".equals(u.getPath()))return false;
  String code=u.getQueryParameter("code");
  if(code==null||!code.matches("[a-zA-Z0-9_-]{10,512}"))return false;
  String next=u.getQueryParameter("next");
  queue.execute(()->{
   String hash="#sign-in-error";
   try{
    String location=session.send("/auth/callback?code="+code+("&next="+("reset".equals(next)?"reset":"setup".equals(next)?"setup":"")),"GET","","").body;
    if(location.equals(Session.HOST+"/"))hash="#home";
    if(location.equals(Session.HOST+"/#reset"))hash="#reset";
    if(location.equals(Session.HOST+"/#onboarding"))hash="#onboarding";
   }catch(Exception ignored){}
   String target=ROOT+"?return="+System.nanoTime()+hash;
   runOnUiThread(()->{if(!isDestroyed()){web.loadUrl(target);}});
  });
  return true;
 }
 volatile String notificationTap;
 String authenticated;
 void handleTap(Intent i){
  if(i.getAction()==null||!i.getAction().startsWith("app.sadhana.practice.OPEN."))return;
  queue.execute(()->{try{notificationTap=Alerts.interact(this,i.getAction());changed();}catch(Exception ignored){}});
 }
 void changed(){runOnUiThread(()->{if(!isDestroyed())web.evaluateJavascript("window.dispatchEvent(new Event('alerts-change'))",null);});}
 @Override public void onRequestPermissionsResult(int request,String[] p,int[] result){
  super.onRequestPermissionsResult(request,p,result);if(request==440)changed();
 }
 void bind(String id,boolean deleting)throws Exception{
  SharedPreferences prefs=getSharedPreferences("usage_owner",0);
  String prior=prefs.getString("owner",null);
  if(prior!=null&&!prior.equals(id))Alerts.unbind(this,id);
  authenticated=null;
  if(prior!=null&&!prior.equals(id)){
   UsageStore previous=new UsageStore(this,prior);
   if(deleting)previous.vault.destroy();else previous.run("stop",new JSONObject());
  }
  prefs.edit().putString("owner",id).commit();
  authenticated=id;
 }
 protected void onResume(){
  super.onResume();
  Alerts.foreground=new java.lang.ref.WeakReference<>(this);
  if(web!=null)web.evaluateJavascript("window.dispatchEvent(new Event('usage-resume'))",null);
 }
 protected void onPause(){Alerts.foreground.clear();super.onPause();}
 protected void onActivityResult(int request,int result,Intent data){
  super.onActivityResult(request,result,data);
  if(request==901||request==902)updates.result(request,result);
 }
 private void applySurface(int color){
  web.setBackgroundColor(color);
  Window window=getWindow();
  boolean light=android.graphics.Color.luminance(color)>.45;
  if(Build.VERSION.SDK_INT<35){
   window.setStatusBarColor(color);window.setNavigationBarColor(color);
  }
  if(Build.VERSION.SDK_INT>=30){
   WindowInsetsController c=window.getInsetsController();
   int mask=WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS|WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
   if(c!=null)c.setSystemBarsAppearance(light?mask:0,mask);
  }else{
   View decor=window.getDecorView();
   int mask=View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR|View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
   decor.setSystemUiVisibility((decor.getSystemUiVisibility()&~mask)|(light?mask:0));
  }
 }
 public final class Bridge {
  private long lastFeedback;
  @JavascriptInterface public boolean supportsHaptics(){
   Vibrator vibrator=getSystemService(Vibrator.class);
   return vibrator!=null&&vibrator.hasVibrator();
  }
  @JavascriptInterface public void haptic(){
   runOnUiThread(()->{
    long now=SystemClock.elapsedRealtime();
    if(isDestroyed()||!web.hasWindowFocus()||now-lastFeedback<100)return;
    lastFeedback=now;
    web.performHapticFeedback(Build.VERSION.SDK_INT>=30?HapticFeedbackConstants.CONFIRM:HapticFeedbackConstants.VIRTUAL_KEY);
   });
  }
  @JavascriptInterface public void systemBars(String hex){
   if(hex==null||!hex.matches("#[a-fA-F0-9]{6}"))return;
   int color=android.graphics.Color.parseColor(hex);
   runOnUiThread(()->{
    if(isDestroyed())return;
    applySurface(color);
    getSharedPreferences("surface",0).edit().putInt("background",color).apply();
   });
  }
  @JavascriptInterface public void alerts(int id,String owner,String action,String raw){
   queue.execute(()->{
    String reply="null";
    try{reply=Alerts.run(MainActivity.this,owner,action,new JSONObject(raw)).toString();}catch(Exception ignored){}
    String js="window.alertReply?.("+id+","+reply+")";
    runOnUiThread(()->{if(!isDestroyed())web.evaluateJavascript(js,null);});
   });
  }
  @JavascriptInterface public String installed(){return updates.identity();}
  @JavascriptInterface public void update(String command){updates.command(command);}
  @JavascriptInterface public void usage(int id,String owner,String command,String args){
   queue.execute(()->{
    String value="null";
    try{
     if(!owner.equals(authenticated))throw new IOException();
     UsageStore store=new UsageStore(MainActivity.this,owner);
     JSONObject result=store.run(command,new JSONObject(args));
     if(command.equals("grant")&&!store.allowed()){
      runOnUiThread(()->{
       try{startActivity(new Intent(android.provider.Settings.ACTION_USAGE_ACCESS_SETTINGS,Uri.parse("package:"+getPackageName())));}
       catch(ActivityNotFoundException e){try{startActivity(new Intent(android.provider.Settings.ACTION_USAGE_ACCESS_SETTINGS));}catch(ActivityNotFoundException ignored){}}
      });
     }
     value=result.toString();
    }catch(Exception ignored){}
    String js="window.usageResult("+id+","+value+")";
    runOnUiThread(()->{if(!isDestroyed())web.evaluateJavascript(js,null);});
   });
  }
  @JavascriptInterface public void request(int id,String path,String method,String body,String account){
   queue.execute(()->{
    Session.Result result;
    try{
     if(!path.matches("/api/(auth|workspace|digital|push|connected|vaishnava-calendar([?]city=[a-zA-Z0-9%._-]+)?)")||!method.matches("GET|POST")||!account.matches("[a-zA-Z0-9-]*"))throw new IOException();
     if(path.equals("/api/auth")&&method.equals("POST")&&"logout".equals(new JSONObject(body).optString("action")))Alerts.revoke(MainActivity.this);
     result=session.send(path,method,body,account);
     if(path.equals("/api/auth")&&result.status==200){
      if(method.equals("GET")){
       JSONObject user=new JSONObject(result.body).optJSONObject("user");
       bind(user==null?null:user.getString("id"),false);
      }else{
       String action=new JSONObject(body).optString("action");
       if(action.equals("logout")||action.equals("delete"))bind(null,action.equals("delete"));
      }
     }
     if((result.status==401||result.status==403)&&path.equals("/api/workspace")){authenticated=null;Alerts.unbind(MainActivity.this,null);}
    }catch(Exception e){
     String reason=e instanceof java.net.UnknownHostException?"DNS":
       e instanceof javax.net.ssl.SSLException?"TLS":
       e instanceof java.net.SocketTimeoutException?"TIMEOUT":
       e instanceof java.net.ConnectException?"CONNECT":
       e instanceof java.security.GeneralSecurityException?"KEYSTORE":"NETWORK";
     result=new Session.Result(0,reason);
    }
    String js="window.receive("+id+","+result.status+","+JSONObject.quote(result.body)+")";
    runOnUiThread(()->{if(!isDestroyed())web.evaluateJavascript(js,null);});
   });
  }
  @JavascriptInterface public void printPage(String html){runOnUiThread(()->{
   if(html.isEmpty()){print(web);return;}
   WebView sheet=new WebView(MainActivity.this);
   sheet.getSettings().setAllowFileAccess(false);
   sheet.getSettings().setAllowContentAccess(false);
   sheet.getSettings().setBlockNetworkLoads(true);
   sheet.setWebViewClient(new WebViewClient(){
    public WebResourceResponse shouldInterceptRequest(WebView v,WebResourceRequest r){
     return localAssets.shouldInterceptRequest(v,r);
    }
    public void onPageFinished(WebView v,String url){if(!isDestroyed())print(v);}
   });
   sheet.loadDataWithBaseURL(ROOT,"<meta charset=utf-8><link rel=stylesheet href=/app.css>"+html,"text/html","UTF-8",null);
  });}
  private void print(WebView v){
   ((PrintManager)getSystemService(PRINT_SERVICE)).print("Sadhana",v.createPrintDocumentAdapter("Sadhana"),null);
  }
  @JavascriptInterface public void share(String text){runOnUiThread(()->startActivity(Intent.createChooser(new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT,text),"Sadhana")));}
 }
 public void onBackPressed(){navigateBack();}
 private void navigateBack(){web.evaluateJavascript("(()=>{const d=Array.from(document.querySelectorAll('dialog[open]')).pop();if(!d)return false;d.dispatchEvent(new Event('cancel',{cancelable:true}));return true})()",r->{if(!"true".equals(r)){if(web.canGoBack())web.goBack();else moveTaskToBack(true);}});}
 protected void onDestroy(){updates.detach();web.destroy();super.onDestroy();}
}