(() => {
const API=window.BrowserOBS, root=document.getElementById("output-canvas");
let state=API.loadState(), urls=new Map();
function render(){
 root.innerHTML="";const stage=document.createElement("div");stage.className="output-stage";
 if(!state.items.length){const empty=document.createElement("div");empty.className="output-empty";empty.innerHTML='Browser OBS<br><small>Controlタブから素材を追加してください</small>';root.append(empty);return;}
 state.items.forEach(item=>{if(!item.visible)return;const el=document.createElement("div");el.className="output-item";el.style.left=(item.x/1920*100)+"%";el.style.top=(item.y/1080*100)+"%";el.style.width=(item.w/1920*100)+"%";el.style.height=(item.h/1080*100)+"%";el.style.opacity=item.opacity;
 if(item.type==="text"){const t=document.createElement("div");t.className="item-text";t.textContent=item.text;t.style.color=item.color;t.style.fontSize=(item.fontSize/1080*100)+"cqh";el.append(t);}
 if(item.type==="image"){const img=document.createElement("img");img.alt=item.name;img.src=urls.get(item.assetId)||"";el.append(img);}
 stage.append(el);});
 stage.style.containerType="size";root.append(stage);
}
if(API.channel){API.channel.onmessage=e=>{const d=e.data;if(d?.type==="STATE"){state=d.state;render();}if(d?.type==="ASSET"){const old=urls.get(d.id);if(old)URL.revokeObjectURL(old);urls.set(d.id,URL.createObjectURL(d.blob));render();}};API.channel.postMessage({type:"OUTPUT_READY"});}
document.getElementById("fullscreen").onclick=()=>{if(!document.fullscreenElement)document.documentElement.requestFullscreen?.();else document.exitFullscreen?.();};
render();
})();