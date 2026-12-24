package com.fatihkoc.arena.mobile;

/** Each native SDK callback belongs to exactly one request + placement (test only). */
final class ArenaUnityRewardTicket {
    final String id, placement;
    private int phase=0; // initialize/load, showing, done
    ArenaUnityRewardTicket(String id,String placement){this.id=id;this.placement=placement;}
    synchronized boolean beginShow(String p){
        if(phase!=0||!placement.equals(p))return false;phase=1;return true;
    }
    synchronized boolean showing(){return phase==1;}
    synchronized boolean active(){return phase!=2;}
    synchronized boolean finish(){if(phase==2)return false;phase=2;return true;}
    synchronized boolean earned(String p,boolean completed){
        return phase==1&&placement.equals(p)&&completed;
    }
}
