package app.sadhana.practice;

import java.util.Arrays;
import java.net.URI;

final class UpdatePolicy {
 static final String ID="app.sadhana.practice";
 static String asset(String channel,int code){
  return "https://github.com/priomdas/Sadhana-2.o/releases/download/android-"+channel+"-"+code+"/Sadhana-"+code+".apk";
 }
 static boolean redirect(URI uri){
  return "https".equals(uri.getScheme()) && "release-assets.githubusercontent.com".equals(uri.getRawAuthority())
      && uri.getRawPath().startsWith("/github-production-release-asset/");
 }
 static boolean valid(String id,String name,int code,int floor,String channel,String expected,String url,long bytes,String hash,int sdk,String level){
  return ID.equals(id)&&name.matches("[0-9]{1,5}\\.[0-9]{1,5}\\.[0-9]{1,5}")&&code>0&&floor>0&&floor<=code
   &&channel.equals(expected)&&asset(channel,code).equals(url)&&bytes>0&&bytes<=524288000L
   &&hash.matches("[a-f0-9]{64}")&&sdk>=26&&sdk<=99&&Arrays.asList("optional","recommended","required").contains(level);
 }
 static boolean accepts(String id,long installed,long found,int expected,boolean sameSigner,int sdk,int min,int declared,String hash,String actual){
  return ID.equals(id)&&installed<found&&found==expected&&sameSigner&&min==declared&&sdk>=min&&hash.equals(actual);
 }
}
