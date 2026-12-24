package com.fatihkoc.arena.mobile;
public final class ArenaUnityRewardTicketTest {
 public static void main(String[] args){
  ArenaUnityRewardTicket t=new ArenaUnityRewardTicket("req","placement");
  assert !t.earned("placement",true);
  assert !t.beginShow("other");
  assert t.beginShow("placement");
  assert !t.beginShow("placement");
  assert !t.earned("other",true);
  assert !t.earned("placement",false);
  assert t.earned("placement",true);
  assert t.finish();
  assert !t.finish();
  assert !t.earned("placement",true);
  assert !t.beginShow("placement");
  ArenaUnityRewardTicket s=new ArenaUnityRewardTicket("req2","placement");
  assert s.finish();assert !s.beginShow("placement");assert !s.earned("placement",true);
  System.out.println("Native reward ticket completion, skip, placement mismatch and duplicate callbacks verified");
 }
}
