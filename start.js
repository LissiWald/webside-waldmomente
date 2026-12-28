(()=>{'use strict';
// Alte Sprungmarken aus früheren Links
const alt={about:'lissi',products:'angebote',sound:'klang',was:'zuhause',faq:'fragen',photos:'fotos',hero:'start'},marke=location.hash.slice(1);
if(marke==='partners')location.replace('/marken.html');else if(alt[marke])location.replace('#'+alt[marke]);
const menue=document.querySelector('.menue'),nav=document.querySelector('header nav');
const zu=()=>{nav.classList.remove('offen');menue.setAttribute('aria-expanded','false')};
menue.addEventListener('click',()=>menue.setAttribute('aria-expanded',String(nav.classList.toggle('offen'))));
nav.addEventListener('click',e=>{if(e.target.closest('a'))zu()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav.classList.contains('offen')){zu();menue.focus()}});

const status=document.querySelector('#klang-status'),stumm=document.querySelector('.stumm'),alle=[];
const pruefen=()=>{stumm.hidden=!alle.some(k=>!k.ton.paused)};
document.querySelectorAll('[data-klang]').forEach(knopf=>{
  const regler=knopf.parentElement.querySelector('input'),ton=new Audio();
  ton.preload='none';ton.src='/klang/'+knopf.dataset.klang+'.mp3';ton.loop=true;ton.volume=regler.value/100;
  alle.push({knopf,ton});
  regler.addEventListener('input',()=>{ton.volume=regler.value/100});
  knopf.addEventListener('click',async()=>{
    if(!ton.paused){ton.pause();knopf.setAttribute('aria-pressed','false');pruefen();return}
    try{await ton.play();knopf.setAttribute('aria-pressed','true');status.textContent='Tipp noch einen an, dann mischen sie sich.'}
    catch{status.textContent='Der Klang konnte gerade nicht abgespielt werden.'}
    pruefen();
  });
});
if(stumm)stumm.addEventListener('click',()=>{alle.forEach(k=>{k.ton.pause();k.knopf.setAttribute('aria-pressed','false')});status.textContent='Alle Klänge sind aus.';pruefen()});

const wald=document.querySelector('.wald');
if(wald){
  const leise=['birds','wind'].map(n=>{const t=new Audio();t.preload='none';t.src='/klang/'+n+'.mp3';t.loop=true;t.volume=.5;return t});
  wald.addEventListener('click',async()=>{
    const an=wald.getAttribute('aria-pressed')!=='true';
    if(an){try{await Promise.all(leise.map(t=>t.play()))}catch{leise.forEach(t=>t.pause());return}}else leise.forEach(t=>t.pause());
    wald.setAttribute('aria-pressed',String(an));wald.textContent=an?'Wald ausschalten':'Wald anhören';
  });
}

const wp=document.querySelector('#wp-form');
if(wp)wp.addEventListener('submit',()=>setTimeout(()=>{wp.hidden=true;document.querySelector('#wp-hinweis').hidden=true;document.querySelector('#wp-fertig').hidden=false},400));
})();
