package app.sadhana.practice;

import okhttp3.*;
import org.json.*;
import java.io.IOException;
import java.net.*;
import java.util.*;
import java.util.concurrent.TimeUnit;

// Only the public hostname goes to the fallback resolver. Authentication always
// uses the original HTTPS URL, platform trust store and normal hostname checks.
final class Backend {
 static final String HOST="https://sadhana-2-o.vercel.app";
 private static final String DOMAIN=URI.create(HOST).getHost();
 private final OkHttpClient system=new OkHttpClient.Builder()
   .followRedirects(false).followSslRedirects(false).retryOnConnectionFailure(false)
   .connectTimeout(5,TimeUnit.SECONDS).callTimeout(35,TimeUnit.SECONDS).build();
 private final OkHttpClient resolver=system.newBuilder().callTimeout(5,TimeUnit.SECONDS).build();
 private final OkHttpClient alternate=system.newBuilder().dns(this::lookup).build();
 private List<InetAddress> addresses=Collections.emptyList();
 private long until;
 private volatile boolean preferAlternate;

 private synchronized List<InetAddress> lookup(String host)throws UnknownHostException{
  if(!DOMAIN.equals(host))return Dns.SYSTEM.lookup(host);
  if(System.nanoTime()<until&&!addresses.isEmpty())return addresses;
  Request query=new Request.Builder().url("https://dns.google/resolve?name="+DOMAIN+"&type=A").build();
  try(Response reply=resolver.newCall(query).execute()){
   if(!reply.isSuccessful())throw new IOException();
   JSONArray answers=new JSONObject(reply.body().string()).getJSONArray("Answer");
   List<InetAddress> found=new ArrayList<>();
   int ttl=300;
   for(int i=0;i<answers.length();i++){
    JSONObject item=answers.getJSONObject(i);
    if(item.optInt("type")!=1||!item.optString("name").equalsIgnoreCase(DOMAIN+"."))continue;
    String ip=item.getString("data");
    if(!ip.matches("[0-9]{1,3}([.][0-9]{1,3}){3}"))continue;
    InetAddress addr=InetAddress.getByName(ip);
    if(addr.isAnyLocalAddress()||addr.isLoopbackAddress()||addr.isLinkLocalAddress()||addr.isSiteLocalAddress()||addr.isMulticastAddress())continue;
    found.add(addr);
    ttl=Math.min(ttl,item.optInt("TTL",0));
   }
   if(found.isEmpty())throw new IOException();
   addresses=Collections.unmodifiableList(found);
   until=System.nanoTime()+TimeUnit.SECONDS.toNanos(Math.max(0,ttl));
   return addresses;
  }catch(IOException|JSONException e){throw new UnknownHostException(host);}
 }
 Response execute(Request request)throws IOException{
  if(!request.url().isHttps()||!DOMAIN.equals(request.url().host())||request.url().port()!=443)throw new IOException();
  boolean secondary=preferAlternate;
  try{
   return (secondary?alternate:system).newCall(request).execute();
  }catch(SocketTimeoutException|ConnectException|UnknownHostException failure){
   // Switch only for the next request. Never replay a write or OAuth code.
   preferAlternate=!secondary;
   throw failure;
  }
 }
}
