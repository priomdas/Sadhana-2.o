package app.sadhana.practice;

import java.io.*;
import java.util.function.BooleanSupplier;
import java.util.function.LongConsumer;

final class UpdateTransfer {
 static boolean enough(long available,long size,long offset){
  return offset>=0&&offset<=size&&available>=size-offset+8388608L;
 }
 static void copy(File file,InputStream in,long count,long size,BooleanSupplier cancel,LongConsumer progress)throws IOException{
  if(count<0||count>size||(count>0&&file.length()!=count))throw new IOException("Bad offset");
  byte[] buf=new byte[65536];long last=0;
  try(FileOutputStream out=new FileOutputStream(file,count!=0)){
   int n;
   while((n=in.read(buf))!=-1){
    if(cancel.getAsBoolean())throw new InterruptedIOException();
    if(count+n>size){file.delete();throw new IOException("Too much data");}
    out.write(buf,0,n);count+=n;
    long now=System.nanoTime();
    if(last==0||now-last>180000000L||count==size){progress.accept(count);last=now;}
   }
   out.getFD().sync();
   if(count!=size)throw new EOFException();
  }finally{if(cancel.getAsBoolean())file.delete();}
 }
}