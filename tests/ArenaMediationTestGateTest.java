package com.fatihkoc.arena.mobile;
public final class ArenaMediationTestGateTest {
 public static void main(String[] args){
  for(int bits=0;bits<64;bits++){
   boolean[] p=new boolean[6];for(int i=0;i<6;i++)p[i]=(bits&(1<<i))!=0;
   boolean result=ArenaMediationTestGate.allowed(p[0],p[1],p[2],p[3],p[4],p[5]);
   assert result==(bits==63);
   assert ("test_ready".equals(ArenaMediationTestGate.blocked(p[0],p[1],p[2],p[3],p[4],p[5])))==result;
  }System.out.println("All 64 native test-gate combinations verified");
 }
}
