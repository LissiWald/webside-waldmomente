// Jede Vorlage hat drei eigene Schriftdateien. So greift die Schriftdicke auf jedem Gerät, auch auf dem iPhone.
import l1 from "./schriften/lora-duenn.woff2";
import l2 from "./schriften/lora-mittel.woff2";
import l3 from "./schriften/lora-dick.woff2";
import c1 from "./schriften/caveat-duenn.woff2";
import c2 from "./schriften/caveat-mittel.woff2";
import c3 from "./schriften/caveat-dick.woff2";
import m1 from "./schriften/montserrat-duenn.woff2";
import m2 from "./schriften/montserrat-mittel.woff2";
import m3 from "./schriften/montserrat-dick.woff2";
const faces=Object.entries({"WM Lora duenn":l1,"WM Lora mittel":l2,"WM Lora dick":l3,"WM Caveat duenn":c1,"WM Caveat mittel":c2,"WM Caveat dick":c3,"WM Montserrat duenn":m1,"WM Montserrat mittel":m2,"WM Montserrat dick":m3}).map(([name,data])=>{const f=new FontFace(name,data);document.fonts.add(f);return f.load()});
export const fontsReady=Promise.all(faces);
fontsReady.catch(()=>{});
