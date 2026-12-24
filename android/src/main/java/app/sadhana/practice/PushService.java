package app.sadhana.practice;
import com.google.firebase.messaging.*;
import java.util.Map;
public class PushService extends FirebaseMessagingService {
 @Override public void onNewToken(String token){
  MainActivity.queue.execute(()->{try{Alerts.upload(this,new Session(this),null,token);}catch(Exception ignored){}});
 }
 @Override public void onMessageReceived(RemoteMessage msg){
  Map<String,String> d=msg.getData();
  String category=d.get("category"),event=d.get("event"),device=d.get("device");
  if(!("mentor".equals(category)||"admin".equals(category))||device==null||event==null||!event.matches("[0-9]{1,19}"))return;
  try{if(Long.parseLong(d.get("expires"))>System.currentTimeMillis())Alerts.incoming(this,device,category,"remote:"+event,null);}catch(Exception ignored){}
 }
}