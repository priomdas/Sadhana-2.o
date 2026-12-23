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
  if(Build.VERSION.SDK_INT>=35)web.setOnApplyWindowInsetsListener((v,w)->{
   android.graphics.Insets i=w.getInsets(WindowInsets.Type.systemBars()|WindowInsets.Type.ime()|WindowInsets.Type.displayCutout());
   v.setPadding(i.left,i.top,i.right,i.bottom);return WindowInsets.CONSUMED;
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
  if(!callback(getIntent()))web.loadUrl(ROOT);
 }
 protected void onNewIntent(Intent intent){super.onNewIntent(intent);callback(intent);}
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
 String authenticated;
 void bind(String id,boolean deleting)throws Exception{
  SharedPreferences prefs=getSharedPreferences("usage_owner",0);
  String prior=prefs.getString("owner",null);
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
  if(web!=null)web.evaluateJavascript("window.dispatchEvent(new Event('usage-resume'))",null);
 }
 protected void onActivityResult(int request,int result,Intent data){
  super.onActivityResult(request,result,data);
  if(request==901||request==902)updates.result(request,result);
 }
 public final class Bridge {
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
     if(!path.matches("/api/(auth|workspace|digital|connected|vaishnava-calendar([?]city=[a-zA-Z0-9%._-]+)?)")||!method.matches("GET|POST")||!account.matches("[a-zA-Z0-9-]*"))throw new IOException();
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
     if(result.status==401||result.status==403&&path.equals("/api/workspace"))authenticated=null;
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
 public void onBackPressed(){web.evaluateJavascript("(()=>{const d=document.querySelector('dialog[open]');if(!d)return false;d.dispatchEvent(new Event('cancel',{cancelable:true}));return true})()",r->{if(!"true".equals(r)){if(web.canGoBack())web.goBack();else moveTaskToBack(true);}});}
 protected void onDestroy(){updates.detach();web.destroy();super.onDestroy();}
}