package com.fatihkoc.arena.mobile;
final class ArenaMediationTestGate {
    static boolean allowed(boolean build,boolean approved,boolean device,boolean ump,boolean unityTest,boolean liveActivity) {
        return build&&approved&&device&&ump&&unityTest&&liveActivity;
    }
    static String blocked(boolean build,boolean approved,boolean device,boolean ump,boolean unityTest,boolean liveActivity) {
        if(!build)return "network_disabled";
        if(!approved)return "consent_needed";
        if(!device)return "admob_test_device_required";
        if(!ump)return "ump_required";
        if(!unityTest)return "unity_test_required";
        if(!liveActivity)return "activity_required";
        return "test_ready";
    }
}
