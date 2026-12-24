package com.fatihkoc.arena.mobile;
import android.os.Handler;
import android.os.Looper;
import android.os.Process;
import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;

/** Read only this process's Ads tag and only a time-bounded sample diagnostic. Never writes logs. */
final class ArenaSdkTestHashReader {
    static String readSince(String since){
        if(since==null||!since.matches("[0-9]{2}-[0-9]{2} [0-9]{2}:[0-9]{2}:[0-9]{2}\\.[0-9]{3}"))return null;
        final int pid=Process.myPid();
        java.lang.Process proc=null;
        try{
            proc=new ProcessBuilder("/system/bin/logcat","-d","-b","main","--pid="+pid,"-v","brief","-T",since,"Ads:I","*:S").redirectErrorStream(true).start();
            final java.lang.Process active=proc;
            Handler handler=new Handler(Looper.getMainLooper());
            Runnable stop=active::destroy;
            handler.postDelayed(stop,3500);
            String token=null;int chars=0;
            try(BufferedReader reader=new BufferedReader(new InputStreamReader(active.getInputStream(),StandardCharsets.UTF_8))){
                String line;
                for(int i=0;i<128&&(line=reader.readLine())!=null;i++){
                    chars+=line.length();if(chars>65536)break;
                    token=ArenaSdkTestHash.combine(token,ArenaSdkTestHash.match(line,pid));
                    if("".equals(token))break;
                }
            }finally{handler.removeCallbacks(stop);active.destroy();}
            return token==null||token.isEmpty()?null:token;
        }catch(Exception ignored){return null;}finally{if(proc!=null)proc.destroy();}
    }
}
