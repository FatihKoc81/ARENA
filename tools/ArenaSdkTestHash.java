package com.fatihkoc.arena.mobile;

import java.util.Locale;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/** Only the official GMA test-device diagnostic emitted by this process. No logging. */
final class ArenaSdkTestHash {
    private static final Pattern LINE=Pattern.compile("^I/Ads\\s*\\(\\s*(\\d+)\\):\\s*Use RequestConfiguration\\.Builder(?:\\(\\))?\\.setTestDeviceIds\\(Arrays\\.asList\\(\"([A-Fa-f0-9]{32})\"\\)\\)(?:\\s+to get test ads on this device\\.?\"?)?\\s*$");
    static String match(String line,int pid){
        if(line==null||line.length()>512||pid<=0)return null;
        Matcher m=LINE.matcher(line);
        if(!m.matches()||!Integer.toString(pid).equals(m.group(1)))return null;
        return m.group(2).toUpperCase(Locale.ROOT);
    }
    static String combine(String prior,String next){
        if(next==null)return prior;
        if(prior==null)return next;
        return prior.equals(next)?prior:"";
    }
}
