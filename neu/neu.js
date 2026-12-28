(()=>{'use strict';
const s=document.querySelector('#stamm');if(!s)return;
const h=s.querySelector('.hinweis'),z=s.querySelector('.zeig'),f=s.querySelector('.fund'),bild=s.querySelector('.stamm');
let zeit=0,seit=0,fertig=false;
// Es zählen nur die Sekunden, in denen der Stamm wirklich zu sehen ist
const stopp=()=>{if(seit){zeit+=performance.now()-seit;seit=0}};
let sichtbar=false;const pruefe=()=>{if(sichtbar&&!document.hidden&&!fertig){if(!seit)seit=performance.now()}else stopp()};
new IntersectionObserver(e=>{sichtbar=e[0].isIntersecting;pruefe()},{threshold:.5}).observe(bild);
document.addEventListener('visibilitychange',pruefe);
const uhr=setInterval(()=>{if(zeit+(seit?performance.now()-seit:0)>9000){z.hidden=false;clearInterval(uhr)}},500);
const gefunden=()=>{
  if(fertig)return;stopp();fertig=true;clearInterval(uhr);
  const n=Math.max(1,Math.round(zeit/1000));
  f.querySelector('h2').textContent='Du hast gerade '+(n===1?'eine Sekunde':n+' Sekunden')+' einen Baumstamm angeschaut.';
  s.classList.add('gefunden');s.querySelector('.frage').hidden=true;f.hidden=false;f.focus({preventScroll:true});
  setTimeout(()=>{if(f.getBoundingClientRect().top<70)s.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'})},1500);
};
s.querySelector('.pilze').addEventListener('click',e=>{e.stopPropagation();gefunden()});
z.addEventListener('click',gefunden);
bild.addEventListener('click',()=>{if(!fertig)h.textContent='Da nicht. Schau mal in den Spalt.'});
})();
