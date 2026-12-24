package com.fatihkoc.arena.mobile;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.android.billingclient.api.*;
import java.util.*;
import java.net.URL;
import javax.net.ssl.HttpsURLConnection;
import java.io.InputStream;
import java.io.ByteArrayOutputStream;
import java.nio.charset.StandardCharsets;
import org.json.JSONObject;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.concurrent.atomic.AtomicLong;

@CapacitorPlugin(name="ArenaBilling")
public final class ArenaBillingPlugin extends Plugin implements PurchasesUpdatedListener {
  static final Set<String> IDS = new HashSet<>(Arrays.asList("arena_gold_1000","arena_gold_3000","arena_gold_7500","arena_gold_20000","arena_diamonds_20","arena_diamonds_60","arena_diamonds_150","arena_diamonds_400"));
  static final String PREMIUM="arena_premium_monthly", ULTRA="arena_ultra_monthly";
  static final Set<String> SUBS = new HashSet<>(Arrays.asList(PREMIUM,ULTRA));
  static final boolean ULTRA_VOICE_VERIFIED=false;
  private boolean known(String id){return IDS.contains(id)||PREMIUM.equals(id);}
  private String typeFor(String id){return SUBS.contains(id)?BillingClient.ProductType.SUBS:BillingClient.ProductType.INAPP;}
  // Candidate hard gate; leave false for every downloadable/release APK.
  // License testing may enable this only on a separately verified test track build.
  static final boolean LICENSE_TEST_BUILD = false;
  static final boolean LIVE_BILLING_BUILD = false;
  private static String mode(){return LICENSE_TEST_BUILD==LIVE_BILLING_BUILD?"off":LICENSE_TEST_BUILD?"license":"live";}
  private static String base(String mode){return "https://arena-bildirim.fatihkoc7.workers.dev"+("license".equals(mode)?"/billing/v2":"/billing/live/v1");}
  private static boolean validAccount(String account){return account!=null&&account.matches("[0-9a-f]{64}");}
  private static boolean validToken(String token){return token!=null&&token.length()<=8192&&token.matches("[A-Za-z0-9_-]+\\.[A-Za-z0-9_-]+\\.[A-Za-z0-9_-]+");}
  private final AtomicLong epoch=new AtomicLong();
  private final AtomicBoolean checkoutBusy=new AtomicBoolean(false),syncBusy=new AtomicBoolean(false);
  private volatile String checkoutAccount=null;
  private volatile long checkoutEpoch=-1;
  private BillingClient client;
  private boolean connecting;
  @Override public void load() {
    client=BillingClient.newBuilder(getContext()).setListener(this)
      .enablePendingPurchases(PendingPurchasesParams.newBuilder().enableOneTimeProducts().build())
      .enableAutoServiceReconnection().build();
  }
  private void ready(PluginCall call,Runnable action){ready(call,action,()->{});}
  private void ready(PluginCall call,Runnable action,Runnable failed){
    if(getActivity()==null){failed.run();call.reject("Activity unavailable");return;}
    getActivity().runOnUiThread(()->{
      if(client==null){failed.run();call.reject("Billing unavailable");return;}
      if(client.isReady()){action.run();return;}
      if(connecting){failed.run();call.reject("Billing connecting; retry");return;}
      connecting=true;
      client.startConnection(new BillingClientStateListener(){
        @Override public void onBillingSetupFinished(BillingResult r){
          connecting=false;
          if(r.getResponseCode()==BillingClient.BillingResponseCode.OK)action.run();else{failed.run();call.reject("Billing unavailable");}
        }
        @Override public void onBillingServiceDisconnected(){connecting=false;}
      });
    });
  }
  private List<QueryProductDetailsParams.Product> products(Collection<String> ids){
    List<QueryProductDetailsParams.Product> out=new ArrayList<>();
    for(String id:ids)out.add(QueryProductDetailsParams.Product.newBuilder().setProductId(id).setProductType(typeFor(id)).build());
    return out;
  }
  private ProductDetails.OneTimePurchaseOfferDetails offer(ProductDetails d){
    // No arbitrary choice between promotions/rent options. Only a single straightforward purchase.
    List<ProductDetails.OneTimePurchaseOfferDetails> offers=d.getOneTimePurchaseOfferDetailsList();
    return offers!=null&&offers.size()==1?offers.get(0):null;
  }
  private ProductDetails.SubscriptionOfferDetails monthly(ProductDetails d){
    List<ProductDetails.SubscriptionOfferDetails> os=d.getSubscriptionOfferDetails();
    if(os==null)return null;
    ProductDetails.SubscriptionOfferDetails one=null;
    for(ProductDetails.SubscriptionOfferDetails o:os){
      if(!"monthly".equals(o.getBasePlanId())||o.getOfferId()!=null)continue;
      List<ProductDetails.PricingPhase> phases=o.getPricingPhases().getPricingPhaseList();
      if(phases.size()!=1||!"P1M".equals(phases.get(0).getBillingPeriod())||phases.get(0).getRecurrenceMode()!=ProductDetails.RecurrenceMode.INFINITE_RECURRING)continue;
      if(one!=null)return null;one=o;
    }
    return one;
  }
  @PluginMethod public void listProducts(PluginCall call){
    String build=mode();if("off".equals(build)){JSObject o=new JSObject();o.put("mode",build);o.put("checkoutEnabled",false);o.put("items",new JSArray());call.resolve(o);return;}
    ready(call,()->client.queryProductDetailsAsync(QueryProductDetailsParams.newBuilder().setProductList(products(IDS)).build(),(r,details)->{
      if(r.getResponseCode()!=BillingClient.BillingResponseCode.OK){call.reject("Products unavailable");return;}
      JSArray items=new JSArray();
      for(ProductDetails d:details.getProductDetailsList()){
        ProductDetails.OneTimePurchaseOfferDetails o=offer(d);
        if(IDS.contains(d.getProductId())&&o!=null){JSObject v=new JSObject();v.put("id",d.getProductId());v.put("price",o.getFormattedPrice());v.put("kind","inapp");items.put(v);}
      }
      client.queryProductDetailsAsync(QueryProductDetailsParams.newBuilder().setProductList(products(Collections.singleton(PREMIUM))).build(),(sr,sd)->{
        if(sr.getResponseCode()==BillingClient.BillingResponseCode.OK)for(ProductDetails d:sd.getProductDetailsList()){
          ProductDetails.SubscriptionOfferDetails o=monthly(d);
          if(PREMIUM.equals(d.getProductId())&&o!=null){
            JSObject v=new JSObject();v.put("id",d.getProductId());v.put("price",o.getPricingPhases().getPricingPhaseList().get(0).getFormattedPrice());v.put("kind","subs");v.put("blocked",ULTRA.equals(d.getProductId())&&!ULTRA_VOICE_VERIFIED);items.put(v);
          }
        }
        JSObject response=new JSObject();response.put("items",items);response.put("checkoutEnabled",true);response.put("mode",build);response.put("testOnly","license".equals(build));call.resolve(response);
      });
    }));
  }
  // Only the selected *build* mode may reach its exact pinned Worker route.
  // The WebView never grants currency or subscription and cannot enable a build flag.
  private boolean serverGate(String build,String product,String account,String token,boolean checkout){
    if(!mode().equals(build)||"off".equals(build)||!validAccount(account)||!validToken(token))return false;
    HttpsURLConnection c=null;
    try {
      c=(HttpsURLConnection)new URL(base(build)+(checkout?"/preflight":"/config")).openConnection();
      c.setInstanceFollowRedirects(false);c.setRequestMethod(checkout?"POST":"GET");
      c.setConnectTimeout(10000);c.setReadTimeout(10000);c.setRequestProperty("Authorization","Bearer "+token);
      c.setRequestProperty("Accept","application/json");
      if(checkout){c.setDoOutput(true);c.setRequestProperty("Content-Type","application/json");
        byte[] body=new JSONObject().put("productId",product).toString().getBytes(StandardCharsets.UTF_8);
        try(java.io.OutputStream out=c.getOutputStream()){out.write(body);}
      }
      if(c.getResponseCode()!=200)return false;
      ByteArrayOutputStream out=new ByteArrayOutputStream();
      try(InputStream in=c.getInputStream()){
        byte[] buf=new byte[1024];int n;while((n=in.read(buf))!=-1){if(out.size()+n>16384)return false;out.write(buf,0,n);}
      }
      JSONObject x=new JSONObject(new String(out.toByteArray(),StandardCharsets.UTF_8));
      return x.opt("testOnly") instanceof Boolean && x.getBoolean("testOnly")=="license".equals(build)
        && account.equals(x.optString("accountId"))
        && (!checkout||(Boolean.TRUE.equals(x.opt("checkoutEnabled"))&&product.equals(x.optString("productId"))));
    } catch(Exception ignored){return false;} finally{if(c!=null)c.disconnect();}
  }
  @PluginMethod public void invalidateSession(PluginCall call){
    epoch.incrementAndGet();checkoutAccount=null;checkoutEpoch=-1;call.resolve();
  }
  private void checkoutFailure(PluginCall call,String reason){checkoutBusy.set(false);checkoutAccount=null;checkoutEpoch=-1;call.reject(reason);}
  @PluginMethod public void launch(PluginCall call){
    String build=mode(),requested=call.getString("mode"),id=call.getString("productId"),account=call.getString("accountId");
    if("off".equals(build)||!build.equals(requested)){call.reject("Checkout disabled");return;}
    if(!known(id)||!validAccount(account)||ULTRA.equals(id)){call.reject("Invalid or unavailable purchase");return;}
    String login=call.getString("firebaseIdToken");
    boolean confirmed="license".equals(build)?Boolean.TRUE.equals(call.getBoolean("testCardConfirmed",false)):Boolean.TRUE.equals(call.getBoolean("livePurchaseConfirmed",false));
    if(!confirmed||!validToken(login)){call.reject("Checkout confirmation missing");return;}
    if(!checkoutBusy.compareAndSet(false,true)){call.reject("Purchase already in progress");return;}
    long generation=epoch.get();new Thread(()->{
      boolean allowed=serverGate(build,id,account,login,true);
      if(!allowed||getActivity()==null||epoch.get()!=generation){checkoutFailure(call,"Checkout not authorized");return;}
      launchAuthorized(call,id,account,generation);
    },"arena-billing-preflight").start();
  }
  private void launchAuthorized(PluginCall call,String id,String account,long generation){
    ready(call,()->client.queryProductDetailsAsync(QueryProductDetailsParams.newBuilder().setProductList(products(Collections.singleton(id))).build(),(r,details)->{
      if(epoch.get()!=generation||r.getResponseCode()!=BillingClient.BillingResponseCode.OK||details.getProductDetailsList().size()!=1){checkoutFailure(call,"Product unavailable");return;}
      ProductDetails d=details.getProductDetailsList().get(0);if(!id.equals(d.getProductId())){checkoutFailure(call,"Product unavailable");return;}
      String token;
      if(PREMIUM.equals(id)){ProductDetails.SubscriptionOfferDetails o=monthly(d);if(o==null){checkoutFailure(call,"Monthly plan unavailable");return;}token=o.getOfferToken();}
      else {ProductDetails.OneTimePurchaseOfferDetails o=offer(d);if(o==null){checkoutFailure(call,"Product unavailable");return;}token=o.getOfferToken();}
      if(getActivity()==null){checkoutFailure(call,"Activity unavailable");return;}
      getActivity().runOnUiThread(()->{
        if(epoch.get()!=generation){checkoutFailure(call,"Account changed");return;}
        BillingFlowParams.ProductDetailsParams.Builder dp=BillingFlowParams.ProductDetailsParams.newBuilder().setProductDetails(d);
        if(token!=null)dp.setOfferToken(token);checkoutAccount=account;checkoutEpoch=generation;
        BillingResult b=client.launchBillingFlow(getActivity(),BillingFlowParams.newBuilder().setProductDetailsParamsList(Collections.singletonList(dp.build())).setObfuscatedAccountId(account).build());
        if(b.getResponseCode()!=BillingClient.BillingResponseCode.OK){checkoutFailure(call,"Purchase not started");return;}call.resolve();
      });
    }),()->{checkoutBusy.set(false);checkoutAccount=null;checkoutEpoch=-1;});
  }
  private JSArray owned(List<Purchase> purchases,String account){
    JSArray a=new JSArray();if(!validAccount(account))return a;
    if(purchases!=null)for(Purchase p:purchases){
      if(p.getProducts().size()!=1||!known(p.getProducts().get(0)))continue;
      AccountIdentifiers owner=p.getAccountIdentifiers();if(owner==null||!account.equals(owner.getObfuscatedAccountId()))continue;
      int state=p.getPurchaseState();if(state!=Purchase.PurchaseState.PURCHASED&&state!=Purchase.PurchaseState.PENDING)continue;
      JSObject o=new JSObject();o.put("productId",p.getProducts().get(0));o.put("kind",PREMIUM.equals(p.getProducts().get(0))?"subs":"inapp");
      o.put("state",state==Purchase.PurchaseState.PURCHASED?"purchased":"pending");
      if(state==Purchase.PurchaseState.PURCHASED)o.put("purchaseToken",p.getPurchaseToken());a.put(o);
    }return a;
  }
  @PluginMethod public void sync(PluginCall call){
    String build=mode(),account=call.getString("accountId"),login=call.getString("firebaseIdToken");
    if("off".equals(build)||!build.equals(call.getString("mode"))||!validAccount(account)||!validToken(login)){call.reject("Billing unavailable");return;}
    if(!syncBusy.compareAndSet(false,true)){call.reject("Sync already running");return;}long generation=epoch.get();
    new Thread(()->{
      if(!serverGate(build,null,account,login,false)||epoch.get()!=generation||getActivity()==null){syncBusy.set(false);call.reject("Restore not authorized");return;}
      ready(call,()->client.queryPurchasesAsync(QueryPurchasesParams.newBuilder().setProductType(BillingClient.ProductType.INAPP).build(),(r,p)->{
        if(r.getResponseCode()!=BillingClient.BillingResponseCode.OK||epoch.get()!=generation){syncBusy.set(false);call.reject("Purchases unavailable");return;}
        client.queryPurchasesAsync(QueryPurchasesParams.newBuilder().setProductType(BillingClient.ProductType.SUBS).build(),(sr,sp)->{
          syncBusy.set(false);
          if(sr.getResponseCode()!=BillingClient.BillingResponseCode.OK||epoch.get()!=generation){call.reject("Subscriptions unavailable");return;}
          List<Purchase> all=new ArrayList<>(p);all.addAll(sp);JSObject o=new JSObject();o.put("mode",build);o.put("accountId",account);o.put("purchases",owned(all,account));call.resolve(o);
        });
      }),()->syncBusy.set(false));
    },"arena-billing-restore").start();
  }
  @Override public void onPurchasesUpdated(BillingResult r,List<Purchase> p){
    String account=checkoutAccount;long generation=checkoutEpoch;checkoutBusy.set(false);checkoutAccount=null;checkoutEpoch=-1;
    if(account==null||generation!=epoch.get())return;
    JSObject o=new JSObject();o.put("mode",mode());o.put("accountId",account);o.put("code",r.getResponseCode());o.put("purchases",owned(p,account));notifyListeners("purchasesUpdated",o,false);
  }
  @Override protected void handleOnDestroy(){epoch.incrementAndGet();checkoutAccount=null;checkoutEpoch=-1;checkoutBusy.set(false);syncBusy.set(false);if(client!=null)client.endConnection();super.handleOnDestroy();}
}
