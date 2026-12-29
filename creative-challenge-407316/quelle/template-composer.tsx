import {useEffect,useRef,useState} from "react";
import {shareOrDownload} from "./store";

export type TemplateStyle="serif"|"handwritten"|"modern";
export type TemplateColor="creme"|"grau"|"braun"|"gruen"|"foto";
export type Veil="hell"|"gruen"|"grau"|"braun";
export type Ink="creme"|"gold"|"gruen"|"schwarz";
export type Weight="duenn"|"mittel"|"dick";
/** ink und weight bleiben leer, bis sie jemand einstellt. Dann gilt, was zu Hintergrund und Vorlage passt. */
export type DesignChoice={style:TemplateStyle;color:TemplateColor;handle:string;veil:Veil;strength:number;ink:Ink|null;weight:Weight|null};
export const defaultDesign:DesignChoice={style:"serif",color:"creme",handle:"",veil:"gruen",strength:55,ink:null,weight:null};
export const veils:Record<Veil,{hex:string;name:string;desc:string}>={hell:{hex:"#F6F2E7",name:"Hell",desc:"Für dunkle Schrift und helle Fotos."},gruen:{hex:"#1E2E24",name:"Grün",desc:"Tief und ruhig, mit heller Schrift."},grau:{hex:"#343836",name:"Grau",desc:"Klar und sachlich, mit heller Schrift."},braun:{hex:"#4F3829",name:"Braun",desc:"Warm und erdig, mit heller Schrift."}};
const inks:Record<Ink,{hex:string;name:string}>={creme:{hex:"#F6F2E7",name:"Creme"},gold:{hex:"#D9BE85",name:"Gold"},gruen:{hex:"#1E3A2B",name:"Waldgrün"},schwarz:{hex:"#1F1F1D",name:"Schwarz"}};
const weightNames:Record<Weight,string>={duenn:"Dünn",mittel:"Mittel",dick:"Dick"};
const W=1080,H=1350;
const palettes:Record<TemplateColor,{bg:string;name:string}>={creme:{bg:"#FDFBF7",name:"Hell"},gruen:{bg:"#294232",name:"Grün"},grau:{bg:"#404441",name:"Grau"},braun:{bg:"#694F3E",name:"Braun"},foto:{bg:"#294232",name:"Mein Foto"}};
const layouts:Record<TemplateStyle,{name:string;web:string;weights:Record<Weight,number>;standard:Weight;start:number;middle:number;end:number}>={serif:{name:"Klassisch",web:"WM Lora",weights:{duenn:400,mittel:550,dick:700},standard:"dick",start:112,middle:90,end:108},handwritten:{name:"Handschrift",web:"WM Caveat",weights:{duenn:400,mittel:550,dick:700},standard:"duenn",start:142,middle:115,end:139},modern:{name:"Modern",web:"WM Montserrat",weights:{duenn:300,mittel:400,dick:700},standard:"mittel",start:112,middle:91,end:106}};
export const weightOf=(d:DesignChoice)=>d.weight||layouts[d.style].standard;
const cssWeight=(d:DesignChoice)=>String(layouts[d.style].weights[weightOf(d)]);
export const inkOf=(d:DesignChoice):Ink=>d.ink||((d.color==="foto"?d.veil==="hell":d.color==="creme")?"schwarz":"creme");
const rgb=(hex:string)=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
const lum=(c:number[])=>{const [r,g,b]=c.map(v=>{const x=v/255;return x<=.03928?x/12.92:((x+.055)/1.055)**2.4});return .2126*r+.7152*g+.0722*b};
/** Schätzung: Beim Foto wird ein mittelhelles Motiv unter dem Schleier angenommen. */
function hardToRead(d:DesignChoice){const a=d.strength/100,bg=d.color==="foto"?rgb(veils[d.veil].hex).map(v=>v*a+128*(1-a)):rgb(palettes[d.color].bg);const x=lum(bg),y=lum(rgb(inks[inkOf(d)].hex));return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)<3;}
const validStyle=(s:unknown):s is TemplateStyle=>typeof s==="string"&&s in layouts;
const validColor=(s:unknown):s is TemplateColor=>typeof s==="string"&&s in palettes;
const pick=<T extends string>(v:unknown,from:Record<T,unknown>):T|null=>typeof v==="string"&&Object.hasOwn(from,v)?v as T:null;
export function safeDesign(d?:Partial<DesignChoice>):DesignChoice{const n=Number(d?.strength);return {style:validStyle(d?.style)?d.style:"serif",color:validColor(d?.color)?d.color:"creme",handle:typeof d?.handle==="string"?d.handle.slice(0,40):"",veil:pick(d?.veil,veils)||"gruen",strength:Number.isFinite(n)?Math.min(90,Math.max(0,n)):55,ink:pick(d?.ink,inks),weight:pick(d?.weight,weightNames)}}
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
function getBox(ctx:CanvasRenderingContext2D,text:string,i:number,count:number,d:DesignChoice):Box{
 const style=d.style,f=layouts[style],first=i===0,last=i===count-1;
 const x=style==="serif"?112:100,w=W-2*x;
 const start=style==="serif"?230:style==="handwritten"?435:135;
 const maxH=style==="serif"?810:style==="handwritten"?660:980;
 let size=first?f.start:last?f.end:f.middle,lines:string[]=[];
 for(;size>=25;size-=2){ctx.font=cssWeight(d)+" "+size+"px '"+f.web+"'"; lines=wrap(ctx,text,w);if(lines.length*size*1.25<=maxH)break;}
 const leading=size*1.25,h=lines.length*leading;
 const y=style==="serif"?(H-h)/2:style==="handwritten"?Math.max(start,1110-h):start;
 return {x,y,w,h,size,lines,align:style==="serif"?"center":"left",leading};
}
function loadImage(data:string):Promise<HTMLImageElement>{return new Promise((resolve,reject)=>{const image=new Image();image.onload=()=>resolve(image);image.onerror=reject;image.src=data})}
async function readyFonts(d:DesignChoice){await Promise.all([document.fonts.load(cssWeight(d)+" 100px '"+layouts[d.style].web+"'"),document.fonts.load("400 30px 'WM Montserrat'")]);}
function displayText(text:string,i:number,count:number){return text.trim()|| (i===0?"Hier steht dein Hook":i===count-1?"Hier steht deine Auflösung":"Ein Gedanke pro Slide")}
function draw(canvas:HTMLCanvasElement,d:DesignChoice,text:string,i:number,count:number,photo:HTMLImageElement|null){
 canvas.width=W;canvas.height=H;
 const ctx=canvas.getContext("2d");if(!ctx)throw new Error("Bildexport nicht verfügbar");
 const p=palettes[d.color],f=layouts[d.style];
 ctx.fillStyle=p.bg;ctx.fillRect(0,0,W,H);
 if(d.color==="foto"&&photo){ctx.drawImage(photo,0,0,W,H);ctx.globalAlpha=d.strength/100;ctx.fillStyle=veils[d.veil].hex;ctx.fillRect(0,0,W,H);ctx.globalAlpha=1}
 ctx.fillStyle=inks[inkOf(d)].hex;const box=getBox(ctx,text,i,count,d);ctx.font=cssWeight(d)+" "+box.size+"px '"+f.web+"'";
 ctx.textBaseline="middle";ctx.textAlign=box.align;const x=box.align==="center"?W/2:box.x;
 box.lines.forEach((s,j)=>ctx.fillText(s,x,box.y+box.leading*(j+.5)));
 const top=d.style==="modern"?false:i!==count-1;
 const meta=i===0||i===count-1?(d.handle.trim()?(d.handle.trim().startsWith("@")?d.handle.trim():"@"+d.handle.trim()):"@deinaccount"):String(i+1);
 ctx.font="400 30px 'WM Montserrat'";ctx.textAlign=d.style==="serif"?"center":"left";ctx.fillText(meta,d.style==="serif"?W/2:100,top?112:1235);
}
const png=(canvas:HTMLCanvasElement)=>new Promise<Blob>((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(new Error("Bild konnte nicht erstellt werden")),"image/png"));

type Change=(d:DesignChoice)=>void;
export function LayoutChoice({design,onChange}:{design:DesignChoice;onChange:Change}){
 return <div className="fixed-layouts">{(Object.keys(layouts) as TemplateStyle[]).map(style=><button type="button" className={"layout-option "+(design.style===style?"selected":"")} key={style} aria-pressed={design.style===style} onClick={()=>onChange({...design,style})}><div className={"layout-thumb "+style}><span className="layout-handle">@deinaccount</span><strong>Hier steht<br/>dein Hook</strong></div><b>{layouts[style].name}</b></button>)}</div>
}
export function BackgroundChoice({design,onChange}:{design:DesignChoice;onChange:Change}){
 return <><div className="swatches">{(Object.keys(palettes) as TemplateColor[]).map(c=><button type="button" className="swatch" aria-pressed={design.color===c} key={c} onClick={()=>onChange({...design,color:c})}><span className={c==="foto"?"swatch-photo":""} style={c==="foto"?{}:{background:palettes[c].bg}}/>{palettes[c].name}</button>)}</div>
 {design.color==="foto"&&<div className="sub-setting"><h4>Welcher Schleier liegt über dem Foto?</h4><p>Der Schleier ist eine durchsichtige Farbfläche. Er macht das Foto ruhiger, damit man deinen Satz lesen kann.</p>
 <div className="swatches">{(Object.keys(veils) as Veil[]).map(v=><button type="button" className="swatch" aria-pressed={design.veil===v} key={v} onClick={()=>onChange({...design,veil:v})}><span className="swatch-photo"><i style={{background:veils[v].hex,opacity:design.strength/100}}/></span>{veils[v].name}</button>)}</div>
 <label htmlFor="veil-strength">Wie dicht ist der Schleier? <output>{design.strength} %</output></label><input id="veil-strength" type="range" min={0} max={90} step={5} value={design.strength} onChange={e=>onChange({...design,strength:Number(e.target.value)})}/><div className="range-ends"><span>Mehr Foto</span><span>Mehr Ruhe</span></div></div>}</>
}
export function TypeChoice({design,onChange}:{design:DesignChoice;onChange:Change}){
 return <><h4>Schriftfarbe</h4><div className="swatches">{(Object.keys(inks) as Ink[]).map(k=><button type="button" className="swatch" aria-pressed={inkOf(design)===k} key={k} onClick={()=>onChange({...design,ink:k})}><span style={{background:inks[k].hex}}/>{inks[k].name}</button>)}</div>
 {hardToRead(design)&&<p className="read-warning" role="status">Diese Schriftfarbe ist auf dem Hintergrund schwer zu lesen. Nimm eine hellere oder dunklere{design.color==="foto"?" oder mach den Schleier dichter":""}.</p>}
 <h4>Schriftdicke</h4><div className="weights">{(Object.keys(weightNames) as Weight[]).map(w=><button type="button" key={w} aria-pressed={weightOf(design)===w} style={{fontFamily:"'"+layouts[design.style].web+"'",fontWeight:layouts[design.style].weights[w]}} onClick={()=>onChange({...design,weight:w})}>{weightNames[w]}</button>)}</div></>
}

/** Fotos werden passend auf 1080 × 1350 zugeschnitten. */
export function PhotoButton({index,photo,onPhoto}:{index:number;photo:string;onPhoto:(data:string)=>void}){
 const [error,setError]=useState("");
 async function choose(input:HTMLInputElement){const file=input.files?.[0];if(!file)return;const url=URL.createObjectURL(file);try{const image=await loadImage(url),c=document.createElement("canvas");c.width=W;c.height=H;const scale=Math.max(W/image.width,H/image.height);c.getContext("2d")!.drawImage(image,(W-image.width*scale)/2,(H-image.height*scale)/2,image.width*scale,image.height*scale);onPhoto(c.toDataURL("image/jpeg",.92));setError("");}catch{setError("Dieses Bild lässt sich nicht öffnen. Nimm ein JPG oder PNG.");}finally{URL.revokeObjectURL(url);input.value="";}}
 return <>{photo&&<img className="photo-thumb" src={photo} alt={"Foto auf Slide "+(index+1)}/>}<label className="btn outline small file-button">{photo?"Foto tauschen":"Foto einsetzen"}<input type="file" accept="image/*" aria-label={"Foto für Slide "+(index+1)} onChange={e=>choose(e.currentTarget)}/></label>{photo&&<button type="button" className="btn outline small remove-slide" onClick={()=>onPhoto("")}>Foto entfernen</button>}{error&&<small role="alert">{error}</small>}</>
}

// Slides ohne eigenes Foto bekommen das erste vorhandene.
const photoFor=(photos:string[],i:number)=>photos[i]||photos.find(Boolean)||"";
type DeckProps={design:DesignChoice;slides:string[];index:number;photos:string[]};
export function SlidePreview({design,slides,index,photos,onIndex}:DeckProps&{onIndex:(i:number)=>void}){
 const ref=useRef<HTMLCanvasElement|null>(null),[error,setError]=useState("");
 const own=photoFor(photos,index),photo=own||"vorlagen/beispielfoto.webp",text=displayText(slides[index]||"",index,slides.length);
 useEffect(()=>{let active=true;(async()=>{try{await readyFonts(design);const img=design.color==="foto"?await loadImage(photo):null;if(active&&ref.current){draw(ref.current,design,text,index,slides.length,img);setError("");}}catch{if(active)setError("Die Vorschau lädt gerade nicht. Lade die Seite neu.")}})();return()=>{active=false}},[JSON.stringify(design),text,index,slides.length,photo]);
 return <div className="slide-preview"><canvas ref={ref} className="finished-slide" width={W} height={H} role="img" aria-label={"Vorschau Slide "+(index+1)+": "+text}/><div className="preview-side"><b>Slide {index+1} von {slides.length}</b><div className="demo-dots">{slides.map((_,i)=><button type="button" className={index===i?"active":""} key={i} aria-label={"Vorschau Slide "+(i+1)} onClick={()=>onIndex(i)}>{i+1}</button>)}</div>{design.color==="foto"&&!own&&<small>Das ist ein Beispielfoto. Deins setzt du in Schritt 4 ein.</small>}{error&&<small role="alert">{error}</small>}</div></div>
}
export function SaveBox({design,slides,index,photos}:DeckProps){
 const [status,setStatus]=useState(""),[busy,setBusy]=useState(false);
 const filled=slides.filter(s=>s.trim()).length,photoMissing=design.color==="foto"&&!photos.some(Boolean);
 async function run(kind:"one"|"all"){
  if(busy)return;setBusy(true);setStatus("");
  try{
   await readyFonts(design);const c=document.createElement("canvas"),files:File[]=[];
   for(const i of kind==="one"?[index]:slides.map((_,i)=>i)){draw(c,design,slides[i],i,slides.length,design.color==="foto"?await loadImage(photoFor(photos,i)):null);files.push(new File([await png(c)],"Karussell_"+String(i+1).padStart(2,"0")+".png",{type:"image/png"}));}
   const r=await shareOrDownload(files,async()=>{const {default:JSZip}=await import("jszip");const zip=new JSZip();for(const f of files)zip.file(f.name,await f.arrayBuffer());return new File([await zip.generateAsync({type:"blob"})],"WALDMOMENTE_Karussell.zip",{type:"application/zip"});});
   if(r==="saved")setStatus(kind==="one"?"Das Bild liegt in deinen Downloads.":"Alle Bilder liegen nummeriert in einer ZIP-Datei in deinen Downloads.");
  }catch(e){setStatus("Speichern hat nicht geklappt. Bitte erneut versuchen. "+(e instanceof Error?e.message:""))}finally{setBusy(false)}
 }
 return <div className="export-box">{filled<slides.length&&<p>Noch {slides.length-filled} {slides.length-filled===1?"Text fehlt":"Texte fehlen"}. Dann kannst du alles auf einmal speichern.</p>}{photoMissing&&<p>Setz in Schritt 4 mindestens ein Foto ein.</p>}
 <div className="action-row"><button type="button" className="btn" disabled={busy||filled<slides.length||photoMissing} onClick={()=>run("all")}>{busy?"Wird gespeichert …":"Alle Slides als Bilder speichern"}</button><button type="button" className="btn outline" disabled={busy||!slides[index]?.trim()||photoMissing} onClick={()=>run("one")}>Nur Slide {index+1} speichern</button></div>
 {status&&<p role="status">{status}</p>}</div>
}
