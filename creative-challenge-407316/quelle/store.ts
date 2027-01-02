// Ersatz für Anmeldung und Datenbank: Alles bleibt im Browser der Teilnehmerin.
// Eine Textdatei dient gleichzeitig als Sicherung, zum Gerätewechsel und zum Schicken an Lissi.
import {days} from "./curriculum";
export type Entry={day:number;completed:boolean;answer:string;notes:string;updatedAt?:string};
export type Profile={name:string;handle:string;idea:string;start:string[]};
/** Fragen unter „Dein Ausgangspunkt“. Die Antworten liegen in profile.start in derselben Reihenfolge, deshalb nur hinten ergänzen. */
export const startQuestions=["Was machst du beruflich oder mit deinem Account?","Womit kennst du dich richtig gut aus?","Was soll dein Account 2027 für dich erreichen?","Welcher Beitrag von dir hat gut funktioniert? (Link oder kurze Beschreibung)","Welcher hat nicht funktioniert?","Wo hängst du meistens: Idee, Text, Gestaltung oder Veröffentlichen?","Hast du schon einmal ein Karussell gebaut?","Wie möchtest du meine Rückmeldung: behutsam oder direkt?"];
export type Studio={id:string;profile:Profile;entries:Entry[]};
export type Participant=Studio&{sentAt:string;adminNote:string;feedback:string};

const KEY="wm-creative-challenge-2027",LEAD_KEY="wm-creative-challenge-2027-leitung";
const MARK="STUDIO-DATEN (bitte nicht verändern): ";
const str=(s:unknown,n=16000)=>typeof s==="string"?s.slice(0,n):"";
const newId=()=>Array.from(crypto.getRandomValues(new Uint8Array(12)),b=>b.toString(16).padStart(2,"0")).join("");
const fresh=():Studio=>({id:newId(),profile:{name:"",handle:"",idea:"",start:startQuestions.map(()=>"")},entries:[]});

function clean(raw:any):Studio{
 const seen=new Map<number,Entry>();
 for(const e of Array.isArray(raw?.entries)?raw.entries:[]){
  if(Number.isInteger(e?.day)&&e.day>=0&&e.day<=12)seen.set(e.day,{day:e.day,completed:e.completed===true,answer:str(e.answer),notes:str(e.notes),updatedAt:str(e.updatedAt,40)});
 }
 return {id:str(raw?.id,60)||newId(),profile:{name:str(raw?.profile?.name,100),handle:str(raw?.profile?.handle,100),idea:str(raw?.profile?.idea),start:startQuestions.map((_,i)=>str(raw?.profile?.start?.[i]))},entries:[...seen.values()]};
}
export function loadStudio():Studio{try{const s=localStorage.getItem(KEY);return s?clean(JSON.parse(s)):fresh();}catch{return fresh();}}
function store(key:string,value:unknown):boolean{try{localStorage.setItem(key,JSON.stringify(value));return true;}catch{return false;}}
export const saveStudio=(s:Studio)=>store(KEY,s);
export const saveLead=(p:Participant[])=>store(LEAD_KEY,p);
export function loadLead():Participant[]{try{const v=JSON.parse(localStorage.getItem(LEAD_KEY)||"[]");return Array.isArray(v)?v.map(p=>({...clean(p),sentAt:str(p.sentAt,40),adminNote:str(p.adminNote),feedback:str(p.feedback)})):[];}catch{return [];}}
export const hasContent=(s:Studio)=>Boolean(s.profile.name||s.profile.handle||s.profile.idea||s.profile.start.some(Boolean)||s.entries.length);

export type Deck={theme:string;audience:string;slides:string[];imageNotes:string};
export function readDeck(e?:Entry):Deck|null{
 if(!e)return null;
 try{const b=JSON.parse(e.answer||"{}");return {theme:str(b.theme),audience:str(b.audience),imageNotes:str(b.imageNotes),slides:[b.hook,...(Array.isArray(b.middle)?b.middle:[]),b.ending].map(x=>str(x))};}catch{return null;}
}
/** Oben lesbar für Lissi, unten eine Zeile, aus der das Studio den Stand wiederherstellt. Mit today steht der heutige Tag ganz oben. */
export function toFileText(s:Studio,today?:number):string{
 const out=["WALDMOMENTE Creative Challenge","Arbeitsstand von "+(s.profile.name||"ohne Namen")+(s.profile.handle?" ("+s.profile.handle+")":""),"Geschickt: "+new Date().toLocaleString("de-DE"),""];
 const day=(i:number)=>{const d=days[i],e=s.entries.find(e=>e.day===i);if(!e?.answer&&!e?.notes)return false;out.push((d.date+": "+d.title).toUpperCase()+(e.completed?" (erledigt)":""));if(e.answer)out.push(e.answer);if(e.notes)out.push("Notizen: "+e.notes);out.push("");return true;};
 const slides=()=>{const deck=readDeck(s.entries.find(e=>e.day===12));if(!deck)return;out.push("MEIN KARUSSELL");if(deck.theme)out.push("Kerngedanke: "+deck.theme);if(deck.audience)out.push("Zielperson: "+deck.audience);deck.slides.forEach((t,i)=>out.push("Slide "+(i+1)+": "+(t||"offen")));if(deck.imageNotes)out.push("Bildideen: "+deck.imageNotes);out.push("");};
 if(today!==undefined){
  out.push("NEU VON HEUTE","");if(!day(today))out.push(days[today].date+": noch nichts eingetragen","");
  if(today>=9)slides();
  out.push("ALLES VON VORHER","");
 }
 if(s.profile.start.some(x=>x.trim())){out.push("MEIN AUSGANGSPUNKT");startQuestions.forEach((q,i)=>out.push((i+1)+". "+q,s.profile.start[i].trim()||"(noch offen)"));out.push("");}
 if(s.profile.idea)out.push("MEINE KARUSSELLIDEE",s.profile.idea,"");
 days.forEach((_,i)=>{if(i!==today)day(i)});
 if(today===undefined||today<9)slides();
 out.push("",MARK+JSON.stringify({...s,sentAt:new Date().toISOString()}));
 return out.join("\n");
}
export async function readFile(file:File):Promise<Studio&{sentAt:string}>{
 const text=await file.text(),at=text.lastIndexOf(MARK);
 if(at<0)throw Error("„"+file.name+"“ ist keine Datei aus dem Creative Studio.");
 try{const raw=JSON.parse(text.slice(at+MARK.length).trim());return {...clean(raw),sentAt:str(raw.sentAt,40)};}
 catch{throw Error("„"+file.name+"“ ist beschädigt. Lass sie dir bitte noch einmal schicken.");}
}
export const studioFile=(s:Studio,today?:number)=>new File([toFileText(s,today)],"Creative_Challenge_"+(s.profile.name.trim().replace(/[^\p{L}\p{N}]+/gu,"_")||"Arbeitsstand")+(today===undefined?"":"_"+days[today].date.replace(" ","_"))+".txt",{type:"text/plain"});

export function download(blob:Blob,name:string){const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30_000);}
/** Am Handy öffnet sich das Teilen-Menü (Fotos sichern, WhatsApp, Mail), am Computer wird gespeichert. */
export async function shareOrDownload(files:File[],bundle?:()=>Promise<File>):Promise<"shared"|"saved"|"cancelled">{
 if(matchMedia("(pointer: coarse)").matches&&navigator.canShare?.({files})){
  try{await navigator.share({files});return "shared";}catch(e){if((e as Error).name==="AbortError")return "cancelled";}
 }
 const file=files.length>1&&bundle?await bundle():files[0];
 download(file,file.name);return "saved";
}
