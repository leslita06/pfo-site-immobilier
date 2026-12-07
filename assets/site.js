/* PFO Africa — script commun */
(function(){
  var d=document, html=d.documentElement; html.classList.add('js');
  var reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  // header
  var hd=d.querySelector('.hd');
  function onScroll(){ if(hd && !hd.classList.contains('light')) hd.classList.toggle('solid', scrollY>40); }
  addEventListener('scroll',onScroll,{passive:true}); onScroll();
  // menu
  var bg=d.querySelector('.burger');
  if(bg){ bg.addEventListener('click',function(){ var o=d.body.classList.toggle('menu-open'); bg.setAttribute('aria-expanded',o); });
    d.querySelectorAll('.nav a').forEach(function(a){a.addEventListener('click',function(){d.body.classList.remove('menu-open');bg.setAttribute('aria-expanded','false');});});
    addEventListener('keydown',function(e){ if(e.key==='Escape'){d.body.classList.remove('menu-open');bg.setAttribute('aria-expanded','false');} });
  }
  // hero video: mobile version
  var v=d.querySelector('video[data-m]');
  if(v){ var src=(innerWidth<700?v.dataset.m:v.dataset.d); v.src=src; if(innerWidth<700&&v.dataset.mp) v.poster=v.dataset.mp; v.muted=true; var p=v.play(); if(p&&p.catch)p.catch(function(){}); }
  // reveal
  var io=('IntersectionObserver' in window)?new IntersectionObserver(function(es){es.forEach(function(e){ if(e.isIntersecting){ e.target.classList.add('in'); io.unobserve(e.target);} });},{rootMargin:'0px 0px -8% 0px'}):null;
  d.querySelectorAll('.rv').forEach(function(el){ if(io&&!reduce) io.observe(el); else el.classList.add('in'); });
  // counters
  function fmt(n){ return String(n).replace(/\B(?=(\d{3})+(?!\d))/g,'\u202f'); }
  var co=('IntersectionObserver' in window)?new IntersectionObserver(function(es){es.forEach(function(e){ if(!e.isIntersecting) return; co.unobserve(e.target); run(e.target); });},{threshold:.4}):null;
  function run(el){ var to=+el.dataset.to, t0=null, dur=1600; if(reduce){el.textContent=fmt(to);return;}
    function f(t){ if(!t0)t0=t; var k=Math.min(1,(t-t0)/dur); k=1-Math.pow(1-k,3); el.textContent=fmt(Math.round(to*k)); if(k<1) requestAnimationFrame(f); }
    requestAnimationFrame(f); }
  d.querySelectorAll('[data-to]').forEach(function(el){ if(co) co.observe(el); else el.textContent=fmt(+el.dataset.to); });
  // 3D modules
  d.querySelectorAll('.mod3d [data-src]').forEach(function(b){ b.addEventListener('click',function(){ var m=b.closest('.mod3d'); var f=d.createElement('iframe'); f.src=b.dataset.src; f.title=b.dataset.title||'Module 3D'; f.setAttribute('allow','fullscreen'); f.loading='eager'; m.appendChild(f); b.remove(); var p=m.querySelector('img.poster'); if(p)p.style.visibility='hidden'; }); });
  // filters
  var grid=d.querySelector('[data-filter-grid]');
  if(grid){ var st={}; var items=grid.querySelectorAll('[data-tags]'); var cnt=d.querySelector('.count');
    function apply(){ var n=0; items.forEach(function(it){ var ok=true; for(var k in st){ if(st[k]!=='*' && (' '+it.dataset[k]+' ').indexOf(' '+st[k]+' ')<0) ok=false; } it.classList.toggle('hide',!ok); if(ok)n++; }); if(cnt) cnt.textContent=n+(n>1?' projets':' projet'); }
    d.querySelectorAll('.chip[data-k]').forEach(function(c){ c.addEventListener('click',function(){ var k=c.dataset.k; st[k]=c.dataset.v; d.querySelectorAll('.chip[data-k="'+k+'"]').forEach(function(x){x.setAttribute('aria-pressed',x===c);}); apply(); }); });
    var q=new URLSearchParams(location.search); ['pays','metier','type'].forEach(function(k){ var v=q.get(k); if(v){ var c=d.querySelector('.chip[data-k="'+k+'"][data-v="'+v+'"]'); if(c) c.click(); } });
    apply(); }
  // modals
  function openM(id){ var m=d.getElementById(id); if(!m) return; m.classList.add('open'); d.body.style.overflow='hidden'; var x=m.querySelector('.x'); if(x) x.focus(); }
  function closeM(m){ m.classList.remove('open'); d.body.style.overflow=''; }
  d.querySelectorAll('[data-open]').forEach(function(a){ a.addEventListener('click',function(e){ e.preventDefault(); var pre=a.dataset.prefill; if(pre){ var s=d.getElementById('rp-prog'); if(s) s.value=pre; } openM(a.dataset.open); }); });
  d.querySelectorAll('.modal').forEach(function(m){ m.addEventListener('click',function(e){ if(e.target===m||e.target.classList.contains('x')) closeM(m); }); });
  addEventListener('keydown',function(e){ if(e.key==='Escape') d.querySelectorAll('.modal.open').forEach(closeM); });
  // gallery dots
  d.querySelectorAll('.gal').forEach(function(g){ var dots=g.nextElementSibling; if(!dots||!dots.classList.contains('dots')) return; g.addEventListener('scroll',function(){ var i=Math.round(g.scrollLeft/g.clientWidth); dots.querySelectorAll('i').forEach(function(x,j){x.classList.toggle('on',i===j);}); },{passive:true}); });
  // mailto forms
  d.querySelectorAll('form[data-mail]').forEach(function(f){ f.addEventListener('submit',function(e){ e.preventDefault(); var lines=[]; f.querySelectorAll('[name]').forEach(function(i){ if(i.value) lines.push((i.dataset.l||i.name)+' : '+i.value); }); var sub=f.dataset.subject||'Demande'; var pr=f.querySelector('[name=programme]'); if(pr&&pr.value) sub+=' · '+pr.value; location.href='mailto:'+f.dataset.mail+'?subject='+encodeURIComponent(sub)+'&body='+encodeURIComponent(lines.join('\n')); var ok=f.parentNode.querySelector('.okmsg'); if(ok) ok.classList.add('on'); }); });
  // simulateur de visite
  var sim=d.getElementById('sim');
  if(sim){ var S={}; var out=function(){ ['programme','projet','jour','creneau','qui'].forEach(function(k){ var el=d.getElementById('r-'+k); if(el) el.textContent=S[k]||'—'; }); var ok=S.programme&&S.jour&&S.creneau; d.querySelectorAll('.need').forEach(function(b){ b.toggleAttribute('aria-disabled',!ok); b.classList.toggle('off',!ok); }); var txt='Bonjour PFO Immobilier, je souhaite organiser une visite.\nProgramme : '+(S.programme||'')+'\nProjet : '+(S.projet||'')+'\nDate souhaitée : '+(S.jour||'')+'\nCréneau : '+(S.creneau||'')+'\nVisiteurs : '+(S.qui||''); var wa=d.getElementById('sim-wa'), ml=d.getElementById('sim-mail'); if(wa) wa.href='https://wa.me/'+wa.dataset.n+'?text='+encodeURIComponent(txt); if(ml) ml.href='mailto:'+ml.dataset.m+'?subject='+encodeURIComponent('Demande de visite · '+(S.programme||''))+'&body='+encodeURIComponent(txt); };
    sim.querySelectorAll('.opt').forEach(function(o){ o.addEventListener('click',function(){ var k=o.dataset.k; S[k]=o.dataset.v; sim.querySelectorAll('.opt[data-k="'+k+'"]').forEach(function(x){x.setAttribute('aria-pressed',x===o);}); out(); }); });
    var dt=d.getElementById('sim-date'); if(dt){ var t=new Date(); t.setDate(t.getDate()+2); dt.min=t.toISOString().slice(0,10); dt.addEventListener('change',function(){ var p=dt.value.split('-'); S.jour=p[2]+'/'+p[1]+'/'+p[0]; out(); }); }
    var q2=new URLSearchParams(location.search).get('programme'); if(q2){ var o2=sim.querySelector('.opt[data-k="programme"][data-v="'+q2+'"]'); if(o2) o2.click(); }
    d.querySelectorAll('.need').forEach(function(b){ b.addEventListener('click',function(e){ if(b.classList.contains('off')){ e.preventDefault(); var h=d.getElementById('sim-hint'); if(h){h.classList.add('on');} } }); });
    out(); }
})();
