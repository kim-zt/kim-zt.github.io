'use strict';
const $ = selector => document.querySelector(selector);
const all = selector => Array.from(document.querySelectorAll(selector));
const root = document.documentElement;
const nav = $('#nav'), toggle = $('#toggle');
function menu(show) {
  nav.classList.toggle('open',show);
  toggle.setAttribute('aria-expanded',String(show));
  toggle.setAttribute('aria-label',show?'Close menu':'Open menu');
}
toggle.addEventListener('click',()=>menu(!nav.classList.contains('open')));
document.addEventListener('focusin', ev=>{
  if(nav.classList.contains('open') && !ev.target.closest('.navigation')) menu(false);
});
document.addEventListener('click',ev=>{
  if(!ev.target.closest('#toggle') && nav.classList.contains('open')) menu(false);
});
function theme(dark) {
  root.dataset.theme=dark?'dark':'light';
  const label = dark?'Light mode':'Dark mode';
  for (const btn of all('.theme')) {
    btn.setAttribute('aria-label',label);
    if(btn.querySelector('span')) btn.querySelector('span').textContent=label;
  }
  $('meta[name=theme-color]').content = dark?'#174776':'#205d9f';
}
theme(root.dataset.theme==='dark');
for (const btn of all('.theme')) btn.addEventListener('click',()=>{
  theme(root.dataset.theme!=='dark');
  try{localStorage.setItem('journal-color',root.dataset.theme)}catch{}
});

const back=$('.to-top'), progress=$('.progress span'), number=$('.to-top span');
const titles=all('.prose h2[id]'), links=all('.toc a');
function adjustPosition(){
  const height=root.scrollHeight-window.innerHeight;
  const fraction=height>0?Math.max(0,Math.min(1,window.scrollY/height)):0;
  progress.style.transform='scaleX('+fraction+')';
  back.hidden=window.scrollY<220;
  number.textContent=Math.round(fraction*100)+'%';
  let current=0;
  titles.forEach((h,i)=>{if(h.getBoundingClientRect().top<window.innerHeight*.36) current=i});
  if(fraction>=.999) current=titles.length-1;
  links.forEach((link,i)=>link.classList.toggle('active',i===current));
}
window.addEventListener('scroll',adjustPosition,{passive:true});
window.addEventListener('resize',adjustPosition);
window.addEventListener('pageshow',adjustPosition);
adjustPosition();
back.addEventListener('click',()=>{
  window.scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'});
});

const box=$('#searchbox'), query=$('#query'), results=$('#results'), statusLine=$('#result-count');
const corpus=articles.map(p=>({...p, body:p.raw.replace(/\[(.*?)\]\(.*?\)/gu,'$1').replace(/[#>]+/gu,'').replace(/\s+/gu,' ')}));
const node=(kind,text)=>{const el=document.createElement(kind);el.textContent=text;return el};
function highlight(container,text,terms){
  const parts=terms.map(t=>t.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'));
  if(!parts.length){container.textContent=text;return}
  const regex=new RegExp('('+parts.join('|')+')','ig');
  text.split(regex).forEach((p,i)=>container.append(i%2?node('mark',p):p));
}
function search(){
  if(!corpus.length){
    results.replaceChildren();
    statusLine.textContent='No posts yet.';
    return;
  }
  const terms=query.value.trim().toLowerCase().split(/\s+/u).filter(Boolean);
  const matches=corpus.filter(p=>{
    const index=[p.title,p.parent,p.cat,...(p.aliases||[]),p.date,...p.tags,p.body].join(' ').toLowerCase();
    return terms.every(t=>index.includes(t));
  });
  const count=matches.length;
  statusLine.textContent=!terms.length?'All posts':count===0?'No results. Try a shorter search.':count===1?'1 result':count+' results';
  results.replaceChildren();
  for(const p of matches){
    const link=document.createElement('a'); link.href=p.url;
    const title=document.createElement('strong'); highlight(title,p.title,terms);
    link.append(title,node('small',p.date+' · '+p.cat+(p.sample?' · Sample':'')));
    if(terms.length){
      const hits=terms.map(t=>p.body.toLowerCase().indexOf(t)).filter(i=>i>=0);
      const start=hits.length?Math.max(0,Math.min(...hits)-16):0;
      const excerpt=(start?'…':'')+p.body.slice(start,start+67)+(p.body.length>start+67?'…':'');
      const preview=document.createElement('p'); highlight(preview,excerpt,terms); link.append(preview);
    }
    results.append(link);
  }
  results.scrollTop=0;
}
function openSearch(){
  if(box.open) return;
  menu(false);query.value='';search();box.showModal();query.focus();
}
for(const btn of all('.search-open'))btn.addEventListener('click',openSearch);
$('#close').addEventListener('click',()=>box.close());
box.addEventListener('click',ev=>{
  const r=box.getBoundingClientRect();
  if(ev.target===box && (ev.clientX<r.left||ev.clientX>r.right||ev.clientY<r.top||ev.clientY>r.bottom)) box.close();
});
query.addEventListener('input',search);
query.addEventListener('keydown',ev=>{
  if(ev.isComposing || ev.keyCode===229) return;
  if(ev.key==='Enter' && results.firstElementChild) results.firstElementChild.click();
  if(ev.key==='ArrowDown' && results.firstElementChild){ev.preventDefault();results.firstElementChild.focus()}
});
document.addEventListener('keydown',ev=>{
  if(ev.key==='Escape' && nav.classList.contains('open')){menu(false);toggle.focus()}
  if(ev.isComposing||ev.ctrlKey||ev.metaKey||ev.altKey||box.open) return;
  if(ev.key==='/' && !ev.target.matches('input, textarea, [contenteditable]')){ev.preventDefault();openSearch()}
});
