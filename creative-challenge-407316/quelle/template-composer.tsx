import {useEffect,useRef,useState} from "react";
import {shareOrDownload} from "./store";

export type TemplateStyle="serif"|"handwritten"|"modern";
export type TemplateColor="creme"|"grau"|"braun"|"gruen"|"foto";
export type DesignChoice={style:TemplateStyle;color:TemplateColor;handle:string};
export const defaultDesign:DesignChoice={style:"serif",color:"creme",handle:""};
const W=1080,H=1350;
const palettes:Record<TemplateColor,{bg:string;fg:string;name:string}>={creme:{bg:"#FDFBF7",fg:"#242422",name:"Hell"},grau:{bg:"#404441",fg:"#F6F2E7",name:"Grau"},braun:{bg:"#694F3E",fg:"#F6F2E7",name:"Braun"},gruen:{bg:"#294232",fg:"#F6F2E7",name:"Grün"},foto:{bg:"#F6F2E7",fg:"#202420",name:"Foto mit Schleier"}};
const layouts:Record<TemplateStyle,{name:string;web:string;ppt:string;weight:string;start:number;middle:number;end:number}>={serif:{name:"Klassisch",web:"WM Lora",ppt:"Lora",weight:"700",start:112,middle:90,end:108},handwritten:{name:"Handschrift",web:"WM Caveat",ppt:"Caveat",weight:"400",start:142,middle:115,end:139},modern:{name:"Modern",web:"WM Montserrat",ppt:"Montserrat",weight:"400",start:112,middle:91,end:106}};
const validStyle=(s:unknown):s is TemplateStyle=>typeof s==="string"&&s in layouts;
const validColor=(s:unknown):s is TemplateColor=>typeof s==="string"&&s in palettes;
export function safeDesign(d?:Partial<DesignChoice>):DesignChoice{return {style:validStyle(d?.style)?d.style:"serif",color:validColor(d?.color)?d.color:"creme",handle:typeof d?.handle==="string"?d.handle.slice(0,40):""}}
function wrap(ctx:CanvasRenderingContext2D,text:string,width:number){
 const lines:string[]=[];
 for(const p of text.split("\n")){
  let current="";
  for(const word of p.split(/\s+/).filter(Boolean)){
   if(ctx.measureText(word).width>width){
    if(current){lines.push(current);current=""}
    let part="";
    for(const ch of word){if(part&&ctx.measureText(part+ch).width>width){lines.push(part);part=ch}else part+=ch}
    current=part;continue;
   }
   const next=current?current+" "+word:word;
   if(current&&ctx.measureText(next).width>width){lines.push(current);current=word}else current=next;
  }
  lines.push(current);
 }
 return lines;
}
type Box={x:number;y:number;w:number;h:number;size:number;lines:string[];align:"left"|"center";leading:number};
function getBox(ctx:CanvasRenderingContext2D,text:string,i:number,count:number,style:TemplateStyle):Box{
 const f=layouts[style],first=i===0,last=i===count-1;
 const x=style==="serif"?112:100,w=W-2*x;
 const start=style==="serif"?230:style==="handwritten"?435:135;
 const maxH=style==="serif"?810:style==="handwritten"?660:980;
 let size=first?f.start:last?f.end:f.middle,lines:string[]=[];
 for(;size>=25;size-=2){ctx.font=f.weight+" "+size+"px '"+f.web+"'"; lines=wrap(ctx,text,w);if(lines.length*size*1.25<=maxH)break;}
 const leading=size*1.25,h=lines.length*leading;
 const y=style==="serif"?(H-h)/2:style==="handwritten"?Math.max(start,1110-h):start;
 return {x,y,w,h,size,lines,align:style==="serif"?"center":"left",leading};
}
function loadImage(data:string):Promise<HTMLImageElement>{return new Promise((resolve,reject)=>{const image=new Image();image.onload=()=>resolve(image);image.onerror=reject;image.src=data})}
async function readyFonts(){await Promise.all(Object.values(layouts).map(x=>document.fonts.load(x.weight+" 100px '"+x.web+"'")));await document.fonts.ready;}
function displayText(text:string,i:number,count:number){return text.trim()|| (i===0?"Hier steht dein Hook":i===count-1?"Hier steht deine Auflösung":"Ein Gedanke pro Slide")}
function draw(canvas:HTMLCanvasElement,d:DesignChoice,text:string,i:number,count:number,photo:HTMLImageElement|null){
 canvas.width=W;canvas.height=H;
 const ctx=canvas.getContext("2d");if(!ctx)throw new Error("Bildexport nicht verfügbar");
 const p=palettes[d.color],f=layouts[d.style];
 ctx.fillStyle=p.bg;ctx.fillRect(0,0,W,H);
 if(d.color==="foto"&&photo){ctx.drawImage(photo,0,0,W,H);ctx.fillStyle="rgba(246,242,231,.48)";ctx.fillRect(0,0,W,H)}
 ctx.fillStyle=p.fg;const box=getBox(ctx,text,i,count,d.style);ctx.font=f.weight+" "+box.size+"px '"+f.web+"'";
 ctx.textBaseline="middle";ctx.textAlign=box.align;const x=box.align==="center"?W/2:box.x;
 box.lines.forEach((s,j)=>ctx.fillText(s,x,box.y+box.leading*(j+.5)));
 const top=d.style==="modern"?false:i!==count-1;
 const meta=i===0||i===count-1?(d.handle.trim()?(d.handle.trim().startsWith("@")?d.handle.trim():"@"+d.handle.trim()):"@deinaccount"):String(i+1);
 ctx.font="400 30px 'WM Montserrat'";ctx.textAlign=d.style==="serif"?"center":"left";ctx.fillText(meta,d.style==="serif"?W/2:100,top?112:1235);
 return {box,meta,top};
}
const png=(canvas:HTMLCanvasElement)=>new Promise<Blob>((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(new Error("Bild konnte nicht erstellt werden")),"image/png"));

export function TemplateChoices({design,onChange}:{design:DesignChoice;onChange:(d:DesignChoice)=>void}){
 return <div className="template-picker"><h3>1. Fertige Vorlage auswählen</h3><div className="fixed-layouts">{(Object.keys(layouts) as TemplateStyle[]).map((style)=><button type="button" className={"layout-option "+(design.style===style?"selected":"")} key={style} aria-pressed={design.style===style} onClick={()=>onChange({...design,style})}><div className={"layout-thumb "+style}><span className="layout-handle">@deinaccount</span><strong>Hier steht<br/>dein Hook</strong></div><b>{layouts[style].name}</b><small>{design.style===style?"Ausgewählt":"Vorlage wählen"}</small></button>)}</div><h3>2. Farbe auswählen</h3><div className="preset-colors">{(Object.keys(palettes) as TemplateColor[]).map(c=><button type="button" className={"preset-color "+(design.color===c?"selected":"")} aria-pressed={design.color===c} key={c} onClick={()=>onChange({...design,color:c})}><span style={{background:palettes[c].bg,color:palettes[c].fg}}>{c==="foto"?"◫":"Aa"}</span>{palettes[c].name}</button>)}</div><label htmlFor="design-handle">Dein Instagram-Name</label><input id="design-handle" placeholder="@deinaccount" value={design.handle} maxLength={40} onChange={e=>onChange({...design,handle:e.target.value})}/></div>
}

export default function TemplateComposer({design,slides,index,onIndex,photos,onPhoto}:{design:DesignChoice;slides:string[];index:number;onIndex:(i:number)=>void;photos:string[];onPhoto:(i:number,data:string)=>void}){
 const ref=useRef<HTMLCanvasElement|null>(null);
 const [status,setStatus]=useState(""),[busy,setBusy]=useState(false),[ready,setReady]=useState(false);
 const complete=slides.every(s=>s.trim());
 // Slides ohne eigenes Foto bekommen das erste vorhandene.
 const photoFor=(i:number)=>photos[i]||photos.find(Boolean)||"",photo=photoFor(index);
 const photoImage=(i:number)=>design.color==="foto"&&photoFor(i)?loadImage(photoFor(i)):Promise.resolve(null);
 const photoMissing=design.color==="foto"&&!photo;
 useEffect(()=>{let active=true;setReady(false);(async()=>{try{await readyFonts();const img=await photoImage(index);if(active&&ref.current){draw(ref.current,design,displayText(slides[index]||"",index,slides.length),index,slides.length,img);setReady(true)}}catch{if(active)setStatus("Die Vorschau konnte nicht geladen werden. Bitte erneut versuchen.")}})();return()=>{active=false}},[design,slides,index,photo]);
 async function choosePhoto(file?:File){if(!file)return;if(!file.type.startsWith("image/")){setStatus("Bitte eine Bilddatei auswählen.");return;}try{const url=URL.createObjectURL(file);let image;try{image=await loadImage(url)}finally{URL.revokeObjectURL(url)}const c=document.createElement("canvas");c.width=W;c.height=H;const ctx=c.getContext("2d")!;const scale=Math.max(W/image.width,H/image.height);ctx.drawImage(image,(W-image.width*scale)/2,(H-image.height*scale)/2,image.width*scale,image.height*scale);onPhoto(index,c.toDataURL("image/jpeg",.92));setStatus("Foto auf Slide "+(index+1)+" eingesetzt. Der Schleier liegt automatisch darüber.");}catch{setStatus("Dieses Bild konnte nicht geöffnet werden. Versuche ein JPG oder PNG.")}}
 async function run(kind:"one"|"all"){
  if(busy)return;setBusy(true);setStatus("");
  try{
   await readyFonts();const c=document.createElement("canvas"),files:File[]=[];
   for(const i of kind==="one"?[index]:slides.map((_,i)=>i)){draw(c,design,slides[i],i,slides.length,await photoImage(i));files.push(new File([await png(c)],"Karussell_"+String(i+1).padStart(2,"0")+".png",{type:"image/png"}));}
   const r=await shareOrDownload(files,async()=>{const {default:JSZip}=await import("jszip");const zip=new JSZip();for(const f of files)zip.file(f.name,await f.arrayBuffer());return new File([await zip.generateAsync({type:"blob"})],"WALDMOMENTE_Karussell.zip",{type:"application/zip"});});
   if(r==="saved")setStatus(kind==="one"?"Das Bild liegt in deinen Downloads.":"Alle Bilder liegen nummeriert in einer ZIP-Datei in deinen Downloads.");
  }catch(e){setStatus("Speichern hat nicht geklappt. Bitte erneut versuchen. "+(e instanceof Error?e.message:""))}finally{setBusy(false)}
 }
 return <div className="composer-preview">
 <h3>Dein fertiges Karussell</h3><p className="small-text">Die Texte sitzen bereits an der richtigen Stelle. Tippe auf die Seitenzahlen, um durchzublättern.</p>
 {design.color==="foto"&&<div className="photo-pick"><label htmlFor="design-photo">Eigenes Foto für Slide {index+1}</label><input id="design-photo" type="file" accept="image/*" key={index} onChange={e=>choosePhoto(e.target.files?.[0])}/>{photos[index]&&<button className="btn outline small" onClick={()=>onPhoto(index,"")}>Foto entfernen</button>}<small>Slides ohne eigenes Foto bekommen dein erstes. Fotos werden nicht gespeichert. Setze sie ein, wenn du dein Karussell fertig machst, und speichere danach gleich die Bilder.</small></div>}
 <canvas ref={ref} className="finished-slide" width={W} height={H} role="img" aria-label={"Vorschau Slide "+(index+1)+": "+displayText(slides[index]||"",index,slides.length)}/>
 <div className="demo-dots">{slides.map((_,i)=><button className={index===i?"active":""} key={i} aria-label={"Vorschau Slide "+(i+1)} onClick={()=>onIndex(i)}>{i+1}</button>)}</div>
 <div className="export-box"><strong>{slides.filter(s=>s.trim()).length} von {slides.length} Slides ausgefüllt</strong>{!complete&&<small>Fülle alle Texte aus, um die ganze Serie zu speichern.</small>}{photoMissing&&<small>Lade ein Foto hoch, um den Schleier zu verwenden.</small>}
 <button type="button" className="btn" disabled={busy||!complete||photoMissing||!ready} onClick={()=>run("all")}>{busy?"Wird gespeichert …":"Alle Slides als Bilder speichern"}</button>
 <button type="button" className="btn outline" disabled={busy||!slides[index]?.trim()||photoMissing||!ready} onClick={()=>run("one")}>Nur diesen Slide speichern</button>
 <small>Leg danach bei Instagram einen neuen Beitrag an und wähle die Bilder in der richtigen Reihenfolge aus.</small>
 {status&&<p role="status" className="save-info">{status}</p>}</div>
 </div>
}
