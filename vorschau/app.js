(()=>{'use strict';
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
stumm.addEventListener('click',()=>{alle.forEach(k=>{k.ton.pause();k.knopf.setAttribute('aria-pressed','false')});status.textContent='Alle Klänge sind aus.';pruefen()});

const film=document.querySelector('.klang video'),halt=document.querySelector('.film');
let laeuft=!matchMedia('(prefers-reduced-motion: reduce)').matches,sichtbar=false;
const filmStand=()=>{halt.textContent=laeuft?'Video anhalten':'Video abspielen';if(laeuft&&sichtbar)film.play().catch(()=>{});else film.pause()};
new IntersectionObserver(e=>{sichtbar=e[0].isIntersecting;filmStand()}).observe(film);
halt.addEventListener('click',()=>{laeuft=!laeuft;filmStand()});

const wp=document.querySelector('#wp-form');
wp.addEventListener('submit',()=>setTimeout(()=>{wp.hidden=true;document.querySelector('#wp-hinweis').hidden=true;document.querySelector('#wp-fertig').hidden=false},400));
})();
