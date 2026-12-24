package app.sadhana.practice;
import android.content.Context;
import androidx.work.*;
public class AlertWorker extends Worker {
 public AlertWorker(Context c,WorkerParameters p){super(c,p);}
 public Result doWork(){
  try{ Alerts.tick(getApplicationContext());return Result.success(); }
  catch(Exception e){return getRunAttemptCount()<3?Result.retry():Result.failure();}
 }
}