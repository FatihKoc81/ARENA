/* Local rendering quality. Never changes DOM layout, controls, game state, networking or account data. */
(function(w){'use strict';
 const key='arena_render_quality_v1',levels=['low','medium','high'];
 let fallback='low';
 function get(){try{const v=w.localStorage.getItem(key);return levels.includes(v)?v:fallback;}catch(_){return fallback;}}
 function set(v){if(!levels.includes(v))return false;fallback=v;try{w.localStorage.setItem(key,v);}catch(_){}try{w.dispatchEvent(new CustomEvent('arena:render-quality',{detail:v}));}catch(_){}return true;}
 function dpr(cap){const native=Math.max(.5,Number(w.devicePixelRatio)||1),quality=get(),limit=quality==='low'?1:quality==='medium'?1.5:Infinity;return Math.min(Math.max(.5,Number(cap)||1),native,limit);}
 function pixelScale(original){return get()==='low'?1:get()==='medium'?Math.min(2,original):original;}
 function fixedScale(original){return get()==='low'?1:original;}
 function tile(original){return get()==='low'?Math.max(12,Math.round(original*.6)):get()==='medium'?Math.round(original*.8):original;}
 w.ArenaRenderQuality=Object.freeze({get,set,dpr,pixelScale,fixedScale,tile});
})(window);
