(() => {
  const CHANNEL = "browser-obs-mvp-v1";
  const DB_NAME = "browser-obs-mvp";
  const STORE = "assets";
  const channel = ("BroadcastChannel" in window) ? new BroadcastChannel(CHANNEL) : null;
  let dbPromise;
  function db() {
    if (!("indexedDB" in window)) return Promise.reject(new Error("IndexedDB unavailable"));
    if (!dbPromise) dbPromise = new Promise((resolve,reject)=>{
      const req=indexedDB.open(DB_NAME,1);
      req.onupgradeneeded=()=>req.result.createObjectStore(STORE);
      req.onsuccess=()=>resolve(req.result); req.onerror=()=>reject(req.error);
    });
    return dbPromise;
  }
  async function putAsset(id, blob) {
    const d=await db(); return new Promise((resolve,reject)=>{
      const tx=d.transaction(STORE,"readwrite"); tx.objectStore(STORE).put(blob,id);
      tx.oncomplete=resolve; tx.onerror=()=>reject(tx.error);
    });
  }
  async function getAsset(id) {
    const d=await db(); return new Promise((resolve,reject)=>{
      const req=d.transaction(STORE).objectStore(STORE).get(id);
      req.onsuccess=()=>resolve(req.result); req.onerror=()=>reject(req.error);
    });
  }
  const storageKey="browser-obs-state-v1";
  function defaultState(){return {version:1,items:[],selectedId:null};}
  function loadState(){try{return JSON.parse(localStorage.getItem(storageKey))||defaultState();}catch{return defaultState();}}
  function saveState(state){localStorage.setItem(storageKey,JSON.stringify(state));}
  function sendState(state){saveState(state); if(channel) channel.postMessage({type:"STATE",state});}
  function sendAsset(id,blob){if(channel) channel.postMessage({type:"ASSET",id,blob});}
  window.BrowserOBS={channel,loadState,saveState,sendState,putAsset,getAsset,sendAsset};
})();
