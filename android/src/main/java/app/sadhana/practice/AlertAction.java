package app.sadhana.practice;
import android.content.*;
public class AlertAction extends BroadcastReceiver {
 public void onReceive(Context c,Intent i){
  PendingResult pending=goAsync();
  new Thread(()->{
   try{
    String action=i.getAction();
    if(action!=null&&action.startsWith("android.intent.action."))Alerts.tick(c);
    else Alerts.interact(c,action);
   }catch(Exception ignored){}finally{pending.finish();}
  }).start();
 }
}