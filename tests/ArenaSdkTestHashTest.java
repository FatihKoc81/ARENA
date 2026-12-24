package com.fatihkoc.arena.mobile;
public final class ArenaSdkTestHashTest {
 public static void main(String[] args){
  String sample="0123456789abcdef0123456789abcdef";
  String line="I/Ads    ( 1234): Use RequestConfiguration.Builder.setTestDeviceIds(Arrays.asList(\""+sample+"\")) to get test ads on this device.";
  assert sample.toUpperCase(java.util.Locale.ROOT).equals(ArenaSdkTestHash.match(line,1234));
  assert ArenaSdkTestHash.match(line,9999)==null;
  assert ArenaSdkTestHash.match(line.replace("I/Ads","I/Other"),1234)==null;
  assert ArenaSdkTestHash.match(line.replace(sample,"00000000-0000-0000-0000-000000000000"),1234)==null;
  assert ArenaSdkTestHash.match(line.replace(sample,sample+"a"),1234)==null;
  assert ArenaSdkTestHash.match(line+" extra data",1234)==null;
  assert ArenaSdkTestHash.combine(sample,sample).equals(sample);
  assert ArenaSdkTestHash.combine(sample,"AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA").isEmpty();
  assert ArenaSdkTestHash.combine("",sample).isEmpty();
  System.out.println("SDK documented hash parser exact own-tag/PID, invalid formats and conflict rejection passed");
 }
}
