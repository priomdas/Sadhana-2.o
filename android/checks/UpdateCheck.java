package app.sadhana.practice;
import java.net.URI;
import java.io.*;

public final class UpdateCheck {
 static int passed;
 static String sha="a".repeat(64);
 static void test(boolean ok,String name){
  if(!ok)throw new AssertionError(name);
  System.out.println(++passed+" "+name);
 }
 static boolean valid(String origin,String channel,int floor,long bytes){
  return UpdatePolicy.valid(UpdatePolicy.ID,"4.0.0",40010,floor,channel,"stable",origin,bytes,sha,26,"recommended");
 }
 static boolean apk(String id,long installed,int found,boolean signer,int sdk,String actual){
  return UpdatePolicy.accepts(id,installed,found,40010,signer,sdk,26,26,sha,actual);
 }
 public static void main(String[] args)throws Exception{
  File f=File.createTempFile("partial","apk");
  try{
   test(!UpdateTransfer.enough(8388609,4,2),"insufficient storage");
   test(UpdateTransfer.enough(8388610,4,2),"resume fits");
   try{UpdateTransfer.copy(f,new ByteArrayInputStream(new byte[]{1,2}),0,4,()->false,n->{});throw new AssertionError();}
   catch(EOFException shortRead){test(f.length()==2,"interrupted prefix retained");}
   UpdateTransfer.copy(f,new ByteArrayInputStream(new byte[]{3,4}),2,4,()->false,n->{});
   test(java.util.Arrays.equals(java.nio.file.Files.readAllBytes(f.toPath()),new byte[]{1,2,3,4}),"resume exact bytes");
   try{UpdateTransfer.copy(f,new ByteArrayInputStream(new byte[9]),0,8,()->true,n->{});throw new AssertionError();}
   catch(InterruptedIOException cancel){test(!f.exists(),"cancel cleanup");}
   try{UpdateTransfer.copy(f,new ByteArrayInputStream(new byte[9]),0,8,()->false,n->{});throw new AssertionError();}
   catch(IOException overflow){test(f.length()==0,"oversize rejection");}
  }finally{f.delete();}
  String url=UpdatePolicy.asset("stable",40010),id=UpdatePolicy.ID;
  test(valid(url,"stable",1,123),"stable");
  test(!valid(url,"internal",1,123),"channel mismatch");
  test(!valid(url.replace("https:","http:"),"stable",1,123),"HTTPS only");
  test(!valid(url+"?url=other","stable",1,123),"exact URL only");
  test(!valid(url,"stable",40011,123),"invalid floor");
  test(!valid(url,"stable",1,-1),"invalid size");
  test(!UpdatePolicy.redirect(URI.create("https://release-assets.githubusercontent.com.evil.example/github-production-release-asset/a")),"redirect host");
  test(UpdatePolicy.redirect(URI.create("https://release-assets.githubusercontent.com/github-production-release-asset/a?x=2")),"GitHub CDN");
  test(apk(id,40009,40010,true,26,sha),"compatible");
  test(!apk(id,40010,40010,true,26,sha),"equal version");
  test(!apk(id,40011,40010,true,26,sha),"downgrade");
  test(!apk(id,40009,40012,true,26,sha),"unexpected code");
  test(!apk(id,40009,40010,false,26,sha),"wrong signer");
  test(!apk(id,40009,40010,true,25,sha),"old Android");
  test(!apk("com.other",40009,40010,true,26,sha),"wrong package");
  test(!apk(id,40009,40010,true,26,"0".repeat(64)),"wrong hash");
 }
}