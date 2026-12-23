package app.sadhana.practice;
import okhttp3.*;
import org.json.JSONObject;
import java.net.*;
public class BackendProbe {
 public static void main(String[] args)throws Exception{
  Backend backend=new Backend();
  Request req=new Request.Builder().url(Backend.HOST+"/api/auth").header("Origin",Backend.HOST).build();
  for(int i=1;i<=2;i++){
   try(Response res=backend.execute(req)){
    System.out.println("Attempt "+i+" HTTP "+res.code());
    JSONObject result=new JSONObject(res.body().string());
    if(!res.isSuccessful()||!result.getBoolean("configured")||!result.isNull("user"))throw new AssertionError();
    return;
   }catch(SocketTimeoutException|ConnectException|UnknownHostException e){
    System.out.println("Attempt "+i+" "+e.getClass().getSimpleName());
    if(i==2)throw e;
   }
  }
 }
}