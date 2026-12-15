/* Hartline app — hash-routed SPA, independent reimplementation.
   Ideas studied from the reference (Barba transitions, GSAP Draggable+inertia,
   DrawSVG line, ScrollTrigger reveals) reimplemented in vanilla JS/CSS:
   hash routing + veil transition, pointer drag with momentum, SVG stroke-dash
   looping line, IntersectionObserver reveals, Web Animations for headline rows. */
(function(){
"use strict";
const D = window.HARTLINE_DATA;
const $ = (s,c=document)=>c.querySelector(s);
const $$ = (s,c=document)=>[...c.querySelectorAll(s)];
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
if(reduced) document.documentElement.classList.add("reduced");
const esc = s => String(s).replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));

/* ---------- original poster art (inline SVG generated per fictional project) ---------- */
function artSVG(p, i, wide){
  const [h1,h2] = p.hue;
  const seed = (i*37+11)%97;
  const bars = Array.from({length:5},(_,k)=>`<rect x="${6+k*19}" y="${58+((k*13+seed)%22)}" width="7" height="38" rx="3" fill="hsla(${h1},90%,${70-k*6}%,.55)"/>`).join("");
  const moon = `<circle cx="${62+seed%18}" cy="${22+seed%14}" r="9" fill="hsl(${h1} 95% 76%)" opacity=".9"/>`;
  const ridge = `<path d="M0 78 L22 ${58+seed%10} L44 70 L66 ${54+seed%12} L86 68 L100 60 L100 100 L0 100 Z" fill="hsla(${h2},60%,10%,.55)"/>`;
  return `<svg class="art ${wide?"wide":""}" style="--h1:${h1};--h2:${h2}" viewBox="0 0 100 125" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Original fictional campaign artwork for ${esc(p.title)}">
    <defs><linearGradient id="g${i}" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="hsl(${h1},55%,34%)"/><stop offset=".55" stop-color="hsl(${h1},45%,18%)"/><stop offset="1" stop-color="hsl(${h2},55%,12%)"/>
    </linearGradient></defs>
    <rect width="100" height="125" fill="url(#g${i})"/>
    <circle cx="28" cy="26" r="26" fill="hsl(${h1},90%,72%)" opacity=".35"/>${moon}
    <text x="6" y="46" font-family="Archivo,sans-serif" font-weight="800" font-size="13" fill="#fff" opacity=".92">${esc(p.title.split(" ")[0].toUpperCase())}</text>
    <text x="6" y="59" font-family="Archivo,sans-serif" font-weight="800" font-size="11" fill="#fff" opacity=".75">${esc(p.title.split(" ").slice(1).join(" ").toUpperCase())}</text>
    <g transform="translate(0,6)">${bars}</g>${ridge}
    <path d="M4 96 C 30 84, 55 104, 96 90" stroke="hsl(${h1},95%,70%)" stroke-width="1.6" fill="none" opacity=".85"/>
    <text x="6" y="118" font-family="Manrope,sans-serif" font-size="3.4" letter-spacing="1.4" fill="rgba(255,255,255,.8)">${esc(p.client.toUpperCase().slice(0,34))}</text>
  </svg>`;
}
function card(p,i,wide){
  return `<a class="card-link" href="#/work/${p.slug}" aria-label="View fictional project ${esc(p.title)}">
    ${artSVG(p,i,wide)}
    <h3>${esc(p.title)}</h3>
    <p class="tags">${p.services.join(" · ")} — ${esc(p.location)}</p>
    <span class="goto">View project →</span></a>`;
}

/* ---------- looping line (SVG stroke-draw, like DrawSVG on the reference) ---------- */
function threadSVG(cls){
  return `<svg class="thread ${cls||""}" viewBox="0 0 1440 900" preserveAspectRatio="none" aria-hidden="true">
    <path d="M-40 640 C 240 520, 420 760, 700 600 S 1180 380, 1500 480" stroke="var(--orange)" stroke-opacity=".55"/>
    <path d="M-40 300 C 300 380, 560 180, 900 300 S 1300 520, 1500 380" stroke="var(--cream)" stroke-opacity=".28"/>
  </svg>`;
}
function animateThreads(scope){
  if(reduced) return;
  $$(".thread path", scope).forEach((path,k)=>{
    const len = path.getTotalLength();
    path.style.strokeDasharray = len;
    path.style.strokeDashoffset = len;
    path.animate([{strokeDashoffset:len},{strokeDashoffset:0}],
      {duration:2600+k*700, delay:k*350, easing:"cubic-bezier(.65,.05,.36,1)", fill:"both"});
    path.animate([{strokeDashoffset:0},{strokeDashoffset:-len}],
      {duration:3200+k*700, delay:3400+k*700, easing:"cubic-bezier(.65,.05,.36,1)", fill:"forwards"});
  });
}

/* ---------- reveals ---------- */
let io;
function armReveals(scope){
  if(io) io.disconnect();
  io = new IntersectionObserver(es=>es.forEach(e=>{ if(e.isIntersecting){ e.target.classList.add("in"); io.unobserve(e.target);} }),{threshold:.12});
  $$(".reveal",scope).forEach(el=>io.observe(el));
}

/* ---------- drag strip with inertia (pointer + touch + keyboard) ---------- */
function armDrag(viewport){
  if(!viewport) return;
  const track = $(".drag-track", viewport);
  let x=0, startX=0, startPos=0, vel=0, lastX=0, lastT=0, raf=null, dragging=false;
  const limit = () => Math.max(0, track.scrollWidth - viewport.clientWidth);
  const apply = v => { x = Math.min(24, Math.max(-limit()-24, v)); track.style.transform = `translateX(${-x}px)`; };
  const momentum = () => {
    vel *= .94; x += vel;
    if(x < 0){ x *= .9; } if(x > limit()){ x = limit() + (x-limit())*.9; }
    apply(x);
    if(Math.abs(vel) > .4 || x<0 || x>limit()) raf = requestAnimationFrame(momentum);
    else { x = Math.min(limit(), Math.max(0,x)); apply(x); }
  };
  viewport.addEventListener("pointerdown", e=>{
    dragging=true; viewport.setPointerCapture(e.pointerId);
    startX=lastX=e.clientX; startPos=x; vel=0; lastT=performance.now();
    cancelAnimationFrame(raf);
  });
  viewport.addEventListener("pointermove", e=>{
    if(!dragging) return;
    apply(startPos + (startX - e.clientX));
    const now = performance.now(), dt = Math.max(1, now-lastT);
    vel = (lastX - e.clientX)/dt * 16; lastX = e.clientX; lastT = now;
  });
  const release = ()=>{ if(!dragging) return; dragging=false; if(!reduced) momentum(); };
  viewport.addEventListener("pointerup", release);
  viewport.addEventListener("pointercancel", release);
  viewport.tabIndex = 0;
  viewport.setAttribute("role","region");
  viewport.setAttribute("aria-label","Draggable strip of featured fictional projects. Use arrow keys to scroll.");
  viewport.addEventListener("keydown", e=>{
    if(e.key==="ArrowRight"){ apply(x+180); }
    if(e.key==="ArrowLeft"){ apply(x-180); }
  });
  viewport.addEventListener("click", e=>{ if(Math.abs(startX-lastX)>8) { e.preventDefault(); e.stopPropagation(); } }, true);
}

/* ---------- header dropdowns ---------- */
function armNav(){
  $$(".dd > button").forEach(btn=>{
    const panel = $(".panel", btn.parentElement);
    btn.addEventListener("click", e=>{
      e.stopPropagation();
      const open = panel.classList.toggle("open");
      btn.setAttribute("aria-expanded", open);
      $$(".dd .panel").forEach(p=>{ if(p!==panel) p.classList.remove("open"); });
    });
  });
  document.addEventListener("click", e=>{ if(!e.target.closest(".dd")) $$(".dd .panel").forEach(p=>p.classList.remove("open")); });
  const burger = $(".burger"), mm = $(".mobile-menu");
  burger.addEventListener("click", ()=>{
    const open = mm.classList.toggle("open");
    burger.setAttribute("aria-expanded", open);
    burger.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  });
  $$("a", mm).forEach(a=>a.addEventListener("click", ()=>mm.classList.remove("open")));
  addEventListener("scroll", ()=>$("header.site").classList.toggle("scrolled", scrollY>40), {passive:true});
}

/* ---------- shared sections ---------- */
const ctaFooter = () => `
  <section class="cta"><h2 class="reveal">Got a production coming up?<br><span class="script">Let's do something great together.</span></h2>
  <p style="margin:1.2rem 0 2rem;color:var(--cream-dim)">Fictional portfolio contact — write to us, we reply within the story.</p>
  <a class="btn solid" href="#/contact">Get in touch →</a></section>`;
const footer = () => `
  <footer class="site">${ctaFooter()}
    <div class="foot-grid">
      <span>© ${new Date().getFullYear()} Hartline Studio — fictional portfolio study. Inspired by, not affiliated with, LxL Creative.</span>
      <nav class="foot-links" aria-label="Footer">
        <a href="#/work">Work</a><a href="#/services">Services</a><a href="#/studios">Studios</a>
        <a href="#/about">About</a><a href="#/contact">Contact</a><a href="#/privacy">Privacy</a>
      </nav>
      <span><a href="https://www.instagram.com" target="_blank" rel="noopener">Instagram</a> · <a href="https://www.linkedin.com" target="_blank" rel="noopener">LinkedIn</a></span>
    </div></footer>`;

/* ---------- pages ---------- */
function homePage(){
  const feat = D.PROJECTS.slice(0,4);
  const strip = D.PROJECTS.slice(0,7).map((p,i)=>card(p,i,true)).join("");
  return `
  <section class="hero">${threadSVG()}
    <h1><span class="row"><span>Real craft.</span></span><span class="row"><span>Real people.</span></span><span class="row"><span>Real results.</span></span></h1>
    <span class="script hs1" aria-hidden="true">made by hand</span><span class="script hs2" aria-hidden="true">no egos</span><span class="script hs3" aria-hidden="true">with care</span>
    <p class="lede">Hartline produces 360° creative campaigns for entertainment — key art to social assets, unit photography to EPKs — perfectly aligned and delivered without fuss.</p>
    <div class="cta-row"><a class="btn solid" href="#/work">See the work</a><a class="btn" href="#/services">Our services</a></div>
    <div class="drag-zone reveal">
      <span class="drag-hint">Drag</span>
      <div class="drag-viewport"><div class="drag-track">${strip}</div></div>
      <p class="sound-note">Sound <button type="button" id="soundToggle" aria-pressed="false">Off — toggle ambient hum</button></p>
    </div>
  </section>

  <section class="split">${threadSVG()}
    <div><div class="eyebrow reveal">Introduction</div>
    <h2 class="reveal">A 360° creative studio for film &amp; TV</h2>
    <p class="reveal">From concept through to delivery, we create and produce campaigns that are thoughtful, collaborative, and built to land across every touchpoint.</p>
    <a class="btn reveal" href="#/services">All services →</a></div>
    <div class="stack reveal">${artSVG(D.PROJECTS[0],0,true)}${artSVG(D.PROJECTS[4],4,true)}</div>
  </section>

  <section class="svc-list" style="background:var(--berry)">
    <div class="eyebrow reveal">Our services</div><h2 class="reveal">Every shot.<br><span class="script" style="text-transform:none;color:var(--cream)">the whole campaign</span></h2>
    ${D.SERVICES.slice(0,6).map((s,i)=>`<a class="svc-row reveal" href="#/service/${s.slug}"><span class="no">0${i+1}</span><span>${esc(s.name)}</span><span class="arr">→</span></a>`).join("")}
    <p style="margin-top:1.6rem"><a class="btn reveal" href="#/services">All services</a></p>
  </section>

  <section class="split">
    <div><div class="eyebrow reveal">About us</div>
    <h2 class="reveal">From a garden shed to a creative hub</h2>
    <p class="reveal">Hartline is a nimble 360° studio that can work across the whole campaign — or focus on specific deliverables. No egos, no fuss.</p>
    <a class="btn reveal" href="#/about">Meet the team →</a></div>
    <div class="reveal">${artSVG(D.PROJECTS[7],7,true)}</div>
  </section>

  <section class="feat">
    <div class="eyebrow reveal">Featured work</div>
    <h2 class="reveal">Some of our favourite projects</h2>
    <div class="feat-grid">${feat.map((p,i)=>`<div class="cell reveal">${card(p,i,i%2===0)}</div>`).join("")}</div>
    <p style="margin-top:2rem"><a class="btn solid reveal" href="#/work">See all work →</a></p>
  </section>

  <section class="why split" style="display:block">
    <span class="script reveal">why hartline?</span>
    <h2 class="reveal">Why Hartline</h2>
    <p class="reveal" style="color:rgba(39,32,29,.72);max-width:36rem">Whether we're handling a single part of your campaign or the full 360°, we bring the expertise to make it work as one coherent whole.</p>
    <div class="why-grid">
      <div class="why-card reveal"><h3>We're collaborative</h3><p>We invest in people. We back the teams and creatives we work with, championing talent wherever we find it and embracing ideas, no matter how wild.</p></div>
      <div class="why-card reveal"><h3>We're upfront &amp; honest</h3><p>Expect honest quotes, straightforward conversations, and a focus on delivering value in everything we create.</p></div>
      <div class="why-card reveal"><h3>We love what we do</h3><p>Energy counts. We bring a positive, enthusiastic presence to every shoot, taking pride in the environments we create.</p></div>
    </div>
  </section>

  <section class="testi split" style="display:block">
    <div class="eyebrow" style="color:var(--dark)">Kind words</div>
    <h2 class="reveal">Testimonials</h2>
    <figure class="reveal" id="testiBox" style="margin-top:2rem" aria-live="polite">
      <blockquote id="testiQuote"></blockquote><figcaption id="testiCap"></figcaption>
    </figure>
    <div class="dots" id="testiDots" role="tablist" aria-label="Testimonials"></div>
  </section>

  <section class="promo split">
    <div><div class="eyebrow" style="color:var(--royal)">Studios</div>
    <h2 class="reveal">Where brands, music<br><span class="script">and culture meet</span></h2>
    <p class="reveal">Campaigns, events and content for brands and creatives that want to shape culture — built around collaboration, made with the right people for the job.</p>
    <a class="btn reveal" href="#/studios">Discover Hartline Studios →</a></div>
    <div class="reveal">${artSVG(D.STUDIOS_PROJECTS[0],30,true)}</div>
  </section>
  ${footer()}`;
}

function workPage(){
  return `
  <header class="page-hero"><div class="eyebrow reveal">Work</div>
    <h1 class="reveal">Our work</h1><span class="script reveal">drag, filter, explore</span>
    <p class="reveal">Twenty-one fictional campaigns, each with its own colour world. Use the filters — every one works.</p></header>
  <div class="filters" role="group" aria-label="Filter projects by service">
    ${D.FILTERS.map((f,i)=>`<button type="button" data-filter="${esc(f)}" aria-pressed="${i===0}">${esc(f)}</button>`).join("")}
  </div>
  <div class="work-grid" id="workGrid"></div><p class="empty" id="workEmpty" hidden>No fictional projects in this category yet — try another filter.</p>
  ${footer()}`;
}
function renderWork(filter){
  const grid = $("#workGrid"); if(!grid) return;
  const list = D.PROJECTS.filter(p => filter==="All" || p.services.includes(filter) || (filter==="International" && p.services.includes("International")));
  grid.innerHTML = list.map((p,i)=>`<div class="cell reveal in">${card(p,i,i%3!==1)}</div>`).join("");
  $("#workEmpty").hidden = list.length>0;
}

function projectPage(p){
  const idx = D.PROJECTS.indexOf(p);
  const next = D.PROJECTS[(idx+1)%D.PROJECTS.length];
  const groups = [...new Set(p.services)];
  return `
  <header class="page-hero">${threadSVG()}
    <div class="eyebrow reveal">Work / ${esc(p.kind==="poster"?"Key Art":p.kind==="social"?"Social Campaign":"Campaign")}</div>
    <h1 class="reveal">${esc(p.title)}</h1>
    <p class="reveal" style="max-width:44rem">${esc(p.desc)}</p>
    <div class="reveal" style="margin-top:2rem">${artSVG(p, idx, true)}</div>
  </header>
  <dl class="pd-meta">
    <div><dt>Client</dt><dd>${esc(p.client)}</dd></div>
    <div><dt>Services</dt><dd>${p.services.join(", ")}</dd></div>
    <div><dt>Location</dt><dd>${esc(p.location)}</dd></div>
    <div><dt>Fictional campaign</dt><dd>${esc(p.kind)}</dd></div>
  </dl>
  ${groups.map((g,gi)=>`
    <section class="pd-sec"><h2 class="reveal">${esc(g)}</h2>
      <div class="pd-gallery">
        <div class="cell reveal">${artSVG(p, idx+gi*3, gi%2===0)}</div>
        <div class="cell reveal">${artSVG(p, idx+gi*3+1, false)}</div>
        <div class="cell reveal"><div class="video-box"><video muted loop playsinline preload="none" poster="" aria-label="Fictional ${esc(g)} film placeholder for ${esc(p.title)}"></video><button class="play" type="button" data-play>▶ Play film</button></div></div>
        <div class="cell reveal">${artSVG(p, idx+gi*3+2, true)}</div>
      </div></section>`).join("")}
  <section class="next-up"><span class="script">Next up…</span>
    <a href="#/work/${next.slug}">${esc(next.title)} →</a></section>
  ${footer()}`;
}

function servicesPage(){
  return `
  <div class="svc-world"><header class="page-hero">${threadSVG()}
    <div class="eyebrow reveal" style="color:var(--cream)">Services</div>
    <h1 class="reveal">One team. Every shot.</h1><span class="script reveal">the whole campaign</span>
    <p class="reveal">From read-through to delivery day, these are the crafts we bring to every production.</p></header></div>
  <section class="svc-list" style="background:var(--berry)">
    ${D.SERVICES.map((s,i)=>`<a class="svc-row reveal" href="#/service/${s.slug}"><span class="no">0${i+1}</span><span>${esc(s.name)}</span><span class="arr">→</span></a>`).join("")}
  </section>
  <section class="promo split"><div>
    <div class="eyebrow" style="color:var(--royal)">Studios</div>
    <h2 class="reveal">Where brands, music<br><span class="script">and culture meet</span></h2>
    <p class="reveal">There's another side to what we do — brands, music and commercial campaigns through Hartline Studios.</p>
    <a class="btn reveal" href="#/studios">Discover Studios →</a></div>
    <div class="reveal">${artSVG(D.STUDIOS_PROJECTS[2],40,true)}</div></section>
  ${footer()}`;
}

function servicePage(s){
  const related = D.PROJECTS.filter(p=>p.services.includes(s.name)).slice(0,4);
  return `<div class="svc-world"><header class="page-hero">${threadSVG()}
    <div class="eyebrow reveal" style="color:var(--cream)">Service 0${D.SERVICES.indexOf(s)+1}</div>
    <h1 class="reveal">${esc(s.name)}</h1><span class="script reveal">made properly</span>
    <p class="reveal" style="max-width:42rem">${esc(s.blurb)} ${esc(s.desc)}</p>
    <div class="reveal" style="margin-top:2rem">${artSVG({title:s.name,client:"Hartline Studios",hue:s.hue},60,true)}</div>
    </header></div>
  <section class="feat"><div class="eyebrow reveal">Related fictional work</div>
    <h2 class="reveal">${esc(s.name)} in practice</h2>
    <div class="feat-grid">${related.length?related.map((p,i)=>`<div class="cell reveal">${card(p,i,i%2===0)}</div>`).join(""):'<p class="reveal">No fictional projects use this service yet.</p>'}</div>
    <p style="margin-top:2rem"><a class="btn reveal" href="#/services">← All services</a></p></section>
  ${footer()}`;
}

function studiosPage(){
  return `<div class="studios-world">
    <header class="page-hero">${threadSVG()}
      <div class="eyebrow reveal" style="color:var(--royal)">Hartline Studios</div>
      <h1 class="reveal">Where brands, music &amp; culture meet</h1>
      <span class="script reveal">the other side of us</span>
      <p class="reveal">Hartline Studios focuses on campaigns, events and content in the music and brands space — blending creative direction, production and instinct.</p></header>
    <section class="svc-list" style="background:var(--sky)">
      <div class="eyebrow" style="color:var(--royal)">Studios services</div>
      <h2 class="reveal" style="color:var(--dark)">Built around collaboration</h2>
      ${D.STUDIOS_SERVICES.map((s,i)=>`<div class="svc-row reveal" style="color:var(--dark);border-color:rgba(39,32,29,.2)"><span class="no" style="color:var(--royal)">0${i+1}</span><span>${esc(s.name)}</span><span class="arr" style="color:var(--royal)">→</span></div>
        <p class="reveal" style="padding:0 .4rem 1rem;color:rgba(39,32,29,.7);max-width:44rem">${esc(s.blurb)}</p>`).join("")}
    </section>
    <section class="feat" style="background:var(--sky)">
      <div class="eyebrow" style="color:var(--royal)">Featured campaigns</div><h2 class="reveal" style="color:var(--dark)">Studios work</h2>
      <div class="feat-grid">${D.STUDIOS_PROJECTS.map((p,i)=>`<div class="cell reveal">${card(p,i+30,i%2===0)}</div>`).join("")}</div>
    </section></div>
  ${footer()}`;
}

function aboutPage(){
  return `
  <header class="page-hero"><div class="eyebrow reveal">About</div>
    <h1 class="reveal">From a garden shed<br>to a creative hub</h1>
    <p class="reveal" style="max-width:46rem">Hartline is a nimble 360° agency built to shape whole campaigns. We bring together standout creatives and a trusted global network — work that feels thoughtful and distinctive, made by good people working well together. No egos, no fuss.</p></header>
  <section class="founders">
    ${[{n:"Ruth Calloway",r:"Co-Founder & Creative Director",h:20},{n:"Maya Fenwick",r:"Co-Founder & Creative Director",h:210}].map((f,i)=>`
    <article class="reveal">${artSVG({title:f.n,client:"Hartline",hue:[f.h,f.h+30]},80+i,false)}
      <h3>${f.n}</h3><p><strong>${f.r}</strong></p>
      <p>Fictional founder profile for this portfolio study — the people, like the campaigns, are invented.</p></article>`).join("")}
  </section>
  <section class="split" style="background:var(--berry)"><div>
    <h2 class="reveal">The right people,<br><span class="script" style="text-transform:none;color:var(--cream)">every time</span></h2>
    <p class="reveal" style="color:rgba(252,242,189,.8)">Every project is built around the right people — collaborators we've trusted on sets across countries and continents.</p>
    <a class="btn reveal" href="#/contact">Work with us →</a></div>
    <div class="reveal">${artSVG(D.PROJECTS[10],10,true)}</div></section>
  ${footer()}`;
}

function contactPage(){
  return `
  <header class="page-hero"><div class="eyebrow reveal">Contact</div>
    <h1 class="reveal">Let's do something<br>great together</h1>
    <p class="reveal">Got a brief? A project? The beginning of an idea? We'd love to hear it.</p>
    <p class="reveal" style="margin-top:2rem">
      <button class="copy-mail" id="copyMail" type="button" aria-label="Copy email address">${esc(D.EMAIL)} <span aria-hidden="true">⧉</span></button>
      <span class="copied" id="copiedMsg" role="status">Copied to clipboard!</span></p>
    <p class="reveal" style="font-size:.9rem">Click to copy email</p></header>
  <section class="split" style="background:var(--cream);color:var(--dark)">
    <div><h2 class="reveal">Based in Soho.<br><span class="script" style="text-transform:none;color:var(--orange)">working everywhere</span></h2>
    <p class="reveal" style="color:rgba(39,32,29,.72)">We are used to working across countries and continents. Wherever you're shooting, we can be there. (Fictional studio details for this study.)</p></div>
    <div class="reveal">${artSVG(D.PROJECTS[3],3,true)}</div></section>
  <section class="promo split"><div>
    <div class="eyebrow" style="color:var(--royal)">Studios</div>
    <h2 class="reveal">Brands, music<br><span class="script">and culture</span></h2>
    <p class="reveal">There's another side to what we do through Hartline Studios.</p>
    <a class="btn reveal" href="#/studios">Discover Studios →</a></div>
    <div class="reveal">${artSVG(D.STUDIOS_PROJECTS[4],44,true)}</div></section>
  ${footer()}`;
}

function privacyPage(){
  return `<header class="page-hero"><div class="eyebrow reveal">Privacy</div>
    <h1 class="reveal" style="font-size:clamp(2.2rem,6vw,5.5rem)">Privacy &amp; attribution</h1>
    <div style="max-width:46rem;color:var(--cream-dim);line-height:1.7;margin-top:1.5rem" class="reveal">
    <p>This independent portfolio version is a private educational study of <a href="https://www.lxlcreative.co.uk/" target="_blank" rel="noopener" style="color:var(--orange);font-weight:700">LxL Creative</a>'s website design and interaction principles. All branding ("Hartline"), project titles, clients, people and artwork on this site are fictional and original to this study; no original LxL campaign photography, logos or copy are republished as our own.</p>
    <p style="margin-top:1rem">No data is collected or sent anywhere: this page runs entirely in your browser, and the copy-email button only places a fictional example address on your clipboard when you click it.</p>
    <p style="margin-top:1rem">Reference research (structure, palette, typography and interaction notes) is documented in the project's research folder, with attribution to the original creators.</p></div></header>
  ${footer()}`;
}

/* ---------- routing ---------- */
const app = $("#app"), veil = $(".veil");
let firstRoute = true;
function route(){
  const hash = location.hash.replace(/^#\/?/, "") || "";
  const parts = hash.split("/").filter(Boolean);
  let html, title = "Hartline — Real craft. Real people. Real results.";
  if(parts.length===0){ html = homePage(); }
  else if(parts[0]==="work" && parts[1]){ const p = D.PROJECTS.find(x=>x.slug===parts[1]); if(p){ html=projectPage(p); title=`${p.title} — Hartline`; } else html=workPage(); }
  else if(parts[0]==="work"){ html=workPage(); title="Our Work — Hartline"; }
  else if(parts[0]==="services"){ html=servicesPage(); title="Services — Hartline"; }
  else if(parts[0]==="service" && parts[1]){ const s=D.SERVICES.find(x=>x.slug===parts[1]); if(s){ html=servicePage(s); title=`${s.name} — Hartline`; } else html=servicesPage(); }
  else if(parts[0]==="studios"){ html=studiosPage(); title="Hartline Studios — Where brands, music & culture meet"; }
  else if(parts[0]==="about"){ html=aboutPage(); title="About — Hartline"; }
  else if(parts[0]==="contact"){ html=contactPage(); title="Get in touch — Hartline"; }
  else if(parts[0]==="privacy"){ html=privacyPage(); title="Privacy — Hartline"; }
  else { html=homePage(); }

  const render = ()=>{
    app.innerHTML = html; document.title = title;
    scrollTo(0,0);
    animateThreads(app); armReveals(app);
    armDrag($(".drag-viewport", app));
    if($("#workGrid")) renderWork("All");
    armTestimonials(); armContact(); armVideoButtons(); armSound();
  };
  if(firstRoute || reduced){ render(); firstRoute=false; }
  else{
    veil.classList.remove("lift"); veil.classList.add("cover");
    setTimeout(()=>{ render(); veil.classList.add("lift"); setTimeout(()=>veil.classList.remove("cover","lift"), 600); }, 560);
  }
}
addEventListener("hashchange", route);

/* ---------- page behaviours ---------- */
function armTestimonials(){
  const box = $("#testiBox"); if(!box) return;
  const q = $("#testiQuote"), cap = $("#testiCap"), dots = $("#testiDots");
  let i = 0, timer;
  dots.innerHTML = D.TESTIMONIALS.map((t,k)=>`<button type="button" role="tab" aria-label="Show testimonial ${k+1}" aria-current="${k===0}"></button>`).join("");
  const show = k => { i=k; q.textContent = "“"+D.TESTIMONIALS[k].quote+"”";
    cap.textContent = `${D.TESTIMONIALS[k].name} — ${D.TESTIMONIALS[k].role}`;
    $$("button",dots).forEach((b,j)=>b.setAttribute("aria-current", j===k)); };
  const cycle = ()=>{ clearInterval(timer); if(!reduced) timer=setInterval(()=>show((i+1)%D.TESTIMONIALS.length), 5200); };
  $$("button",dots).forEach((b,k)=>b.addEventListener("click", ()=>{ show(k); cycle(); }));
  show(0); cycle();
}
function armContact(){
  const btn = $("#copyMail"); if(!btn) return;
  btn.addEventListener("click", async ()=>{
    const msg = $("#copiedMsg");
    try{ await navigator.clipboard.writeText(D.EMAIL); }
    catch(e){ const ta=document.createElement("textarea"); ta.value=D.EMAIL; document.body.appendChild(ta); ta.select(); document.execCommand("copy"); ta.remove(); }
    msg.classList.add("show"); btn.setAttribute("aria-label","Email copied");
    setTimeout(()=>msg.classList.remove("show"), 2600);
  });
}
function armVideoButtons(){
  $$("[data-play]").forEach(btn=>btn.addEventListener("click", ()=>{
    const v = btn.parentElement.querySelector("video");
    if(v.paused){ v.play().catch(()=>{}); btn.style.opacity=0; btn.textContent="Playing…"; }
    else { v.pause(); btn.style.opacity=1; btn.textContent="▶ Play film"; }
  }));
}
let audioCtx=null, hum=null;
function armSound(){
  const btn = $("#soundToggle"); if(!btn) return;
  btn.addEventListener("click", ()=>{
    const on = btn.getAttribute("aria-pressed")==="true";
    if(!audioCtx) audioCtx = new (window.AudioContext||window.webkitAudioContext)();
    if(on){ hum.stop(); hum=null; btn.setAttribute("aria-pressed","false"); btn.textContent="Off — toggle ambient hum"; }
    else{
      const o=audioCtx.createOscillator(), g=audioCtx.createGain(), f=audioCtx.createBiquadFilter();
      o.type="sine"; o.frequency.value=82; f.type="lowpass"; f.frequency.value=220;
      g.gain.value=0.0001; g.gain.exponentialRampToValueAtTime(.06, audioCtx.currentTime+1.2);
      o.connect(f).connect(g).connect(audioCtx.destination); o.start();
      hum={stop:()=>{ g.gain.exponentialRampToValueAtTime(.0001, audioCtx.currentTime+.6); setTimeout(()=>o.stop(),700); }};
      btn.setAttribute("aria-pressed","true"); btn.textContent="On — ambient hum playing";
    }
  });
}
document.addEventListener("click", e=>{
  const f = e.target.closest("[data-filter]");
  if(f){ $$("[data-filter]").forEach(b=>b.setAttribute("aria-pressed", b===f)); renderWork(f.dataset.filter); }
});
armNav();
route();
})();
