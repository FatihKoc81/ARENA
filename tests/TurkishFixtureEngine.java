package com.fatihkoc.arena.fixture;
import android.speech.tts.TextToSpeech;
import android.speech.tts.TextToSpeechService;
import android.speech.tts.SynthesisRequest;
import android.speech.tts.SynthesisCallback;
import android.speech.tts.Voice;
import android.media.AudioFormat;
import android.util.Log;
import java.util.*;
/** Synthetic Android engine fixture; emits short silence and logs language, no user data or actual speech. */
public final class TurkishFixtureEngine extends TextToSpeechService {
 static final Voice TR=new Voice("tr-fixture",new Locale("tr","TR"),400,200,false,Collections.emptySet());
 static final Voice EN=new Voice("en-fixture",Locale.US,400,200,false,Collections.emptySet());
 static final Voice MISS=new Voice("tr-missing-fixture",new Locale("tr","TR"),300,200,false,Collections.singleton(TextToSpeech.Engine.KEY_FEATURE_NOT_INSTALLED));
 private volatile boolean turkish=false;
 @Override protected String[] onGetLanguage(){return turkish?new String[]{"tur","TUR",""}:new String[]{"eng","USA",""};}
 @Override protected int onIsLanguageAvailable(String l,String c,String v){return ("tur".equals(l)||"tr".equals(l)||"eng".equals(l)||"en".equals(l))?TextToSpeech.LANG_COUNTRY_AVAILABLE:TextToSpeech.LANG_NOT_SUPPORTED;}
 @Override protected int onLoadLanguage(String l,String c,String v){int r=onIsLanguageAvailable(l,c,v);if(r>=0)turkish="tur".equals(l)||"tr".equals(l);return r;}
 @Override public List<Voice> onGetVoices(){return Arrays.asList(TR,EN,MISS);}
 @Override public String onGetDefaultVoiceNameFor(String l,String c,String v){if("tur".equals(l)||"tr".equals(l))return TR.getName();if("eng".equals(l)||"en".equals(l))return EN.getName();return null;}
 @Override public int onIsValidVoiceName(String name){return TR.getName().equals(name)||EN.getName().equals(name)||MISS.getName().equals(name)?TextToSpeech.SUCCESS:TextToSpeech.ERROR;}
 @Override public int onLoadVoice(String name){if(MISS.getName().equals(name))return TextToSpeech.ERROR;if(TR.getName().equals(name)){turkish=true;return TextToSpeech.SUCCESS;}if(EN.getName().equals(name)){turkish=false;return TextToSpeech.SUCCESS;}return TextToSpeech.ERROR;}
 @Override protected void onStop(){}
 @Override protected void onSynthesizeText(SynthesisRequest req,SynthesisCallback cb){
  // Deliberately emit silence; test is strict native voice selection, not actual audio quality.
  Log.i("ArenaTTSFixture","SYNTH locale="+req.getLanguage()+" voice="+req.getVoiceName());
  if(cb.start(16000,AudioFormat.ENCODING_PCM_16BIT,1)!=TextToSpeech.SUCCESS){cb.error();return;}
  byte[] pcm=new byte[3200];if(cb.audioAvailable(pcm,0,pcm.length)!=TextToSpeech.SUCCESS){cb.error();return;}cb.done();
 }
}
