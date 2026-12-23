package app.sadhana.practice;
import android.content.*;
import android.security.keystore.*;
import android.util.Base64;
import java.io.*;
import java.net.*;
import okhttp3.*;
import javax.crypto.*;
import javax.crypto.spec.GCMParameterSpec;
import java.security.KeyStore;
import java.util.*;
import org.json.JSONObject;
import static java.nio.charset.StandardCharsets.UTF_8;

// Access only from the activity's serial network executor.
final class Session {
 static final String HOST=Backend.HOST;
 final Backend backend=new Backend();
 final String KEY;
 static final Map<String,String> ephemeral=new HashMap<>();
 final SharedPreferences storage;
 Session(Context c){this(c,"sadhana.http.v1");}
 Session(Context c,String alias){KEY=alias;storage=c.getSharedPreferences(alias.equals("sadhana.http.v1")?"private_session":alias,0);}
 void destroy()throws Exception{
  KeyStore store=KeyStore.getInstance("AndroidKeyStore");store.load(null);
  store.deleteEntry(KEY);storage.edit().clear().commit();
 }
 static class Result {
  int status; String body;
  Result(int code,String value){status=code;body=value;}
 }
 SecretKey secret() throws Exception {
  KeyStore store=KeyStore.getInstance("AndroidKeyStore");store.load(null);
  if(store.containsAlias(KEY))return (SecretKey)store.getKey(KEY,null);
  KeyGenerator g=KeyGenerator.getInstance("AES","AndroidKeyStore");
  g.init(new KeyGenParameterSpec.Builder(KEY,KeyProperties.PURPOSE_ENCRYPT|KeyProperties.PURPOSE_DECRYPT)
    .setBlockModes("GCM").setEncryptionPaddings("NoPadding").build());
  return g.generateKey();
 }
 JSONObject read() throws Exception {
  String saved=storage.getString(KEY,null);
  if(saved==null)return new JSONObject();
  byte[] bytes=Base64.decode(saved,Base64.NO_WRAP);
  Cipher c=Cipher.getInstance("AES/GCM/NoPadding");
  c.init(Cipher.DECRYPT_MODE,secret(),new GCMParameterSpec(128,bytes,0,12));
  return new JSONObject(new String(c.doFinal(bytes,12,bytes.length-12),UTF_8));
 }
 void save(JSONObject data)throws Exception{
  Cipher c=Cipher.getInstance("AES/GCM/NoPadding");
  c.init(Cipher.ENCRYPT_MODE,secret());
  ByteArrayOutputStream b=new ByteArrayOutputStream();
  b.write(c.getIV());b.write(c.doFinal(data.toString().getBytes(UTF_8)));
  if(!storage.edit().putString(KEY,Base64.encodeToString(b.toByteArray(),Base64.NO_WRAP)).commit())throw new IOException();
 }
 Result send(String path,String method,String body,String account)throws Exception{
  JSONObject jar;
  try{jar=read();}catch(Exception e){storage.edit().clear().commit();ephemeral.clear();throw e;}
  List<String> cookies=new ArrayList<>();
  for(Iterator<String> i=jar.keys();i.hasNext();){
   String k=i.next();JSONObject val=jar.getJSONObject(k);
   if(val.getLong("until")>System.currentTimeMillis())cookies.add(k+"="+val.getString("value"));
  }
  ephemeral.forEach((k,v)->cookies.add(k+"="+v));
  Request.Builder req=new Request.Builder().url(HOST+path).header("Origin",HOST)
    .header("Cache-Control","no-store");
  if(!cookies.isEmpty())req.header("Cookie",String.join("; ",cookies));
  if(!account.isEmpty())req.header("X-Sadhana-Account",account);
  if(method.equals("POST"))req.post(RequestBody.create(body,MediaType.get("application/json")));
  try(Response h=backend.execute(req.build())){
   int code=h.code();
   boolean changed=false;
   for(Map.Entry<String,List<String>> pair:h.headers().toMultimap().entrySet()){
    if(!"Set-Cookie".equalsIgnoreCase(pair.getKey()))continue;
    for(String line:pair.getValue()){
     String[] parts=line.split(";",2)[0].split("=",2);
     if(parts.length!=2||!parts[0].startsWith("sb-"))continue;
     String key=parts[0];
     changed=true;ephemeral.remove(key);jar.remove(key);
     if(parts[1].isEmpty())continue;
     java.util.regex.Matcher age=java.util.regex.Pattern.compile("(?i); *max-age=(-?[0-9]+)").matcher(line);
     if(!age.find()){ephemeral.put(key,parts[1]);continue;}
     long seconds=Long.parseLong(age.group(1));
     if(seconds>0)jar.put(key,new JSONObject().put("value",parts[1]).put("until",System.currentTimeMillis()+1000L*seconds));
    }
   }
   if(code==200&&path.equals("/api/auth")&&method.equals("POST")&&Arrays.asList("logout","delete").contains(new JSONObject(body).optString("action"))){
    jar=new JSONObject();ephemeral.clear();changed=true;
   }
   if(changed)save(jar);
   if(code>=300&&code<400)return new Result(code,h.header("Location",""));
   return new Result(code,h.body().string());
  }
 }
}
