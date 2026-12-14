(() => {
const API=window.BrowserOBS, canvas=document.getElementById("editor-canvas");
let state=API.loadState(), selected=state.selectedId, history=[], future=[], drag=null;
const $=id=>document.getElementById(id);
const uid=()=> "item_"+Math.random().toString(36).slice(2,10);
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
function snapshot(){history.push(JSON.stringify(state));if(history.length>60)history.shift();future=[];}
function commit(){state.selectedId=selected;API.sendState(state);render();}
function select(id){selected=id;state.selectedId=id;render();}
function addText(){snapshot();const item={id:uid(),type:"text",name:"テキスト",text:"テキストを入力",x:180,y:150,w:500,h:100,color:"#ffffff",fontSize:64,opacity:1,visible:true};state.items.push(item);selected=item.id;commit();}
function render(){
 canvas.innerHTML="";
 if(!state.items.length){const e=document.createElement("div");e.className="empty-hint";e.textContent="素材を追加して配信画面を作成";canvas.append(e);}
 state.items.forEach(item=>{
  if(!item.visible)return;
  const el=document.createElement("div");el.className="canvas-item"+(item.id===selected?" selected":"");el.dataset.id=item.id;
  el.style.left=(item.x/1920*100)+"%";el.style.top=(item.y/1080*100)+"%";el.style.width=(item.w/1920*100)+"%";el.style.height=(item.h/1080*100)+"%";el.style.opacity=item.opacity;
  if(item.type==="text"){const t=document.createElement("div");t.className="item-text";t.textContent=item.text;t.style.color=item.color;t.style.fontSize=`${item.fontSize/1080*100}cqh`;el.append(t);}
  if(item.type==="image"){const img=document.createElement("img");img.alt=item.name;img.src=item.objectUrl||"";el.append(img);}
  if(item.id===selected){const h=document.createElement("span");h.className="handle br";h.dataset.resize="br";el.append(h);}
  el.addEventListener("pointerdown",startDrag);canvas.append(el);
 });
 canvas.style.containerType="size";
 renderLayers();renderProperties();
}
function renderLayers(){
 const list=$("layer-list");list.innerHTML="";
 if(!state.items.length){list.innerHTML='<div class="muted">素材はまだありません</div>';return;}
 [...state.items].reverse().forEach(item=>{
  const row=document.createElement("div");row.className="layer-row"+(item.id===selected?" active":"");
  const name=document.createElement("span");name.className="layer-name";name.textContent=item.name;name.onclick=()=>select(item.id);
  const vis=document.createElement("button");vis.textContent=item.visible?"◉":"○";vis.title="表示切替";vis.onclick=()=>{snapshot();item.visible=!item.visible;commit();};
  row.append(name,vis);list.append(row);
 });
}
function renderProperties(){
 const item=state.items.find(x=>x.id===selected);$("properties").classList.toggle("hidden",!item);$("properties-empty").classList.toggle("hidden",!!item);$("selection-label").textContent=item?item.name:"未選択";
 if(!item)return;
 $("prop-name").value=item.name;$("prop-text").value=item.text||"";$("prop-color").value=item.color||"#ffffff";$("prop-font").value=item.fontSize||64;$("prop-opacity").value=item.opacity;
 $("prop-x").value=Math.round(item.x);$("prop-y").value=Math.round(item.y);$("prop-w").value=Math.round(item.w);$("prop-h").value=Math.round(item.h);$("prop-visible").checked=item.visible;
 ["prop-text","prop-color","prop-font","prop-opacity","prop-x","prop-y","prop-w","prop-h","prop-name"].forEach(id=>$(id).disabled=false);
 $("prop-text").parentElement.style.display=item.type==="text"?"block":"none";
 $("prop-color").parentElement.style.display=item.type==="text"?"block":"none";
 $("prop-font").parentElement.style.display=item.type==="text"?"block":"none";
}
function bind(id,field,convert=v=>v){$(id).addEventListener("change",()=>{const item=state.items.find(x=>x.id===selected);if(!item)return;snapshot();item[field]=convert($(id).value);commit();});}
bind("prop-name","name");bind("prop-text","text");bind("prop-color","color");bind("prop-font","fontSize",Number);bind("prop-opacity","opacity",Number);
bind("prop-x","x",Number);bind("prop-y","y",Number);bind("prop-w","w",Number);bind("prop-h","h",Number);
$("prop-visible").onchange=()=>{const item=state.items.find(x=>x.id===selected);if(item){snapshot();item.visible=$("prop-visible").checked;commit();}};
function startDrag(e){
 const id=e.currentTarget.dataset.id;select(id);const item=state.items.find(x=>x.id===id);const rect=canvas.getBoundingClientRect();const scaleX=1920/rect.width,scaleY=1080/rect.height;
 const resizing=e.target.dataset.resize==="br";snapshot();drag={id,startX:e.clientX,startY:e.clientY,x:item.x,y:item.y,w:item.w,h:item.h,scaleX,scaleY,resizing};canvas.setPointerCapture(e.pointerId);e.preventDefault();
}
canvas.addEventListener("pointermove",e=>{if(!drag)return;const item=state.items.find(x=>x.id===drag.id);const dx=(e.clientX-drag.startX)*drag.scaleX,dy=(e.clientY-drag.startY)*drag.scaleY;if(drag.resizing){item.w=clamp(drag.w+dx,20,1920);item.h=clamp(drag.h+dy,20,1080);}else{item.x=clamp(drag.x+dx,-1920,1920);item.y=clamp(drag.y+dy,-1080,1080);}API.sendState(state);render();});
window.addEventListener("pointerup",()=>{if(drag){drag=null;commit();}});
$("add-text").onclick=addText;
$("image-file").onchange=async e=>{const file=e.target.files[0];if(!file)return;const id=uid();try{await API.putAsset(id,file);const url=URL.createObjectURL(file);snapshot();state.items.push({id,type:"image",name:file.name,text:"",assetId:id,objectUrl:url,x:300,y:180,w:640,h:360,opacity:1,visible:true});selected=id;commit();API.sendAsset(id,file);}catch(err){alert("画像を保存できませんでした: "+err.message);}e.target.value="";};
$("delete-item").onclick=()=>{if(!selected)return;snapshot();state.items=state.items.filter(x=>x.id!==selected);selected=null;commit();};
$("move-up").onclick=()=>moveLayer(1);$("move-down").onclick=()=>moveLayer(-1);
function moveLayer(dir){const i=state.items.findIndex(x=>x.id===selected);if(i<0)return;snapshot();const j=clamp(i+dir,0,state.items.length-1);[state.items[i],state.items[j]]=[state.items[j],state.items[i]];commit();}
$("undo").onclick=()=>{if(!history.length)return;future.push(JSON.stringify(state));state=JSON.parse(history.pop());selected=state.selectedId;commit();};
$("redo").onclick=()=>{if(!future.length)return;history.push(JSON.stringify(state));state=JSON.parse(future.pop());selected=state.selectedId;commit();};
$("open-output").onclick=()=>window.open("output.html","browserObsOutput");
$("save-json").onclick=()=>{const blob=new Blob([JSON.stringify(state,null,2)],{type:"application/json"});const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="browser-obs-layout.json";a.click();URL.revokeObjectURL(a.href);};
$("load-json").onchange=async e=>{const f=e.target.files[0];if(!f)return;try{const parsed=JSON.parse(await f.text());if(!Array.isArray(parsed.items))throw Error("形式が違います");snapshot();state=parsed;selected=state.selectedId||null;commit();}catch(err){alert("読み込み失敗: "+err.message);}e.target.value="";};
window.addEventListener("keydown",e=>{if(["INPUT","TEXTAREA"].includes(document.activeElement.tagName))return;if(e.key==="Delete"||e.key==="Backspace")$("delete-item").click();if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="z"){$("undo").click();e.preventDefault();}if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="y"){$("redo").click();e.preventDefault();}});
const status=$("connection");
if(API.channel){
 API.channel.onmessage=async e=>{
  if(e.data?.type==="HELLO" || e.data?.type==="OUTPUT_READY"){
   if(e.data.type==="OUTPUT_READY"){status.textContent="Output接続済み";status.classList.add("connected");}
   API.channel.postMessage({type:"STATE",state});
   for(const item of state.items){if(item.assetId){const blob=await API.getAsset(item.assetId).catch(()=>null);if(blob)API.sendAsset(item.assetId,blob);}}
  }
 };
}else status.textContent="BroadcastChannel非対応";
render();
})();