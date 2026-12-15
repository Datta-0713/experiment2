var OdynCode=(()=>{
gsap.registerPlugin(CustomEase,DrawSVGPlugin,ScrollTrigger,Observer,Flip,SplitText,ScrollToPlugin,Draggable,InertiaPlugin),ScrollTrigger.config({
ignoreMobileResize:!0}
),history.scrollRestoration="manual";
var $=null,K=document,Re=!1,ge=null,oe=typeof window.Lenis<"u",Ae=typeof window.ScrollTrigger<"u",Ve="(min-width: 992px)",xe=()=>window.matchMedia(Ve).matches,Ie=window.matchMedia("(prefers-reduced-motion: reduce)"),V=Ie.matches;
Ie.addEventListener?.("change",n=>V=n.matches),Ie.addListener?.(n=>V=n.matches);
var J=n=>!!K.querySelector(n),Kt=.05,Ze=.6;
CustomEase.create("osmo","0.625, 0.05, 0, 1"),CustomEase.create("jump","M0,0 C0.35,1.5 0.6,1 1,1"),gsap.defaults({
ease:"osmo",duration:Ze}
);
function We(){
at(),!Re&&(Re=!0,document.querySelector("[data-draw-line]")&&ft(),document.querySelector("[data-nav-dropdowns]")&&gt(),document.querySelector("[data-nav-toggle]")&&pt(),document.querySelector("[data-cursor]")&&Ht())}
function Je(n){
K=n||document,Ne(),J("[data-toast-wrap]")&&qt(),J("[data-stacking-cards-init]")&&Ge()}
function et(n){
K=n||document,J("[data-animate-theme-to]")&&ht(),J("[data-nav-theme]")&&mt(),J("[data-hero-swap]")&&vt(),J("[data-nav-logo-trigger]")&&yt(),J("[data-draw-svg]")&&At(),J("[data-current-year]")&&Ct(),J("[data-bunny-player-init]")&&xt(),J("[data-cursor-zone]")&&Mt(),J("[data-cms-next]")&&Dt(),J("[data-momentum-hover]")&&Ft(),J("[data-copy-clipboard]")&&Ot(),J("[data-draw]")&&Nt(),J("[data-team-cycle]")&&Bt(),J("[data-video-on-hover]")&&zt(),J("[data-bg-zoom-init]")&&pe("[data-bg-zoom-init]",Ce),J("[data-media-stack]")&&pe("[data-media-stack]",Et),J("[data-testimonial-wrap]")&&pe("[data-testimonial-wrap]",kt),J("[data-multi-image]")&&pe("[data-multi-image]",_t),J("[data-bunny-background-init]")&&pe("[data-bunny-background-init]",wt),J("[data-mute-toggle]")&&pe("[data-mute-toggle]",bt),J("[data-image-cycle]")&&pe("[data-image-cycle]",St),J("[data-featured]")&&pe("[data-featured]",Tt),J("[data-feature-pills-init]")&&pe("[data-feature-pills-init]",Lt),J("[data-mini-showreel-open]")&&pe("[data-mini-showreel-open]",Pt),oe&&$.resize(),Ae&&ScrollTrigger.refresh(),K.addEventListener("focusin",ut,{
once:!0}
)}
function tt(n){
let a=document.querySelector(".nav_wrap"),s=n,r=n.querySelectorAll("[data-enter-item]:not([data-lcp-critical])"),e=gsap.timeline();
return e.call(()=>{
Me(n)}
,null,0),e.call(De,[n],0),e.call(Fe,[n],0),e.set(s,{
opacity:1,autoAlpha:1}
,0),a&&e.set(a,{
opacity:1,autoAlpha:1}
,0),V?(r.length&&e.set(r,{
yPercent:0,autoAlpha:1}
,0),e):(r.length&&e.fromTo(r,{
yPercent:25,autoAlpha:0}
,{
yPercent:0,autoAlpha:1,ease:"osmo",duration:.75,stagger:.05}
,.15),e)}
function nt(n,a){
let s=document.querySelector("[data-transition-wrap]"),r=s?.querySelectorAll("svg path"),e=document.querySelector("[data-nav-injected]");
if(s){
let l=a?.dataset?.pageTheme||"dark";
s.dataset.transitionTheme=l}
let i=gsap.timeline({
onComplete:()=>{
Ae&&ScrollTrigger.getAll().forEach(l=>{
l.trigger&&n.contains(l.trigger)&&l.kill()}
),n.remove(),e&&e.removeAttribute("data-nav-injected")}
}
);
return V||!r?.length?(e&&i.set(e,{
autoAlpha:1}
,0),i.set(n,{
autoAlpha:0}
)):(i.set(a,{
autoAlpha:0}
,0),i.set(r,{
strokeWidth:"5%",drawSVG:"0% 0%"}
),i.to(r,{
duration:1,drawSVG:"0% 85%",ease:"Power1.easeInOut"}
),i.to(r,{
strokeWidth:"30%",duration:.75,ease:"Power1.easeInOut"}
,"< 0.25"),e&&i.set(e,{
autoAlpha:1}
,">-0.1"),i)}
function rt(n){
let s=document.querySelector("[data-transition-wrap]").querySelectorAll("svg path"),r=gsap.timeline();
return r.call(ot,[n],.5),V?(r.set(n,{
autoAlpha:1,opacity:1}
),r.add("pageReady"),r.call(Ne,null,"pageReady"),r.call(De,[n],"pageReady"),r.call(Fe,[n],"pageReady"),r.call(Me,[n],"pageReady"),new Promise(e=>r.call(e,null,"pageReady"))):(r.add("startEnter",1),r.set(n,{
autoAlpha:1,opacity:1}
,"startEnter"),r.set(s,{
drawSVG:"0% 100%"}
),r.to(s,{
duration:1.25,drawSVG:"100% 100%",strokeWidth:"5%",ease:"Power1.easeInOut"}
,"startEnter"),r.call(Ne,null,"startEnter+=0.4"),r.call(De,[n],"startEnter+=0.4"),r.call(Fe,[n],"startEnter+=0.4"),r.fromTo(n.querySelectorAll("[data-enter-item]"),{
yPercent:25,autoAlpha:0}
,{
yPercent:0,autoAlpha:1,ease:"osmo",duration:.75,stagger:.05}
,"<0.75"),r.add("pageReady"),r.call(Me,[n],"pageReady"),new Promise(e=>{
r.call(e,null,"pageReady")}
))}
barba.hooks.beforeEnter(n=>{
dt(),gsap.set(n.next.container,{
position:"fixed",top:0,left:0,right:0}
),$&&typeof $.stop=="function"&&$.stop(),ge=null,st(n),Je(n.next.container),Wt(n.next.container)}
),barba.hooks.enter(n=>{
it(n)}
),barba.hooks.afterEnter(async n=>{
et(n.next.container),oe&&!ge&&$.start(),Ke=!1}
),barba.init({
debug:!1,timeout:7e3,preventRunning:!0,transitions:[{
name:"default",sync:!0,async once(n){
return We(),tt(n.next.container)}
,async leave(n){
return nt(n.current.container,n.next.container)}
,async enter(n){
return rt(n.next.container)}
}
]}
);
var Ye={
dark:{
nav:"dark",transition:"default"}
,light:{
nav:"light",transition:"default"}
,berry:{
nav:"dark",transition:"default"}
,studios:{
nav:"light",transition:"studios"}
}
;
function ot(n){
let a=n?.dataset?.pageTheme||"dark",s=Ye[a]||Ye.dark;
if(gsap.killTweensOf("body"),typeof colorThemes<"u"){
let i=colorThemes.getTheme(a);
i&&gsap.to("body",{
...i,duration:.6,ease:"none"}
)}
document.body.dataset.pageTheme=a;
let r=document.querySelector("[data-theme-transition]");
r&&(r.dataset.themeTransition=s.transition);
let e=document.querySelector("[data-theme-nav]");
e&&(e.dataset.themeNav=s.nav)}
function at(){
$||oe&&($=new Lenis({
lerp:.165,wheelMultiplier:1.25}
),Ae&&$.on("scroll",ScrollTrigger.update),gsap.ticker.add(n=>{
$.raf(n*1e3)}
),gsap.ticker.lagSmoothing(0))}
function Me(n){
window.scrollTo(0,0),gsap.set(n,{
clearProps:"position,top,left,right"}
),oe&&($.resize(),ge||$.start())}
function Se(n,a){
let s=innerWidth,r;
return function(...e){
clearTimeout(r),r=setTimeout(()=>{
innerWidth!==s&&(s=innerWidth,n.apply(this,e))}
,a)}
}
function it(n){
var a=document.createElement("template");
a.innerHTML=n.next.html.trim();
var s=a.content.querySelectorAll("[data-barba-update]"),r=document.querySelectorAll("nav [data-barba-update]");
r.forEach(function(e,i){
var l=s[i];
if(l){
var f=l.getAttribute("aria-current");
f!==null?e.setAttribute("aria-current",f):e.removeAttribute("aria-current");
var d=l.getAttribute("class")||"";
e.setAttribute("class",d)}
}
)}
var ve=!1;
function Te(n,{
animate:a=!0}
={
}
){
let s=document.querySelector("[data-nav-logo]");
if(!s)return;
if(!xe()){
gsap.set(s,{
autoAlpha:1,y:0}
);
return}
let r=a&&!V?.65:0;
gsap.to(s,{
autoAlpha:n?1:0,y:n||V?0:-16,duration:r,ease:"osmo",overwrite:"auto"}
)}
function _e(){
if(!xe())return!0;
let n=K.querySelector("[data-nav-logo-trigger]");
return!n||!n.isConnected?!0:n.getBoundingClientRect().bottom<=0}
function st(n){
if(document.querySelector("[data-nav-dropdowns]"))return;
let a=document.createElement("template");
a.innerHTML=n.next.html.trim();
let s=a.content.querySelector("[data-nav-dropdowns]");
if(!s)return;
s.setAttribute("data-nav-injected","true"),gsap.set(s,{
autoAlpha:0}
);
let r=n.current.container,e=r.parentNode;
e?e.insertBefore(s,r):document.body.prepend(s),Re=!1,We()}
var lt={
creative:"Creative \u2014 home",studios:"Studios \u2014 home"}
;
function De(n){
let a=document.querySelector("[data-nav-logo]");
if(!a)return;
let s=n?.dataset?.pageTheme==="studios"?"studios":"creative";
if(a.dataset.navLogoVariant===s)return;
a.dataset.navLogoVariant=s;
let r=lt[s];
r&&a.setAttribute("aria-label",r)}
function Fe(n){
let a=document.querySelector("[data-nav-dropdowns]");
if(!a)return;
let s=n?.dataset?.pageTheme==="studios"?"studios":"creative";
a.dataset.navVariant!==s&&(a.dataset.navVariant=s)}
var Oe=[],Le=[];
function pe(n,a,{
rootMargin:s="200px 0px"}
={
}
){
let r=K,e=r.querySelectorAll(n);
if(!e.length)return;
let i=!1,l=()=>{
if(i)return;
i=!0;
let d=K;
K=r,a(r),K=d}
;
if(Le.push(l),typeof IntersectionObserver>"u"){
l();
return}
let f=new IntersectionObserver((d,g)=>{
for(let o of d){
if(!o.target.isConnected){
g.unobserve(o.target);
continue}
if(o.isIntersecting){
g.disconnect(),l();
return}
}
}
,{
rootMargin:s}
);
e.forEach(d=>f.observe(d)),Oe.push(f)}
var ct="https://cdn.jsdelivr.net/npm/hls.js@1.6.11/dist/hls.min.js",ke=null;
function Xe(){
return typeof window.Hls<"u"?Promise.resolve(window.Hls):ke||(ke=new Promise((n,a)=>{
let s=document.createElement("script");
s.src=ct,s.async=!0,s.onload=()=>n(window.Hls),s.onerror=()=>{
ke=null,a(new Error("Failed to load hls.js"))}
,document.head.appendChild(s)}
),ke)}
function ut(){
if(!Le.length)return;
let n=Le;
Le=[],n.forEach(a=>a())}
function dt(){
Oe.forEach(n=>n.disconnect()),Oe=[],Le=[]}
function ft(){
let n=['<svg width="310" height="40" viewBox="0 0 310 40" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M3 19.1852C24 23.3333 46 16.074 68 8.81479C90 1.55553 113 0.518491 136 9.85182C160 20.2222 185 27.4815 213 22.2963C242 17.1111 269 4.66664 307 7.77775" stroke="currentColor" stroke-width="8" stroke-linecap="round"/></svg>','<svg width="310" height="40" viewBox="0 0 310 40" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M3 15.5556C19 5.18522 36 3.11115 53 9.33337C70 15.5556 86 23.8519 104 21.7778C122 19.7037 135 7.2593 154 4.14818C174 1.03707 189 11.4074 206 18.6667C222 25.926 241 26.963 261 18.6667C280 11.4074 294 5.18522 306 9.33337" stroke="currentColor" stroke-width="8" stroke-linecap="round"/></svg>','<svg width="310" height="40" viewBox="0 0 310 40" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M3 22C33 13 62 5.99999 89 8.99999C115 12 140 23 168 24C197 25 223 13 249 6.99999C270 1.99999 289 1.99999 307 7.99999" stroke="currentColor" stroke-width="8" stroke-linecap="round"/></svg>','<svg width="310" height="40" viewBox="0 0 310 40" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M3.00049 18.7559C59.0409 6.21191 108.94 1.82152 155.768 4.33031C184.94 6.21191 204.899 9.3479 217.95 13.1111C228.697 16.2471 233.304 20.0103 227.93 23.7735C219.485 30.0455 201.061 30.6727 187.243 25.6551C174.96 21.2647 174.192 13.7383 186.475 8.0935C204.132 0.567122 242.516 1.19432 307 11.2295" stroke="currentColor" stroke-width="8" stroke-linecap="round"/></svg>','<svg width="310" height="40" viewBox="0 0 310 40" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M3 13.8387C73.9333 9.70968 133.72 6.09677 178.813 6.09677C188.947 6.09677 193 7.12903 193.507 8.67742C194.013 10.7419 190.467 13.8387 183.88 19C225.427 10.7419 261.907 4.03226 307 3" stroke="currentColor" stroke-width="8" stroke-linecap="round"/></svg>'];
function a(r){
r.setAttribute("preserveAspectRatio","none"),r.querySelectorAll("path").forEach(e=>{
e.setAttribute("stroke","currentColor")}
)}
let s=null;
document.querySelectorAll("[data-draw-line]").forEach(r=>{
let e=r.querySelector("[data-draw-line-box]");
if(!e)return;
if(V){
r.addEventListener("mouseenter",()=>{
if(e.firstChild)return;
s===null&&(s=Math.floor(Math.random()*n.length)),e.innerHTML=n[s];
let f=e.querySelector("svg");
f&&a(f),s=(s+1)%n.length}
),r.addEventListener("mouseleave",()=>{
e.innerHTML=""}
);
return}
let i=null,l=null;
r.addEventListener("mouseenter",()=>{
if(i&&i.isActive())return;
l&&l.isActive()&&l.kill(),s===null&&(s=Math.floor(Math.random()*n.length)),e.innerHTML=n[s];
let f=e.querySelector("svg");
if(f){
a(f);
let d=f.querySelector("path");
d&&(gsap.set(d,{
drawSVG:"0%"}
),i=gsap.to(d,{
duration:.5,drawSVG:"100%",ease:"power2.inOut",onComplete:()=>{
i=null}
}
))}
s=(s+1)%n.length}
),r.addEventListener("mouseleave",()=>{
let f=e.querySelector("path");
if(!f)return;
let d=()=>{
l&&l.isActive()||(l=gsap.to(f,{
duration:.5,drawSVG:"100% 100%",ease:"power2.inOut",onComplete:()=>{
l=null,e.innerHTML=""}
}
))}
;
i&&i.isActive()?i.eventCallback("onComplete",d):d()}
)}
)}
function gt(){
let n=document.querySelector("[data-nav-dropdowns]");
if(!n)return;
gsap.matchMedia().add("(min-width: 768px)",()=>{
let s=Array.from(n.querySelectorAll("[data-nav-link]")),r=Array.from(n.querySelectorAll("[data-nav-dropdown-trigger]")),e=n.querySelector("[data-nav-overlay]");
if(!r.length)return;
let i=90,l=150,f=.4,d=new Map;
if(r.forEach(p=>{
let u=p.dataset.navDropdownTrigger,y=n.querySelector(`[data-nav-dropdown="${
u}
"]`);
if(!u||!y)return;
let N=y.querySelector("[data-nav-dropdown-bg]"),B=Array.from(y.querySelectorAll("[data-nav-dropdown-item]"));
d.set(u,{
key:u,trigger:p,dropdown:y,bg:N,items:B,height:0}
)}
),!d.size)return;
let g=null,o=null,c=!1,t=!1,h=!1,w=null,C=null,S=null;
function v(p){
return p instanceof Element?!!p.closest("[data-nav-dropdown-trigger], [data-nav-dropdown]"):!1}
function x(...p){
return p.flatMap(u=>u?[u.bg,...u.items].filter(Boolean):[])}
function k(p){
if(!p?.bg)return 0;
let{
dropdown:u,bg:y}
=p,N=u.style.display,B=u.style.visibility,D=u.style.pointerEvents,z=y.style.height;
getComputedStyle(u).display==="none"&&(u.style.display="block"),u.style.visibility="hidden",u.style.pointerEvents="none",y.style.height="auto";
let Z=Math.ceil(y.offsetHeight||y.scrollHeight||0);
return y.style.height=z,u.style.display=N,u.style.visibility=B,u.style.pointerEvents=D,Z}
function R(){
d.forEach(p=>{
p.height=k(p)}
)}
function P(){
if(w){
let p=w.eventCallback("onComplete");
w.kill(),typeof p=="function"&&p()}
w=null}
function b(){
clearTimeout(C),clearTimeout(S),C=null,S=null}
function E(){
t||(t=!0,ge||(ge="nav-dropdown",h=!0),oe&&$&&$.stop(),document.documentElement.style.overflow="hidden")}
function T(){
t&&(t=!1,h&&ge==="nav-dropdown"&&(ge=null),h=!1,ge||(oe&&$&&$.start(),document.documentElement.style.overflow=""))}
function L(p,u){
gsap.set(p,{
visibility:u?"visible":"hidden",pointerEvents:u?"auto":"none"}
)}
function I(){
let p=o||g,u=p?d.get(p)?.trigger:null;
n.dataset.navActiveDropdown=g||"",s.forEach(y=>{
let N=u?y===u?1:f:1;
gsap.to(y,{
opacity:N,duration:V?0:.3,ease:"power2.out",overwrite:"auto"}
)}
)}
function _(){
if(!e)return;
let p=g!==null;
p!==c&&(c=p,gsap.to(e,{
autoAlpha:p?1:0,duration:V?0:.4,ease:"osmo",overwrite:"auto"}
))}
function H(p){
p&&(gsap.killTweensOf(x(p)),p.bg&&gsap.set(p.bg,{
scaleX:1,scaleY:0,height:"auto",transformOrigin:"top right"}
),p.items.length&&gsap.set(p.items,{
yPercent:40,autoAlpha:0}
))}
function m(p){
let u=d.get(p);
if(u){
if(g===p){
o=null,I();
return}
if(g!==null){
q(p);
return}
if(clearTimeout(C),clearTimeout(S),g=p,o=null,P(),u.height=k(u)||u.height,u.trigger.setAttribute("aria-expanded","true"),L(u.dropdown,!0),I(),_(),E(),H(u),V){
u.bg&&gsap.set(u.bg,{
scaleY:1}
),u.items.length&&gsap.set(u.items,{
yPercent:0,autoAlpha:1}
);
return}
w=gsap.timeline({
defaults:{
overwrite:!0}
,onComplete:()=>{
w=null}
}
),u.bg&&w.to(u.bg,{
scaleY:1,duration:.5,ease:"osmo"}
,0),u.items.length&&w.to(u.items,{
yPercent:0,autoAlpha:1,duration:.5,stagger:.05,ease:"power2.out"}
,.18)}
}
function q(p){
if(g===p)return;
let u=d.get(g),y=d.get(p);
if(!u||!y)return;
clearTimeout(C),clearTimeout(S),g=p,o=null,P(),gsap.killTweensOf(x(u,y)),u.trigger.setAttribute("aria-expanded","false"),y.trigger.setAttribute("aria-expanded","true"),L(u.dropdown,!1),L(y.dropdown,!0),I(),_(),E(),u.height=k(u)||u.height,y.height=k(y)||y.height;
let N=u.height||y.height,B=y.height;
if(H(u),V){
y.bg&&gsap.set(y.bg,{
scaleY:1,height:"auto"}
),y.items.length&&gsap.set(y.items,{
yPercent:0,autoAlpha:1}
);
return}
y.bg&&gsap.set(y.bg,{
scaleX:1,scaleY:1,height:N||"auto",transformOrigin:"top right"}
),y.items.length&&gsap.set(y.items,{
yPercent:40,autoAlpha:0}
),w=gsap.timeline({
defaults:{
overwrite:!0}
,onComplete:()=>{
y.bg&&gsap.set(y.bg,{
height:"auto"}
),w=null}
}
),y.bg&&B&&w.to(y.bg,{
height:B,duration:.4,ease:"osmo"}
,0),y.items.length&&w.to(y.items,{
yPercent:0,autoAlpha:1,duration:.4,stagger:.04,ease:"power2.out"}
,.08)}
function A(){
if(clearTimeout(C),C=null,o=null,g===null){
I(),_(),T();
return}
let p=g,u=d.get(p);
if(!u)return;
g=null,P(),gsap.killTweensOf(x(u)),u.trigger.setAttribute("aria-expanded","false"),I(),_(),T();
let y=()=>{
L(u.dropdown,!1),H(u),w=null}
;
if(V){
y();
return}
w=gsap.timeline({
defaults:{
overwrite:!0}
,onComplete:y}
),u.items.length&&w.to(u.items,{
autoAlpha:0,duration:.18,ease:"power1.out"}
,0),u.bg&&w.to(u.bg,{
scaleY:0,duration:.35,ease:"osmo"}
,.08)}
function M(p){
if(clearTimeout(S),clearTimeout(C),o=p,I(),g!==null){
m(p);
return}
C=setTimeout(()=>{
m(p)}
,i)}
function W(){
clearTimeout(C),clearTimeout(S),o=null,I(),S=setTimeout(()=>{
A()}
,l)}
R(),d.forEach(p=>{
p.trigger.setAttribute("aria-expanded","false"),L(p.dropdown,!1),H(p)}
),e&&gsap.set(e,{
autoAlpha:0}
);
let F=Se(()=>{
R()}
,200);
window.addEventListener("resize",F);
let Y=[];
d.forEach((p,u)=>{
let{
trigger:y,dropdown:N}
=p,B=()=>M(u),D=ne=>{
v(ne.relatedTarget)||W()}
,z=()=>{
clearTimeout(S)}
,G=ne=>{
v(ne.relatedTarget)||W()}
,Z=()=>{
b(),g===u?A():m(u)}
,re=ne=>{
ne.target.closest("a[href]")&&(b(),A())}
;
y.addEventListener("mouseenter",B),y.addEventListener("mouseleave",D),y.addEventListener("click",Z),N.addEventListener("mouseenter",z),N.addEventListener("mouseleave",G),N.addEventListener("click",re),Y.push({
trigger:y,dropdown:N,onTriggerEnter:B,onTriggerLeave:D,onClick:Z,onDropdownEnter:z,onDropdownLeave:G,onDropdownLinkClick:re}
)}
);
let U=p=>{
p.target.closest("a[href]")&&(p.target.closest("[data-nav-dropdown]")||p.target.closest("[data-nav-dropdown-trigger]")||(g!==null||o!==null)&&(b(),A()))}
;
n.addEventListener("click",U);
let j=p=>{
b();
let u=p.target.closest("[data-nav-dropdown-trigger]"),y=p.target.closest("[data-nav-dropdown]");
if(u){
m(u.dataset.navDropdownTrigger);
return}
if(y){
m(y.dataset.navDropdown);
return}
A()}
,Q=p=>{
n.contains(p.relatedTarget)||(b(),A())}
,O=p=>{
if(p.key!=="Escape"||g===null&&o===null)return;
let u=g?d.get(g)?.trigger:null;
b(),A(),u&&u.focus()}
;
return n.addEventListener("focusin",j),n.addEventListener("focusout",Q),document.addEventListener("keydown",O),()=>{
b(),P(),T(),window.removeEventListener("resize",F),n.removeEventListener("click",U),n.removeEventListener("focusin",j),n.removeEventListener("focusout",Q),document.removeEventListener("keydown",O),Y.forEach(p=>{
p.trigger.removeEventListener("mouseenter",p.onTriggerEnter),p.trigger.removeEventListener("mouseleave",p.onTriggerLeave),p.trigger.removeEventListener("click",p.onClick),p.dropdown.removeEventListener("mouseenter",p.onDropdownEnter),p.dropdown.removeEventListener("mouseleave",p.onDropdownLeave),p.dropdown.removeEventListener("click",p.onDropdownLinkClick)}
),d.forEach(p=>{
p.trigger.setAttribute("aria-expanded","false"),gsap.killTweensOf(x(p)),gsap.set(p.dropdown,{
clearProps:"visibility,pointerEvents,display"}
),p.bg&&gsap.set(p.bg,{
clearProps:"all"}
),p.items.length&&gsap.set(p.items,{
clearProps:"all"}
)}
),s.forEach(p=>gsap.set(p,{
clearProps:"opacity"}
)),e&&gsap.set(e,{
clearProps:"opacity,visibility"}
),g=null,o=null}
}
)}
function pt(){
let n=document.querySelector("[data-nav-dropdowns]");
if(!n)return;
gsap.matchMedia().add("(max-width: 767px)",()=>{
let s=n.querySelector("[data-nav-toggle]"),r=n.querySelector("[data-nav-mobile]"),e=n.querySelector("[data-nav-mobile-bg]"),i=n.querySelector("[data-nav-overlay]"),l=r?r.querySelectorAll("[data-nav-mobile-item]"):[],f=s?.querySelector('[data-nav-toggle-line="top"]'),d=s?.querySelector('[data-nav-toggle-line="bottom"]'),g=r?r.querySelectorAll("[data-nav-mobile-accordion-trigger]"):[];
if(!s||!r||!e||!f||!d)return;
let o=!1,c=null,t=new Map;
V?(gsap.set(e,{
height:0,borderRadius:"0rem"}
),gsap.set(l,{
yPercent:80,autoAlpha:0}
),i&&gsap.set(i,{
autoAlpha:0}
)):(gsap.set(e,{
height:0,borderRadius:"0rem"}
),gsap.set(l,{
yPercent:80,autoAlpha:0}
),i&&gsap.set(i,{
autoAlpha:0}
)),gsap.set(r,{
visibility:"hidden",pointerEvents:"none"}
);
function h(E=!0){
g.forEach(T=>{
t.get(T)?.open&&v(T,E)}
)}
function w(){
if(!o){
if(o=!0,c&&c.kill(),s.setAttribute("aria-expanded","true"),s.setAttribute("aria-label","Close menu"),gsap.set(r,{
visibility:"visible",pointerEvents:"auto"}
),oe&&$&&$.stop(),document.documentElement.style.overflow="hidden",!ve&&!_e()&&(ve=!0,Te(!0)),V){
gsap.set(e,{
height:"auto",borderRadius:"1.25rem"}
),gsap.set(l,{
yPercent:0,autoAlpha:1}
),i&&gsap.set(i,{
autoAlpha:1}
),gsap.set(f,{
y:"0.1875rem",rotate:45}
),gsap.set(d,{
y:"-0.1875rem",rotate:-45}
);
return}
c=gsap.timeline(),c.to([f,d],{
y:(E,T)=>T.dataset.navToggleLine==="top"?"0.1875rem":"-0.1875rem",duration:.25,ease:"osmo"}
,0),c.to(f,{
rotate:45,duration:.3,ease:"osmo"}
,.1875),c.to(d,{
rotate:-45,duration:.3,ease:"osmo"}
,.1875),i&&c.to(i,{
autoAlpha:1,duration:.4,ease:"osmo"}
,0),c.to(e,{
height:"auto",borderRadius:"1.25rem",duration:.6,ease:"jump",onComplete:()=>{
gsap.set(e,{
height:"auto"}
)}
}
,0),l.length&&c.fromTo(l,{
yPercent:80,autoAlpha:0}
,{
yPercent:0,autoAlpha:1,duration:.75,stagger:.05,ease:"jump"}
,"-=0.25")}
}
function C(){
if(!o)return;
o=!1,c&&c.kill(),s.setAttribute("aria-expanded","false"),s.setAttribute("aria-label","Open menu"),oe&&$&&$.start(),document.documentElement.style.overflow="",ve&&(ve=!1,_e()||Te(!1));
let E=()=>{
gsap.set(r,{
visibility:"hidden",pointerEvents:"none"}
),h(!0),gsap.set(e,{
height:0,borderRadius:"0rem"}
),gsap.set(l,{
yPercent:80,autoAlpha:0}
),c=null}
;
if(V){
gsap.set(e,{
height:0,borderRadius:"0rem"}
),gsap.set(l,{
yPercent:80,autoAlpha:0}
),i&&gsap.set(i,{
autoAlpha:0}
),gsap.set([f,d],{
rotate:0,y:0}
),E();
return}
gsap.set(e,{
height:e.offsetHeight}
),c=gsap.timeline({
onComplete:E}
),l.length&&c.to(l,{
autoAlpha:0,duration:.25,ease:"osmo"}
,0),c.to(e,{
height:0,duration:.5,ease:"osmo"}
,.1),i&&c.to(i,{
autoAlpha:0,duration:.4,ease:"osmo"}
,.1),c.to([f,d],{
rotate:0,duration:.3,ease:"osmo"}
,0),c.to([f,d],{
y:0,duration:.3,ease:"osmo"}
,.3),c.set(l,{
yPercent:80,autoAlpha:0}
)}
function S(E){
let T=E.getAttribute("aria-controls"),L=document.getElementById(T);
if(!L)return;
let I=t.get(E)||{
open:!1,tl:null}
;
if(I.open)return;
I.open=!0,t.set(E,I),E.setAttribute("aria-expanded","true"),gsap.set(L,{
display:"block",visibility:"visible"}
);
let _=L.querySelectorAll("[data-nav-mobile-accordion-item]");
if(I.tl&&I.tl.kill(),V){
gsap.set(L,{
height:"auto"}
),gsap.set(_,{
autoAlpha:1}
);
return}
gsap.set(L,{
height:"auto"}
);
let H=L.offsetHeight;
gsap.set(L,{
height:0}
),gsap.set(_,{
autoAlpha:0}
),I.tl=gsap.timeline({
onComplete:()=>{
gsap.set(L,{
height:"auto"}
),I.tl=null}
}
),I.tl.to(L,{
height:H,duration:.4,ease:"osmo"}
),I.tl.to(_,{
autoAlpha:1,duration:.3,ease:"osmo"}
,"-=0.2")}
function v(E,T=!1){
let L=E.getAttribute("aria-controls"),I=document.getElementById(L);
if(!I)return;
let _=t.get(E)||{
open:!1,tl:null}
;
if(!_.open)return;
_.open=!1,t.set(E,_),E.setAttribute("aria-expanded","false");
let H=I.querySelectorAll("[data-nav-mobile-accordion-item]");
_.tl&&_.tl.kill();
let m=()=>{
gsap.set(I,{
display:"none",visibility:"hidden",clearProps:"height"}
),_.tl=null}
;
if(V||T){
gsap.set(H,{
autoAlpha:0}
),gsap.set(I,{
height:0}
),m();
return}
let q=I.offsetHeight;
gsap.set(I,{
height:q}
),_.tl=gsap.timeline({
onComplete:m}
),_.tl.to(H,{
autoAlpha:0,duration:.2,ease:"osmo"}
),_.tl.to(I,{
height:0,duration:.35,ease:"osmo"}
,"-=0.1")}
function x(E){
t.get(E)?.open?v(E):S(E)}
let k=()=>{
o?C():w()}
,R=()=>C(),P=E=>{
E.target.closest("a[href]")&&C()}
,b=[];
return s.addEventListener("click",k),i&&i.addEventListener("click",R),r.addEventListener("click",P),g.forEach(E=>{
let T=()=>x(E);
E.addEventListener("click",T),b.push({
trigger:E,handler:T}
)}
),()=>{
c&&c.kill(),t.forEach(E=>{
E.tl&&E.tl.kill()}
),t.clear(),s.removeEventListener("click",k),i&&i.removeEventListener("click",R),r.removeEventListener("click",P),b.forEach(({
trigger:E,handler:T}
)=>{
E.removeEventListener("click",T)}
),oe&&$&&$.start(),document.documentElement.style.overflow="",ve&&(ve=!1,_e()||Te(!1,{
animate:!1}
)),gsap.set([r,e,i,f,d],{
clearProps:"all"}
),gsap.set(l,{
clearProps:"all"}
),s.setAttribute("aria-expanded","false"),s.setAttribute("aria-label","Open menu"),g.forEach(E=>{
E.setAttribute("aria-expanded","false");
let T=E.getAttribute("aria-controls"),L=document.getElementById(T);
if(L){
gsap.set(L,{
display:"none",visibility:"hidden",clearProps:"height"}
);
let I=L.querySelectorAll("[data-nav-mobile-accordion-item]");
gsap.set(I,{
clearProps:"all"}
)}
}
)}
}
)}
function ht(){
let n=K.querySelectorAll("[data-animate-theme-to]");
if(!n.length)return;
let a="top center",s="bottom center";
function r(){
n.forEach(e=>{
let i=e.dataset.animateThemeTo;
if(!i)return;
let l=e.dataset.animateThemeStart||a,f=e.dataset.animateThemeEnd||s;
ScrollTrigger.create({
trigger:e,start:l,end:f,onToggle:({
isActive:d}
)=>{
d&&(gsap.to("body",{
...colorThemes.getTheme(i)}
),document.body.dataset.pageTheme=i)}
}
)}
)}
typeof colorThemes<"u"?r():document.addEventListener("colorThemesReady",r,{
once:!0}
)}
function mt(){
let n=document.querySelector("[data-theme-nav]");
if(!n)return;
let a=K.querySelectorAll("[data-nav-theme]");
if(!a.length)return;
let s=n.dataset.themeNav,r="top top",e="bottom top";
a.forEach(i=>{
let l=i.dataset.navTheme;
if(!l)return;
let f=i.dataset.navThemeStart||r,d=i.dataset.navThemeEnd||e;
ScrollTrigger.create({
trigger:i,start:f,end:d,onToggle:({
isActive:g}
)=>{
n.dataset.themeNav=g?l:s}
}
)}
)}
function vt(){
let n=K.querySelector("[data-hero-swap]");
if(!n)return;
let a=Array.from(n.querySelectorAll("[data-hero-swap-image]"));
if(a.length<2)return;
let s=3,r=2,e=1500,i=500,l=0,f=0,d,g=S=>S.matches("img")?S:S.querySelector("img"),o=S=>(S.getAttribute("src")||"").startsWith("data:image"),c=S=>{
let v=g(S);
if(!v)return Promise.resolve();
let x=!!v.getAttribute("src")&&!o(v),k=!!(v.dataset.src||v.dataset.srcset);
return x||v.dataset.heroLoaded==="true"||!k?(v.dataset.heroLoaded="true",Promise.resolve()):new Promise(R=>{
let P=!1,b=()=>{
P||(P=!0,v.dataset.heroLoaded="true",v.removeEventListener("load",b),v.removeEventListener("error",b),R())}
;
v.addEventListener("load",b),v.addEventListener("error",b),v.dataset.sizes&&(v.sizes=v.dataset.sizes),v.dataset.srcset&&(v.srcset=v.dataset.srcset),v.dataset.src&&(v.src=v.dataset.src),window.setTimeout(b,8e3)}
)}
;
a.forEach((S,v)=>{
gsap.set(S,{
autoAlpha:v===0?1:0,pointerEvents:v===0?"auto":"none"}
)}
),c(a[0]),c(a[1]);
let t=async S=>{
let v=Math.min(Math.max(S,0),a.length-1);
if(v===l)return;
let x=++f,k=a[l],R=a[v];
await c(R),!(x!==f||!n.isConnected)&&(gsap.set(k,{
autoAlpha:0,pointerEvents:"none"}
),gsap.set(R,{
autoAlpha:1,pointerEvents:"auto"}
),l=v)}
;
if(V)return;
if(window.matchMedia("(hover: hover) and (pointer: fine)").matches){
n.addEventListener("pointerenter",()=>{
a.slice(1).forEach(c)}
,{
once:!0}
),n.addEventListener("mousemove",S=>{
let v=n.getBoundingClientRect(),x=Math.min(s-1,Math.max(0,Math.floor((S.clientX-v.left)/v.width*s))),k=Math.min(r-1,Math.max(0,Math.floor((S.clientY-v.top)/v.height*r)));
t(k*s+x)}
);
return}
let w=async()=>{
if(!n.isConnected)return;
let S=(l+1)%a.length;
await t(S),n.isConnected&&(d=window.setTimeout(w,e))}
,C=()=>{
if(!n.isConnected){
requestAnimationFrame(C);
return}
d=window.setTimeout(w,i)}
;
C()}
function Ne(){
let n=document.querySelector("[data-nav-logo]");
if(!n)return;
if(!xe()){
gsap.set(n,{
autoAlpha:1,y:0}
);
return}
let a=!!K.querySelector("[data-nav-logo-trigger]"),s=gsap.getProperty(n,"autoAlpha")>0;
if(s&&a){
gsap.to(n,{
autoAlpha:0,y:V?0:-16,duration:V?0:.65,ease:"osmo",overwrite:"auto"}
);
return}
if(!s&&!a){
gsap.to(n,{
autoAlpha:1,y:0,duration:V?0:.65,ease:"osmo",overwrite:"auto"}
);
return}
}
function yt(){
let n=document.querySelector("[data-nav-logo]"),a=K.querySelector("[data-nav-logo-trigger]");
if(!n||!a)return;
gsap.matchMedia().add(Ve,()=>{
!gsap.isTweening(n)&&!ve&&gsap.set(n,{
autoAlpha:0,y:V?0:-16}
);
let r=ScrollTrigger.create({
trigger:a,start:"bottom top",onEnter:()=>{
a.isConnected&&(ve||Te(!0))}
,onLeaveBack:()=>{
a.isConnected&&(ve||Te(!1))}
}
);
return()=>{
r.kill(),gsap.set(n,{
autoAlpha:1,y:0}
)}
}
),xe()||gsap.set(n,{
autoAlpha:1,y:0}
)}
function Ce(){
let n=Array.from(K.querySelectorAll("[data-bg-zoom-init]"));
if(!n.length)return;
let s=window.matchMedia("(min-width: 992px)"),r=n.map(v=>{
let x=v.querySelector("[data-bg-zoom-start]"),k=v.querySelector("[data-bg-zoom-end]");
return{
container:v,startEl:x,endEl:k,contentEl:v.querySelector("[data-bg-zoom-content]"),darkEl:v.querySelector("[data-bg-zoom-dark]"),imgEl:v.querySelector("[data-bg-zoom-img]"),controlsBgEl:v.querySelector("[data-bg-zoom-controls-bg]"),controlsInnerEl:v.querySelector("[data-bg-zoom-controls-inner]"),textEl:v.querySelector("[data-bg-zoom-text]"),startRadius:null,endRadius:null}
}
),e=[],i=[],l="",f=v=>{
let{
startEl:x,endEl:k,container:R}
=v,P=window.innerHeight,b=window.scrollY,E=x.getBoundingClientRect(),T=k.getBoundingClientRect(),L=R.getBoundingClientRect(),I=Math.max(0,E.top+b-P),_=T.top+b+T.height/2-P/2,H=L.bottom+b;
return{
zoomRange:Math.max(1,_-I),afterRange:Math.max(1,H-_)}
}
,d=()=>r.map(({
endEl:v}
)=>{
if(!v)return"x";
let x=v.getBoundingClientRect(),k=Math.round(x.top+window.scrollY),R=Math.round(x.left+window.scrollX);
return`${
Math.round(x.width)}
x${
Math.round(x.height)}
@${
k}
,${
R}
`}
).join("|"),g=()=>{
e.forEach(v=>{
v.scrollTrigger&&v.scrollTrigger.kill(),v.kill()}
),e=[],i.forEach(v=>v.kill()),i=[],r.forEach(v=>{
let{
contentEl:x,darkEl:k,imgEl:R,controlsBgEl:P,controlsInnerEl:b}
=v;
x&&(gsap.set(x,{
clearProps:"transform,borderRadius"}
),x.style.overflow=""),k&&gsap.set(k,{
clearProps:"opacity"}
),R&&gsap.set(R,{
clearProps:"transform"}
),P&&gsap.set(P,{
clearProps:"opacity,visibility"}
),b&&gsap.set(b,{
clearProps:"transform"}
)}
)}
,o=({
darkEl:v,controlsBgEl:x,controlsInnerEl:k}
)=>{
v&&gsap.to(v,{
opacity:.4,duration:V?0:.75,ease:"osmo",overwrite:"auto"}
),x&&gsap.to(x,{
autoAlpha:1,duration:V?0:.75,ease:"osmo",overwrite:"auto"}
),k&&gsap.to(k,{
yPercent:0,duration:V?0:1,ease:"expo.out",overwrite:"auto"}
)}
,c=({
darkEl:v,controlsBgEl:x,controlsInnerEl:k}
)=>{
v&&gsap.to(v,{
opacity:0,duration:V?0:.3,ease:"osmo",overwrite:"auto"}
),x&&gsap.to(x,{
autoAlpha:0,duration:V?0:.3,ease:"osmo",overwrite:"auto"}
),k&&gsap.to(k,{
yPercent:300,duration:V?0:.5,ease:"jump",overwrite:"auto"}
)}
,t=()=>{
r.forEach(v=>{
let{
container:x,startEl:k,endEl:R,contentEl:P,darkEl:b,imgEl:E,controlsBgEl:T,controlsInnerEl:L}
=v;
if(!k||!R||!P)return;
v.startRadius===null&&(v.startRadius=getComputedStyle(k).borderRadius,v.endRadius=getComputedStyle(R).borderRadius);
let{
startRadius:I,endRadius:_}
=v,H=I!=="0px"||_!=="0px";
P.style.overflow=H?"hidden":"",H&&gsap.set(P,{
borderRadius:I}
),Flip.fit(P,k,{
scale:!1}
);
let{
zoomRange:m,afterRange:q}
=f(v),A=gsap.timeline({
defaults:{
ease:"none"}
,scrollTrigger:{
trigger:k,start:"clamp(top bottom)",endTrigger:x,end:"bottom top",scrub:!0,onToggle:({
isActive:M}
)=>{
P.toggleAttribute("data-animating",M),E&&E.toggleAttribute("data-animating",M)}
}
}
);
if(A.add(Flip.fit(P,R,{
duration:m,ease:"none",scale:!1}
)),H&&A.to(P,{
borderRadius:_,duration:m}
,"<"),A.to(P,{
y:`+=${
q}
`,duration:q}
),b&&(gsap.set(b,{
opacity:0}
),A.to(b,{
opacity:.5,duration:q*.25}
,"<")),E&&(gsap.set(E,{
scale:1}
),A.to(E,{
scale:1.25,yPercent:-10,duration:q}
,"<")),T||L){
T&&gsap.set(T,{
autoAlpha:0}
),L&&gsap.set(L,{
yPercent:300}
);
let M=ScrollTrigger.create({
trigger:R,start:"center center",onEnter:()=>{
T&&gsap.to(T,{
autoAlpha:1,duration:V?0:.75,ease:"osmo",overwrite:"auto"}
),L&&gsap.to(L,{
yPercent:0,duration:V?0:1,ease:"expo.out",overwrite:"auto"}
)}
,onLeaveBack:()=>{
T&&gsap.to(T,{
autoAlpha:0,duration:V?0:.3,ease:"osmo",overwrite:"auto"}
),L&&gsap.to(L,{
yPercent:300,duration:V?0:.5,ease:"jump",overwrite:"auto"}
)}
}
);
i.push(M)}
e.push(A)}
)}
,h=()=>{
r.forEach(v=>{
let{
darkEl:x,controlsBgEl:k,controlsInnerEl:R,textEl:P}
=v;
if(!P||!x&&!k&&!R)return;
x&&gsap.set(x,{
opacity:0}
),k&&gsap.set(k,{
autoAlpha:0}
),R&&gsap.set(R,{
yPercent:300}
);
let b=ScrollTrigger.create({
trigger:P,start:"top 85%",onEnter:()=>o(v),onLeaveBack:()=>c(v)}
);
i.push(b)}
)}
,w=()=>{
g(),s.matches?t():h(),l=d()}
,C=()=>{
requestAnimationFrame(()=>{
oe&&$&&$.resize(),Ae&&ScrollTrigger.refresh()}
)}
;
(()=>{
let v=[];
return document.fonts&&document.fonts.ready&&v.push(document.fonts.ready),r.forEach(({
container:x}
)=>{
let k=x.querySelectorAll("img");
k.length&&k.forEach(R=>{
R.complete&&R.naturalWidth>0||v.push(new Promise(P=>{
R.addEventListener("load",P,{
once:!0}
),R.addEventListener("error",P,{
once:!0}
)}
))}
)}
),Promise.all(v)}
)().then(()=>{
w(),C()}
),Ce._onResize&&window.removeEventListener("resize",Ce._onResize),Ce._onResize=Se(()=>{
w(),C()}
,150),window.addEventListener("resize",Ce._onResize)}
function wt(){
var n=window.matchMedia("(max-width: 767px)");
document.querySelectorAll("[data-bunny-background-init]").forEach(function(a){
typeof a._bunnyBackgroundCleanup=="function"&&a._bunnyBackgroundCleanup();
var s=a.getAttribute("data-player-src"),r=a.getAttribute("data-player-src-mobile");
if(!s)return;
var e=a.querySelector("video");
if(!e)return;
var i=function(){
return n.matches&&r?r:s}
,l=i(),f=a.getAttribute("data-player-lazy"),d=f==="true",g=a.getAttribute("data-player-autoplay")==="true",o=a.getAttribute("data-player-muted")==="true",c=!1,t=!1,h="",w=!1,C=!1,S=0,v=null;
if(a._io){
try{
a._io.disconnect()}
catch{
}
a._io=null}
if(a._hls){
try{
a._hls.destroy()}
catch{
}
a._hls=null}
function x(F){
a.getAttribute("data-player-status")!==F&&a.setAttribute("data-player-status",F)}
function k(F){
a.setAttribute("data-player-activated",F?"true":"false")}
a.hasAttribute("data-player-activated")||k(!1);
function R(){
!t&&a.getAttribute("data-player-activated")!=="true"&&a.getAttribute("data-player-status")==="idle"&&x("ready")}
function P(){
var F;
try{
F=e.play()}
catch{
return}
F&&typeof F.catch=="function"&&F.catch(function(){
}
)}
function b(){
S+=1,c=!1;
try{
e.pause()}
catch{
}
var F=a._hls;
if(F){
try{
F.destroy()}
catch{
}
a._hls===F&&(a._hls=null)}
try{
e.removeAttribute("src"),e.load()}
catch{
}
}
function E(){
if(!(c||C)){
c=!0,S+=1;
var F=S,Y=l,U=$e(e);
if(U){
e.preload=d?"none":"auto",e.src=Y,e.addEventListener("loadedmetadata",function(){
C||F!==S||(R(),t&&P())}
,{
once:!0}
);
return}
Xe().then(function(j){
if(!(C||!a.isConnected||F!==S))if(j&&j.isSupported()){
var Q=new j({
maxBufferLength:10}
);
a._hls=Q,Q.attachMedia(e),Q.on(j.Events.MEDIA_ATTACHED,function(){
!C&&F===S&&Q.loadSource(Y)}
),Q.on(j.Events.MANIFEST_PARSED,function(){
C||F!==S||(R(),t&&P())}
)}
else e.src=Y,t&&P()}
).catch(function(){
C||F!==S||(e.src=Y,t&&P())}
)}
}
function T(){
var F=i();
if(F!==l){
var Y=!e.paused&&!e.ended,U=Y||g&&w&&h!=="manual",j=e.muted;
b(),l=F,e.muted=j,a.setAttribute("data-player-muted",j?"true":"false"),t=U,!d||U?E():e.preload="none",U?(h="",x("loading"),P()):a.getAttribute("data-player-activated")==="true"&&x("paused")}
}
function L(){
e.paused||e.ended?(E(),t=!0,h="",x("loading"),P()):(t=!1,h="manual",e.pause())}
function I(){
e.muted=!e.muted,a.setAttribute("data-player-muted",e.muted?"true":"false")}
function _(F){
var Y=F.target.closest("[data-player-control]");
if(!(!Y||!a.contains(Y))){
var U=Y.getAttribute("data-player-control");
U==="play"||U==="pause"||U==="playpause"?L():U==="mute"&&I()}
}
function H(){
k(!0),x("playing")}
function m(){
t=!1,x("playing")}
function q(){
t||x("paused")}
function A(){
x("loading")}
function M(){
R()}
function W(){
t=!1,x("paused"),k(!1)}
try{
e.pause(),e.removeAttribute("src"),e.load()}
catch{
}
e.setAttribute("muted",""),e.setAttribute("playsinline",""),e.setAttribute("webkit-playsinline",""),e.playsInline=!0,e.autoplay=!1,e.muted=g?!0:o,typeof e.disableRemotePlayback<"u"&&(e.disableRemotePlayback=!0),g&&(e.loop=!0),a.setAttribute("data-player-muted",e.muted?"true":"false"),a.addEventListener("click",_),e.addEventListener("play",H),e.addEventListener("playing",m),e.addEventListener("pause",q),e.addEventListener("waiting",A),e.addEventListener("canplay",M),e.addEventListener("ended",W),d?e.preload="none":E(),g&&(v=new IntersectionObserver(function(F){
F.forEach(function(Y){
w=Y.isIntersecting&&Y.intersectionRatio>0,w?(E(),(h==="io"||e.paused&&h!=="manual")&&(t=!0,h="",x("loading"),P())):(!e.paused&&!e.ended&&(t=!1,h="io",e.pause()),e.muted||(e.muted=!0,a.setAttribute("data-player-muted","true")))}
)}
,{
threshold:.1}
),v.observe(a),a._io=v),typeof n.addEventListener=="function"?n.addEventListener("change",T):n.addListener(T),a._bunnyBackgroundCleanup=function(){
if(C=!0,a.removeEventListener("click",_),e.removeEventListener("play",H),e.removeEventListener("playing",m),e.removeEventListener("pause",q),e.removeEventListener("waiting",A),e.removeEventListener("canplay",M),e.removeEventListener("ended",W),typeof n.removeEventListener=="function"?n.removeEventListener("change",T):n.removeListener(T),v)try{
v.disconnect()}
catch{
}
b(),a._io===v&&(a._io=null),a._bunnyBackgroundCleanup=null}
}
)}
function bt(){
let n=K.querySelectorAll("[data-mute-toggle]");
n.length&&n.forEach(a=>{
let s=a.querySelector("[data-mute-toggle-track]"),r=a.querySelector("[data-mute-toggle-dot]"),e=a.closest("[data-player-muted]");
if(!s||!r||!e)return;
let l=(()=>{
let o=getComputedStyle(s),c=parseFloat(o.paddingLeft)+parseFloat(o.paddingRight);
return s.getBoundingClientRect().width-r.getBoundingClientRect().width-c}
)(),f=()=>e.getAttribute("data-player-muted")==="true",d=(o=!0)=>{
a.setAttribute("aria-checked",f()?"false":"true"),gsap.to(r,{
x:f()?0:l,duration:o&&!V?.3:0,ease:"osmo",overwrite:"auto"}
)}
;
d(!1),new MutationObserver(()=>d()).observe(e,{
attributes:!0,attributeFilter:["data-player-muted"]}
)}
)}
function Et(){
let n=K.querySelectorAll("[data-media-stack]");
if(!n.length)return;
let a=(s,r)=>{
s.dataset.mediaStackFlip==="true"&&r.forEach(e=>{
if(e.dataset.mediaStackFlipInitialized==="true")return;
let i=e.querySelector("[data-media-stack-flip-inner]"),l=e.querySelector('[data-media-stack-face="front"]'),f=e.querySelector('[data-media-stack-face="back"]');
if(!i||!l||!f){
console.warn("[initMediaStack] Flip-enabled cards require an inner, front face and back face.",e);
return}
e.dataset.mediaStackFlipInitialized="true",e.dataset.mediaStackFlipped="false",e.hasAttribute("role")||e.setAttribute("role","button"),e.hasAttribute("tabindex")||e.setAttribute("tabindex","0");
let d=e.dataset.mediaStackLabelFront||"Show the reverse of this card",g=e.dataset.mediaStackLabelBack||"Show the front of this card",o=h=>{
e.dataset.mediaStackFlipped=h?"true":"false",e.setAttribute("aria-pressed",h?"true":"false"),e.setAttribute("aria-label",h?g:d),l.setAttribute("aria-hidden",h?"true":"false"),f.setAttribute("aria-hidden",h?"false":"true")}
,c=()=>{
o(e.dataset.mediaStackFlipped!=="true")}
,t=h=>{
let w=h.closest('a, button, input, select, textarea, summary, [role="button"], [data-media-stack-no-flip]');
return!!(w&&w!==e)}
;
e.addEventListener("click",h=>{
t(h.target)||c()}
),e.addEventListener("keydown",h=>{
h.target===e&&(h.key!=="Enter"&&h.key!==" "||(h.preventDefault(),c()))}
),o(!1)}
)}
;
n.forEach(s=>{
let r=s.querySelector("[data-media-stack-pin]"),e=s.querySelector("[data-media-stack-container]"),i=s.querySelectorAll("[data-media-stack-item]");
if(!r||!e||!i.length)return;
if(a(s,i),V){
i.forEach((g,o)=>{
gsap.set(g,{
autoAlpha:o===0?1:0,zIndex:o===0?1:0}
)}
);
let d=0;
ScrollTrigger.create({
trigger:r,start:"top top",end:"bottom bottom",invalidateOnRefresh:!0,onUpdate:g=>{
let o=Math.min(i.length-1,Math.floor(g.progress*i.length));
o!==d&&(d=o,i.forEach((c,t)=>{
gsap.set(c,{
autoAlpha:t===o?1:0,zIndex:t===o?1:0}
)}
))}
}
);
return}
let l=parseFloat(s.dataset.mediaStackGap)||30,f=l*(i.length-1);
gsap.set(i,{
y:f,z:-f}
),i.forEach((d,g)=>{
let o=g===0,c=gsap.timeline({
scrollTrigger:{
trigger:r,start:()=>`top top+=${
(r.clientHeight-window.innerHeight)/i.length*g}
`,end:()=>`bottom bottom+=${
(r.clientHeight-window.innerHeight)/i.length*g}
`,scrub:.5,invalidateOnRefresh:!0}
}
);
for(let t=0;
t<i.length-1;
t++)c.to(d,{
y:`-=${
l}
`,z:`+=${
l}
`,ease:"back.inOut(3)"}
);
o||c.to(d,{
yPercent:-80,y:"-50vh",scale:1.2,rotation:(Math.random()-.5)*50,ease:"power4.in"}
)}
)}
)}
function At(){
let n=K.querySelectorAll("[data-draw-svg]");
n.length&&n.forEach(a=>{
if(a.dataset.drawSvgInitialized==="true")return;
a.dataset.drawSvgInitialized="true";
let s=a.matches("svg")?a:a.querySelector("svg");
if(!s)return;
let r=s.querySelector("[data-draw-svg-path]")||Array.from(s.querySelectorAll("path")).find(t=>!t.closest("defs, clipPath, mask"));
if(!r)return;
r.removeAttribute("pathLength");
let e=a.dataset.drawSvgStart||"top 80%",i=parseFloat(a.dataset.drawSvgDuration)||1.5,l=a.dataset.drawSvgEase||"osmo",f=a.dataset.drawSvgMarkers==="true",d=a.dataset.drawSvgReverse==="true",g=a.dataset.drawSvgScrollReverse==="true",o=d?"100% 100%":"0%",c="100%";
gsap.set(a,{
autoAlpha:1}
),gsap.set(s,{
autoAlpha:1}
),gsap.set(r,{
fill:"none",drawSVG:V?c:o,autoAlpha:1}
),!V&&gsap.to(r,{
drawSVG:c,duration:i,ease:l,overwrite:"auto",scrollTrigger:{
trigger:a,start:e,markers:f,toggleActions:g?"play none none reverse":"play none none none",once:g?!1:a.dataset.drawSvgOnce!=="false"}
}
)}
)}
function St(){
let n=K.querySelectorAll("[data-image-cycle]");
n.length&&n.forEach(a=>{
let s=a.querySelectorAll("[data-image-cycle-item]");
if(!s.length)return;
if(V){
s.forEach((e,i)=>{
gsap.set(e,{
autoAlpha:i===0?1:0}
)}
);
return}
s.forEach((e,i)=>{
gsap.set(e,{
autoAlpha:i===0?1:0}
)}
),gsap.matchMedia().add({
isDesktop:"(min-width: 992px)",isMobile:"(max-width: 991px)"}
,e=>{
let{
isMobile:i}
=e.conditions,l=0;
ScrollTrigger.create({
trigger:a,start:"top 70%",end:i?"bottom 30%":"bottom 60%",invalidateOnRefresh:!0,onUpdate:f=>{
let d=Math.min(s.length-1,Math.floor(f.progress*s.length));
d!==l&&(gsap.set(s[l],{
autoAlpha:0}
),gsap.set(s[d],{
autoAlpha:1}
),l=d)}
}
)}
)}
)}
function Tt(){
let n=K.querySelectorAll("[data-featured]");
n.length&&n.forEach(a=>{
let s=a.querySelectorAll("[data-featured-bg-item]"),r=a.querySelectorAll("[data-featured-card]"),e=a.querySelector("[data-featured-progress-bar]"),i=a.querySelector("[data-featured-cards]");
if(!s.length||!r.length)return;
s.length!==r.length&&console.warn("[initFeaturedProjects] bg items and cards count mismatch");
let l=r.length,f=5,d=4,g=8,o=.05,c=110,t=0,h=null,w=null,C=!1;
s.forEach((E,T)=>{
gsap.set(E,{
autoAlpha:T===0?1:0,clipPath:"inset(0 0% 0 0)",scale:1,zIndex:T===0?2:1}
)}
);
function S(E=!0){
r.forEach((T,L)=>{
let I=(L-t+l)%l,_=I<d,H={
yPercent:0,y:I*g,scale:1-I*o,autoAlpha:_?1:0,zIndex:l-I,pointerEvents:_?"auto":"none"}
;
E&&!V?gsap.to(T,{
...H,duration:.6,ease:"osmo",overwrite:"auto"}
):gsap.set(T,H)}
)}
S(!1);
function v(){
w&&w.kill(),w=gsap.timeline({
paused:!0}
),r.forEach((E,T)=>{
let L=(T-t+l)%l;
L>=d||w.to(E,{
yPercent:-L*c,y:0,scale:1,duration:.6,ease:"jump",easeReverse:"osmo"}
,0)}
)}
function x(E,T){
let L=s[E],I=s[T];
if(V){
gsap.set(s,{
autoAlpha:0,zIndex:1}
),gsap.set(I,{
autoAlpha:1,zIndex:2,clipPath:"inset(0 0% 0 0)",scale:1}
);
return}
gsap.set(I,{
autoAlpha:1,zIndex:1,clipPath:"inset(0 0% 0 0)",scale:1.2}
),gsap.set(L,{
zIndex:2}
);
let _=gsap.timeline({
onComplete:()=>{
gsap.set(L,{
autoAlpha:0,zIndex:1}
),gsap.set(I,{
zIndex:2}
)}
}
);
_.to(L,{
clipPath:"inset(0 100% 0 0)",duration:1,ease:"osmo"}
,0),_.to(I,{
scale:1,duration:1,ease:"osmo"}
,0)}
function k(){
if(C)return;
let E=t;
t=(t+1)%l,x(E,t),S(!0)}
function R(){
V||(h&&h.kill(),e&&(gsap.set(e,{
scaleX:0,transformOrigin:"left center"}
),h=gsap.to(e,{
scaleX:1,duration:f,ease:"none",onComplete:()=>{
k(),R()}
}
)))}
function P(){
h&&h.pause()}
function b(){
h&&h.resume()}
if(i&&!V){
let E=window.matchMedia("(hover: hover) and (pointer: fine)").matches,T=null,L=()=>{
C||(C=!0,P(),v(),w.play())}
,I=()=>{
C&&(C=!1,b(),w&&w.reverse(),T&&(T(),T=null))}
;
if(E)i.addEventListener("mouseenter",L),i.addEventListener("mouseleave",I);
else{
let _=!1,H=()=>I();
i.addEventListener("pointerdown",m=>{
m.pointerType!=="mouse"&&(C||(_=!0,L(),window.addEventListener("scroll",H,{
passive:!0}
),T=()=>{
window.removeEventListener("scroll",H)}
))}
),i.addEventListener("click",m=>{
_&&(m.preventDefault(),m.stopPropagation(),_=!1)}
,{
capture:!0}
),document.addEventListener("click",m=>{
C&&(i.contains(m.target)||I())}
)}
i.addEventListener("focusin",L),i.addEventListener("focusout",_=>{
i.contains(_.relatedTarget)||I()}
)}
R()}
)}
function Lt(){
let n=document.querySelectorAll("[data-feature-pills-init]");
if(!n.length)return;
let a=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
n.forEach((s,r)=>{
let e=Array.from(s.querySelectorAll("[data-feature-pills-item]")),i=Array.from(s.querySelectorAll("[data-feature-pills-visual]")),l=s.querySelector("[data-feature-pills-cover]"),f=s.querySelector("[data-feature-pills-close]");
if(!e.length)return;
i.length&&i.length!==e.length&&console.warn(`[ExpandingFeaturePills] items (${
e.length}
) and visuals (${
i.length}
) mismatch in module #${
r}
. Visual syncing uses index order.`);
let d=`feature-pills-${
r}
`,g="back.out(2)",o=.5,c=()=>getComputedStyle(s).getPropertyValue("--content-item-expanded").trim()||"",t=()=>{
let m=e.find(q=>q.getAttribute("data-active")==="true");
return m?Number(m.getAttribute("data-feature-pills-index")):null}
,h=m=>{
s.setAttribute("data-feature-pills-active",m?"true":"false"),l&&(l.setAttribute("data-active",m?"false":"true"),l.setAttribute("aria-hidden",m?"true":"false"))}
,w=m=>{
i.length&&i.forEach(q=>{
let A=Number(q.getAttribute("data-feature-pills-index")),M=m!==null&&A===m;
q.setAttribute("data-active",M?"true":"false"),q.setAttribute("aria-hidden",M?"false":"true")}
)}
,C=(m,q)=>{
let A=m.querySelector("[data-feature-pills-button]"),M=m.querySelector("[data-feature-pills-content]");
!A||!M||(A.setAttribute("aria-expanded",q?"true":"false"),M.setAttribute("aria-hidden",q?"false":"true"))}
,S=m=>{
let q=m.querySelector("[data-feature-pills-button]");
return q?Math.ceil(q.getBoundingClientRect().height):0}
,v=(m,q)=>{
let A=m.querySelector("[data-feature-pills-inner]");
if(!A)return 0;
let M=m.querySelector(".feature-pills_item-mask"),W=M?M.style.overflow:null;
M&&(M.style.overflow="visible");
let F=A.style.maxWidth;
if(q){
let U=m.closest("[data-feature-pills-list]")||m.parentElement,j=U.getBoundingClientRect().width,Q=document.createElement("div");
Q.style.cssText=`position:absolute;
visibility:hidden;
width:${
q}
;
pointer-events:none;
`,U.appendChild(Q);
let O=Q.getBoundingClientRect().width;
U.removeChild(Q),A.style.maxWidth=`${
O}
px`}
let Y=Math.ceil(A.getBoundingClientRect().height);
return A.style.maxWidth=F||"",M&&(M.style.overflow=W||""),Y}
,x=(m,q)=>{
let A=S(m),M=v(m,q),W=Math.max(A,M);
return{
buttonH:A,openH:W}
}
,k=new Map,R=()=>{
e.forEach(m=>{
let q=m.style.width;
m.style.width="",k.set(m,Math.ceil(m.getBoundingClientRect().width)),m.style.width=q}
)}
,P=(m,q)=>{
if(gsap.killTweensOf(m),a){
q.height!=null&&(m.style.height=`${
q.height}
px`),q.width!=null&&(m.style.width=typeof q.width=="number"?`${
q.width}
px`:q.width);
return}
gsap.to(m,{
...q,duration:o,ease:g,overwrite:!0}
)}
,b=m=>{
let q=c(),{
openH:A}
=x(m,q);
m.setAttribute("data-active","true"),C(m,!0),h(!0);
let M=q||`${
k.get(m)||Math.ceil(m.getBoundingClientRect().width)}
px`;
P(m,{
height:A,width:M}
)}
,E=m=>{
let q=c(),{
buttonH:A}
=x(m,q);
m.setAttribute("data-active","false"),C(m,!1);
let M=k.get(m)||Math.ceil(m.getBoundingClientRect().width);
P(m,{
height:A,width:M}
)}
,T=m=>{
let q=t();
if(q===m)return;
let A=e[m];
A&&(q!==null&&E(e[q]),b(A),w(m))}
,L=()=>{
let m=t();
m!==null&&(E(e[m]),w(null),h(!1))}
;
e.forEach((m,q)=>{
m.setAttribute("data-feature-pills-index",String(q)),m.hasAttribute("data-active")||m.setAttribute("data-active","false");
let A=m.querySelector("[data-feature-pills-button]"),M=m.querySelector("[data-feature-pills-content]");
if(A){
A.setAttribute("data-feature-pills-index",String(q)),A.type="button";
let W=`${
d}
-trigger-${
q}
`;
A.id||(A.id=W)}
if(M&&A){
M.setAttribute("data-feature-pills-index",String(q));
let W=`${
d}
-panel-${
q}
`;
M.id||(M.id=W),A.setAttribute("aria-controls",M.id),M.setAttribute("role","region"),M.setAttribute("aria-labelledby",A.id),M.hasAttribute("aria-hidden")||M.setAttribute("aria-hidden","true"),A.hasAttribute("aria-expanded")||A.setAttribute("aria-expanded","false")}
}
),i.forEach((m,q)=>m.setAttribute("data-feature-pills-index",String(q))),f&&(f.type="button",f.addEventListener("click",L)),e.forEach(m=>{
let q=S(m);
m.style.minHeight=`${
q}
px`}
),h(!1),w(null),e.forEach((m,q)=>{
let A=m.querySelector("[data-feature-pills-button]");
A&&A.addEventListener("click",()=>T(q))}
),s.addEventListener("keydown",m=>{
m.key==="Escape"&&L()}
);
let H=((m,q=150)=>{
let A;
return(...M)=>{
clearTimeout(A),A=setTimeout(()=>m(...M),q)}
}
)(()=>{
let m=t();
if(e.forEach(q=>{
q.getAttribute("data-active")!=="true"&&(q.style.width="")}
),R(),m!==null){
let q=e[m],A=c(),{
openH:M}
=x(q,A),W=A||"";
if(a)q.style.height=`${
M}
px`,W&&(q.style.width=W);
else{
let F=`${
Math.ceil(q.getBoundingClientRect().width)}
px`,Y=W||F;
gsap.set(q,{
height:M,width:Y}
),W&&(q.style.width=W)}
}
else e.forEach(q=>{
let A=S(q);
q.style.minHeight=`${
A}
px`,q.style.height=""}
)}
,200);
R(),window.addEventListener("resize",H,{
passive:!0}
)}
)}
function kt(){
let n=K.querySelectorAll("[data-testimonial-wrap]");
if(!n.length)return;
let a="circle(0% at 50% 50%)",s="circle(50% at 50% 50%)",r=1;
n.forEach(e=>{
let i=e.querySelector("[data-testimonial-list]"),l=e.querySelector("[data-testimonial-pagination]");
if(!i||!l)return;
let f=Array.from(i.querySelectorAll("[data-testimonial-item]")),d=Array.from(l.querySelectorAll("[data-testimonial-pagination-item]"));
if(!f.length||!d.length)return;
if(f.length!==d.length){
console.warn("[initTestimonialSlider] testimonial items and pagination items count mismatch.");
return}
let g=f.length,o=e.querySelector("[data-testimonial-current]"),c=e.querySelector("[data-testimonial-total]");
c&&(c.textContent=String(g));
let t=e.dataset.testimonialAutoplay==="true",w=(parseInt(e.dataset.testimonialDuration,10)||5e3)/1e3,C="is-active",S=f.findIndex(O=>O.classList.contains(C));
S<0&&(S=0);
let v=!1,x=!1,k=null;
l.classList.add("is-initialized");
let R=f.map(O=>({
item:O,image:O.querySelector("[data-testimonial-img]"),splitTargets:[O.querySelector("[data-testimonial-text]"),...O.querySelectorAll("[data-testimonial-split]")].filter(Boolean),splitInstances:[],getLines(){
return this.splitInstances.flatMap(p=>p.lines)}
}
));
d.forEach((O,p)=>{
if(O.setAttribute("type","button"),O.setAttribute("aria-label",`Go to testimonial ${
p+1}
 of ${
g}
`),O.dataset.testimonialPaginationIndex=String(p),!O.querySelector("[data-testimonial-ring]")){
let z=document.createElementNS("http://www.w3.org/2000/svg","svg");
z.setAttribute("viewBox","0 0 100 100"),z.setAttribute("preserveAspectRatio","xMidYMid meet"),z.setAttribute("data-testimonial-ring",""),z.setAttribute("aria-hidden","true"),z.style.cssText=["position:absolute","top:50%","left:50%","width:100%","height:100%",`transform:translate(-50%, -50%) scale(${
1.2}
)`,"transform-origin:center center","pointer-events:none","overflow:visible","display:block"].join(";
");
let G=document.createElementNS("http://www.w3.org/2000/svg","circle");
G.setAttribute("cx",String(50)),G.setAttribute("cy",String(50)),G.setAttribute("r",String(49)),G.setAttribute("fill","none"),G.setAttribute("stroke","currentColor"),G.setAttribute("stroke-width",String(2)),G.setAttribute("stroke-linecap","round"),G.setAttribute("transform","rotate(-90 50 50)"),G.setAttribute("data-testimonial-ring-path",""),z.appendChild(G),getComputedStyle(O).position==="static"&&(O.style.position="relative"),O.appendChild(z)}
}
);
function P(O){
return d[O].querySelector("[data-testimonial-ring-path]")}
let b=0,E=0;
function T(){
let O=d[0];
if(!O)return;
gsap.set(d,{
clearProps:"transform,scale,x"}
),b=O.getBoundingClientRect().width;
let y=getComputedStyle(l).getPropertyValue("--testimonials-pagination-gap").trim();
if(y){
let N=document.createElement("div");
N.style.cssText=`position:absolute;
visibility:hidden;
width:${
y}
;
`,l.appendChild(N),E=N.getBoundingClientRect().width,l.removeChild(N)}
else E=0}
let L=new Map;
function I(O,p){
let u=O-p;
return u>g/2&&(u-=g),u<-g/2&&(u+=g),u}
function _(O=!0,p=0){
let u=b+E;
d.forEach((y,N)=>{
let B=I(N,S),D=L.has(y)?L.get(y):B,z=Math.abs(D)<=r,G=Math.abs(B)<=r;
z&&!G&&p!==0&&Math.sign(B)!==-Math.sign(p)&&(B=B>0?B-g:B+g);
let Z=B===0,re=Math.abs(B)<=r;
y.dataset.testimonialPaginationSlot=String(B),y.setAttribute("aria-hidden",re?"false":"true"),y.setAttribute("tabindex",Z?"0":"-1"),y.toggleAttribute("disabled",!re);
let ne=y.querySelector("[data-testimonial-ring]");
ne&&(ne.style.opacity=Z?"1":"0");
let fe,ae,ie;
Z?(fe=0,ae=1,ie=1):re?(fe=B*u,ae=.8,ie=1):(fe=(B>0?1:-1)*(r+1)*u,ae=.6,ie=0);
let he=!O||!z&&!re,te={
x:fe,scale:ae,autoAlpha:ie}
;
if(!he&&!V){
if(!z&&re&&p!==0){
let se=p>0?1:-1;
gsap.set(y,{
x:se*(r+1)*u,scale:.6,autoAlpha:0}
)}
gsap.to(y,{
...te,duration:.6,ease:"osmo",overwrite:"auto"}
)}
else gsap.set(y,te);
L.set(y,B)}
)}
function H(){
d.forEach((O,p)=>{
let u=P(p);
u&&gsap.set(u,{
drawSVG:0}
)}
)}
function m(){
k&&k.kill(),H();
let O=P(S);
if(O){
if(V){
gsap.set(O,{
drawSVG:"100%"}
);
return}
if(!t){
gsap.set(O,{
drawSVG:"100%"}
);
return}
if(!x){
gsap.set(O,{
drawSVG:0}
);
return}
gsap.set(O,{
drawSVG:0}
),k=gsap.to(O,{
drawSVG:"100%",duration:w,ease:"none",onComplete:()=>{
x&&(v||Y((S+1)%g))}
}
)}
}
function q(){
k&&k.pause()}
function A(){
!t||V||x&&(k&&k.progress()<1?k.resume():m())}
function M(){
!t||V||m()}
function W(O,p){
let{
item:u}
=R[O];
u.classList.toggle(C,p),u.setAttribute("aria-hidden",String(!p)),gsap.set(u,{
autoAlpha:p?1:0,pointerEvents:p?"auto":"none"}
)}
function F(){
o&&(o.textContent=String(S+1))}
R.forEach((O,p)=>{
O.splitInstances=O.splitTargets.map(u=>SplitText.create(u,{
type:"lines",mask:"lines",linesClass:"text-line",autoSplit:!0,aria:"none",onSplit(y){
if(V)return;
let N=p===S;
gsap.set(y.lines,{
yPercent:N?0:110}
),O.image&&gsap.set(O.image,{
clipPath:N?s:a}
)}
}
))}
);
function Y(O){
if(v||O===S)return;
v=!0;
let p=R[S],u=R[O],y=S;
S=O;
let N=Math.sign(I(O,y));
_(!0,N),F();
let B=gsap.timeline({
onComplete:()=>{
W(y,!1),W(O,!0),v=!1,m()}
}
);
if(V){
B.to(p.item,{
autoAlpha:0,duration:.4,ease:"power2"}
,0).fromTo(u.item,{
autoAlpha:0}
,{
autoAlpha:1,duration:.4,ease:"power2"}
,0);
return}
let D=p.getLines(),z=u.getLines();
gsap.set(u.item,{
autoAlpha:1,pointerEvents:"auto"}
),gsap.set(z,{
yPercent:110}
),p.image&&gsap.set(p.image,{
clipPath:s}
),B.to(D,{
yPercent:-110,duration:.6,ease:"power4.inOut",stagger:{
amount:.25}
}
,0),p.image&&B.to(p.image,{
clipPath:a,duration:.6,ease:"power4.inOut"}
,0),B.to(z,{
yPercent:0,duration:.7,ease:"power4.inOut",stagger:{
amount:.4}
}
,">-=0.3"),u.image&&B.fromTo(u.image,{
clipPath:a}
,{
clipPath:s,duration:.75,ease:"power4.inOut"}
,"<"),B.set(p.item,{
autoAlpha:0}
,">")}
function U(O){
let p=(S+O+g)%g;
M(),Y(p)}
d.forEach(O=>{
O.addEventListener("click",()=>{
let p=parseInt(O.dataset.testimonialPaginationSlot,10);
p===0||Number.isNaN(p)||U(p<0?-1:1)}
)}
);
function j(O){
if(!x)return;
let p=O.target;
p&&(p.tagName==="INPUT"||p.tagName==="TEXTAREA"||p.isContentEditable)||(O.key==="ArrowRight"?(O.preventDefault(),U(1)):O.key==="ArrowLeft"&&(O.preventDefault(),U(-1)))}
window.addEventListener("keydown",j),ScrollTrigger.create({
trigger:e,start:"top 85%",end:"bottom 15%",onEnter:()=>{
x=!0,m()}
,onEnterBack:()=>{
x=!0,k&&k.progress()<1&&k.paused()?k.resume():m()}
,onLeave:()=>{
x=!1,q()}
,onLeaveBack:()=>{
x=!1,q()}
}
),R.forEach((O,p)=>W(p,p===S)),F(),T(),_(!1);
let Q=Se(()=>{
T(),_(!1)}
,150);
window.addEventListener("resize",Q)}
)}
function Ct(){
let n=new Date().getFullYear();
document.querySelectorAll("[data-current-year]").forEach(s=>{
s.textContent=n}
)}
function $e(n){
let a=navigator.userAgent;
return/Safari/i.test(a)&&!/Chrome|Chromium|CriOS|Edg|EdgiOS|OPR|FxiOS|Android/i.test(a)&&!!n.canPlayType("application/vnd.apple.mpegurl")}
function xt(){
document.querySelectorAll("[data-bunny-player-init]").forEach(function(o){
var c=o.getAttribute("data-player-src");
if(!c)return;
var t=o.querySelector("video");
if(!t)return;
try{
t.pause()}
catch{
}
try{
t.removeAttribute("src"),t.load()}
catch{
}
function h(X){
o.getAttribute("data-player-status")!==X&&o.setAttribute("data-player-status",X)}
function w(X){
t.muted=!!X,o.setAttribute("data-player-muted",t.muted?"true":"false")}
function C(X){
o.setAttribute("data-player-fullscreen",X?"true":"false")}
function S(X){
o.setAttribute("data-player-activated",X?"true":"false")}
o.hasAttribute("data-player-activated")||S(!1);
var v=o.querySelector("[data-player-timeline]"),x=o.querySelector("[data-player-progress]"),k=o.querySelector("[data-player-buffered]"),R=o.querySelector("[data-player-timeline-handle]"),P=o.querySelectorAll("[data-player-time-duration]"),b=o.querySelectorAll("[data-player-time-progress]"),E=o.getAttribute("data-player-update-size"),T=o.getAttribute("data-player-lazy"),L=T==="true",I=T==="meta",_=o.getAttribute("data-player-autoplay")==="true",H=o.getAttribute("data-player-muted")==="true",m=!1;
_?(w(!0),t.loop=!0):w(H),t.setAttribute("muted",""),t.setAttribute("playsinline",""),t.setAttribute("webkit-playsinline",""),t.playsInline=!0,typeof t.disableRemotePlayback<"u"&&(t.disableRemotePlayback=!0),_&&(t.autoplay=!1);
var q=$e(t),A=!!(window.Hls&&Hls.isSupported())&&!q;
if(E==="true"&&!I&&!L){
var M=t.preload;
t.preload="metadata";
var W=function(){
l(o,E,t.videoWidth,t.videoHeight),t.removeEventListener("loadedmetadata",W),t.preload=M||""}
;
t.addEventListener("loadedmetadata",W,{
once:!0}
),t.src=c}
function F(){
g(c,A).then(function(X){
X.width&&X.height&&l(o,E,X.width,X.height),P.length&&isFinite(X.duration)&&X.duration>0&&s(P,a(X.duration)),i(o,m)}
)}
var Y=!1,U=!1,j="";
function Q(){
if(!Y){
if(Y=!0,o._hls){
try{
o._hls.destroy()}
catch{
}
o._hls=null}
if(q){
t.preload=L||I?"auto":t.preload,t.src=c,t.addEventListener("loadedmetadata",function(){
i(o,m),E==="true"&&l(o,E,t.videoWidth,t.videoHeight),P.length&&s(P,a(t.duration))}
,{
once:!0}
);
return}
Xe().then(function(X){
if(o.isConnected)if(X&&X.isSupported()){
var ee=new X({
maxBufferLength:10}
);
ee.attachMedia(t),ee.on(X.Events.MEDIA_ATTACHED,function(){
ee.loadSource(c)}
),ee.on(X.Events.MANIFEST_PARSED,function(){
if(i(o,m),m&&e(t),E==="true"){
var le=ee.levels||[],ce=r(le);
ce&&ce.width&&ce.height&&l(o,E,ce.width,ce.height)}
}
),ee.on(X.Events.LEVEL_LOADED,function(le,ce){
ce&&ce.details&&isFinite(ce.details.totalduration)&&P.length&&s(P,a(ce.details.totalduration))}
),o._hls=ee}
else t.src=c}
).catch(function(){
t.src=c}
)}
}
I?(F(),t.preload="none"):L?t.preload="none":Q();
function O(){
U=!0,t.paused||t.ended?((L||I)&&!Y&&Q(),m=!0,j="",h("loading"),e(t)):(j="manual",t.pause())}
function p(){
t.muted=!t.muted,o.setAttribute("data-player-muted",t.muted?"true":"false")}
function u(){
return!!(document.fullscreenElement||document.webkitFullscreenElement)}
function y(){
if(o.requestFullscreen)return o.requestFullscreen();
if(t.requestFullscreen)return t.requestFullscreen();
if(t.webkitSupportsFullscreen&&typeof t.webkitEnterFullscreen=="function")return t.webkitEnterFullscreen()}
function N(){
if(document.exitFullscreen)return document.exitFullscreen();
if(document.webkitExitFullscreen)return document.webkitExitFullscreen();
if(t.webkitDisplayingFullscreen&&typeof t.webkitExitFullscreen=="function")return t.webkitExitFullscreen()}
function B(){
u()||t.webkitDisplayingFullscreen?N():y()}
document.addEventListener("fullscreenchange",function(){
C(u())}
),document.addEventListener("webkitfullscreenchange",function(){
C(u())}
),t.addEventListener("webkitbeginfullscreen",function(){
C(!0)}
),t.addEventListener("webkitendfullscreen",function(){
C(!1)}
),o.addEventListener("click",function(X){
var ee=X.target.closest("[data-player-control]");
if(!(!ee||!o.contains(ee))){
var le=ee.getAttribute("data-player-control");
le==="play"||le==="pause"||le==="playpause"?O():le==="mute"?p():le==="fullscreen"&&B()}
}
);
function D(){
P.length&&s(P,a(t.duration)),b.length&&s(b,a(t.currentTime))}
t.addEventListener("timeupdate",D),t.addEventListener("loadedmetadata",function(){
D(),f(o,E,t)}
),t.addEventListener("loadeddata",function(){
f(o,E,t)}
),t.addEventListener("playing",function(){
f(o,E,t)}
),t.addEventListener("durationchange",D);
var z;
function G(){
if(t.duration){
var X=t.currentTime/t.duration*100;
x&&(x.style.transform="translateX("+(-100+X)+"%)"),R&&(R.style.left=X+"%")}
}
function Z(){
G(),!t.paused&&!t.ended&&(z=requestAnimationFrame(Z))}
function re(){
if(!(!k||!t.duration||!t.buffered.length)){
var X=t.buffered.end(t.buffered.length-1),ee=X/t.duration*100;
k.style.transform="translateX("+(-100+ee)+"%)"}
}
if(t.addEventListener("progress",re),t.addEventListener("loadedmetadata",re),t.addEventListener("durationchange",re),t.addEventListener("play",function(){
S(!0),cancelAnimationFrame(z),Z(),h("playing")}
),t.addEventListener("playing",function(){
m=!1,h("playing")}
),t.addEventListener("pause",function(){
m=!1,cancelAnimationFrame(z),G(),h("paused")}
),t.addEventListener("waiting",function(){
h("loading")}
),t.addEventListener("canplay",function(){
i(o,m)}
),t.addEventListener("ended",function(){
m=!1,cancelAnimationFrame(z),G(),h("paused"),S(!1)}
),v){
let X=function(ue){
te||(te=v.getBoundingClientRect());
var de=(ue-te.left)/te.width;
return de<0&&(de=0),de>1&&(de=1),de}
,ee=function(ue){
if(t.duration){
var de=ue*100;
x&&(x.style.transform="translateX("+(-100+de)+"%)"),R&&(R.style.left=de+"%"),b.length&&s(b,a(ue*t.duration))}
}
,le=function(ue){
t.duration&&(ue-ie<he||(ie=ue,t.currentTime=ae))}
,ce=function(ue){
if(t.duration){
ne=!0,fe=!t.paused&&!t.ended,fe&&t.pause(),o.setAttribute("data-timeline-drag","true"),te=v.getBoundingClientRect();
var de=X(ue.clientX);
ae=de*t.duration,ee(de),le(performance.now()),v.setPointerCapture&&v.setPointerCapture(ue.pointerId),window.addEventListener("pointermove",Pe,{
passive:!1}
),window.addEventListener("pointerup",qe,{
passive:!0}
),ue.preventDefault()}
}
,Pe=function(ue){
if(ne){
var de=X(ue.clientX);
ae=de*t.duration,ee(de),le(performance.now()),ue.preventDefault()}
}
,qe=function(){
ne&&(ne=!1,o.setAttribute("data-timeline-drag","false"),te=null,t.currentTime=ae,fe?e(t):(G(),D()),window.removeEventListener("pointermove",Pe),window.removeEventListener("pointerup",qe))}
;
var Yt=X,Xt=ee,$t=le,Gt=ce,Ut=Pe,jt=qe,ne=!1,fe=!1,ae=0,ie=0,he=180,te=null;
window.addEventListener("resize",function(){
ne||(te=null)}
),v.addEventListener("pointerdown",ce,{
passive:!1}
),R&&R.addEventListener("pointerdown",ce,{
passive:!1}
)}
var se,be=3e3;
function we(X){
o.getAttribute("data-player-hover")!==X&&o.setAttribute("data-player-hover",X)}
function ye(){
clearTimeout(se),se=setTimeout(function(){
we("idle")}
,be)}
function me(){
we("active"),ye()}
o.addEventListener("pointerdown",me),document.addEventListener("fullscreenchange",me),document.addEventListener("webkitfullscreenchange",me);
var Ee=!1;
function He(X){
var ee=o.getBoundingClientRect();
X.clientX>=ee.left&&X.clientX<=ee.right&&X.clientY>=ee.top&&X.clientY<=ee.bottom&&me()}
if(o.addEventListener("pointerenter",function(){
me(),Ee||(Ee=!0,window.addEventListener("pointermove",He,{
passive:!0}
))}
),o.addEventListener("pointerleave",function(){
we("idle"),clearTimeout(se),Ee&&(Ee=!1,window.removeEventListener("pointermove",He))}
),_){
var Qe=new IntersectionObserver(function(X){
X.forEach(function(ee){
var le=ee.isIntersecting&&ee.intersectionRatio>0;
le?((L||I)&&!Y&&Q(),t.paused?(j="",m=!0,h("loading"),e(t)):h("playing")):!t.paused&&!t.ended&&(j="io",t.pause(),h("paused"))}
)}
,{
threshold:.1}
);
Qe.observe(o)}
}
);
function n(o){
return(o<10?"0":"")+o}
function a(o){
if(!isFinite(o)||o<0)return"00:00";
var c=Math.floor(o),t=Math.floor(c/3600),h=Math.floor(c%3600/60),w=c%60;
return t>0?t+":"+n(h)+":"+n(w):n(h)+":"+n(w)}
function s(o,c){
o.forEach(function(t){
t.textContent=c}
)}
function r(o){
return!o||!o.length?null:o.reduce(function(c,t){
return(t.width||0)>(c.width||0)?t:c}
,o[0])}
function e(o){
var c=o.play();
c&&typeof c.then=="function"&&c.catch(function(){
}
)}
function i(o,c){
!c&&o.getAttribute("data-player-activated")!=="true"&&o.getAttribute("data-player-status")==="idle"&&o.setAttribute("data-player-status","ready")}
function l(o,c,t,h){
if(!(c!=="true"||!t||!h)){
var w=o.querySelector("[data-player-before]");
w&&(w.style.paddingTop=h/t*100+"%")}
}
function f(o,c,t){
if(c==="true"){
var h=o.querySelector("[data-player-before]");
if(h){
var w=h.style.paddingTop&&h.style.paddingTop!=="0%";
!w&&t.videoWidth&&t.videoHeight&&l(o,c,t.videoWidth,t.videoHeight)}
}
}
function d(o,c){
try{
return new URL(c,o).toString()}
catch{
return c}
}
function g(o,c){
return new Promise(function(t){
if(c&&window.Hls&&Hls.isSupported())try{
var h=new Hls,w={
width:0,height:0,duration:NaN}
,C=!1,S=!1;
h.on(Hls.Events.MANIFEST_PARSED,function(k,R){
var P=R&&R.levels||h.levels||[],b=r(P);
b&&b.width&&b.height&&(w.width=b.width,w.height=b.height,C=!0)}
),h.on(Hls.Events.LEVEL_LOADED,function(k,R){
R&&R.details&&isFinite(R.details.totalduration)&&(w.duration=R.details.totalduration,S=!0)}
),h.on(Hls.Events.ERROR,function(){
try{
h.destroy()}
catch{
}
t(w)}
),h.on(Hls.Events.LEVEL_LOADED,function(){
try{
h.destroy()}
catch{
}
t(w)}
),h.loadSource(o);
return}
catch{
t({
width:0,height:0,duration:NaN}
);
return}
function v(k){
for(var R=k.split(/\r?\n/),P=0,b=0,E=null,T=null,L=0;
L<R.length;
L++){
var I=R[L];
if(I.indexOf("#EXT-X-STREAM-INF:")===0)T=I;
else if(T&&I&&I[0]!=="#"){
E||(E=I.trim());
var _=/RESOLUTION=(\d+)x(\d+)/.exec(T);
if(_){
var H=parseInt(_[1],10),m=parseInt(_[2],10);
H>P&&(P=H,b=m)}
T=null}
}
return{
bestW:P,bestH:b,media:E}
}
function x(k){
for(var R=0,P=/#EXTINF:([\d.]+)/g,b;
b=P.exec(k);
)R+=parseFloat(b[1]);
return R}
fetch(o,{
credentials:"omit",cache:"no-store"}
).then(function(k){
if(!k.ok)throw new Error("master");
return k.text()}
).then(function(k){
var R=v(k);
if(!R.media){
t({
width:R.bestW||0,height:R.bestH||0,duration:NaN}
);
return}
var P=d(o,R.media);
return fetch(P,{
credentials:"omit",cache:"no-store"}
).then(function(b){
if(!b.ok)throw new Error("media");
return b.text()}
).then(function(b){
t({
width:R.bestW||0,height:R.bestH||0,duration:x(b)}
)}
)}
).catch(function(){
t({
width:0,height:0,duration:NaN}
)}
)}
)}
}
function Pt(){
let n=K.querySelectorAll("[data-mini-showreel-open]");
if(!n.length)return;
let a=1,s="expo.inOut",r=999,e=1,i="power4",l=1,f="power4",d=4,g=66,o="",c=!1,t,h,w,C="",S="",v="",x=window.innerWidth/2;
window.addEventListener("mousemove",u=>{
x=u.clientX}
);
let k=0,R=(u,y=document)=>y.querySelector(u),P=u=>R(`[data-mini-showreel-lightbox="${
u}
"]`),b=u=>R(`[data-mini-showreel-player="${
u}
"]`),E=u=>u.closest("[data-mini-showreel-safearea]")||R("[data-mini-showreel-safearea]",u)||u,T=null;
function L(u){
let y=u.getBoundingClientRect(),N=getComputedStyle(u);
T=document.createElement("div"),T.setAttribute("data-mini-showreel-placeholder",""),T.style.cssText=[`width: ${
y.width}
px`,`height: ${
y.height}
px`,`margin-top: ${
N.marginTop}
`,`margin-right: ${
N.marginRight}
`,`margin-bottom: ${
N.marginBottom}
`,`margin-left: ${
N.marginLeft}
`,`flex: ${
N.flex}
`,`grid-area: ${
N.gridArea}
`,"visibility: hidden","pointer-events: none"].join(";
"),u.parentNode.insertBefore(T,u.nextSibling)}
function I(){
T&&T.parentNode&&T.parentNode.removeChild(T),T=null}
let _=(u,y)=>{
let N=u.width,B=N/y;
return B>u.height&&(B=u.height,N=B*y),{
left:u.left+(u.width-N)/2,top:u.top+(u.height-B)/2,width:N,height:B}
}
,H=u=>{
let y=E(u).getBoundingClientRect(),N=u.getBoundingClientRect(),B=N.width>0&&N.height>0?N.width/N.height:16/9;
return _(y,B)}
,m=(u,y)=>gsap.set(u,{
position:"fixed",left:y.left,top:y.top,width:y.width,height:y.height,margin:0,x:0,y:0,rotation:0}
);
function q(u){
o&&document.querySelectorAll(`[data-mini-showreel-lightbox="${
o}
"], [data-mini-showreel-player="${
o}
"]`).forEach(y=>y.setAttribute("data-mini-showreel-status",u))}
function A(){
S=t?.style.zIndex||"",v=h?.style.zIndex||"",t&&(t.style.zIndex=String(r)),h&&(h.style.zIndex=String(r))}
function M(){
t&&(t.style.zIndex=S),h&&(h.style.zIndex=v)}
function W(u){
let y=b(u);
if(!y)return;
let N=y.querySelector("[data-bunny-player-init]"),B=y.querySelector("video");
if(B){
if(N){
let D=N.querySelector('[data-player-control="play"], [data-player-control="playpause"]');
D&&(B.paused||B.ended)&&D.click();
return}
try{
B.play()}
catch{
}
}
}
function F(u){
let y=b(u);
if(!y)return;
let N=y.querySelector("[data-bunny-player-init]"),B=y.querySelector("video");
if(B){
if(N){
let D=N.querySelector('[data-player-control="pause"], [data-player-control="playpause"]');
D&&!B.paused&&!B.ended&&D.click()}
else try{
B.pause()}
catch{
}
try{
B.currentTime=0}
catch{
}
}
}
let Y=window.matchMedia("(hover: hover) and (pointer: fine)").matches,U=new Map;
function j(u){
if(V||!Y)return null;
let y=u.closest("[data-mini-showreel-section]");
if(!y)return null;
let N=gsap.quickTo(u,"x",{
duration:e,ease:i}
),B=gsap.quickTo(u,"rotation",{
duration:l,ease:f}
),D=0,z=!1,G=null,Z=!1,re=!1,ne=te=>{
if(c)return;
let se=y.getBoundingClientRect(),be=se.left+se.width/2,we=se.width/2,ye=te.clientX;
z||(D=ye,z=!0);
let me=ye-be,Ee=gsap.utils.clamp(-we,we,me);
N(Ee),B((ye-D)/d),D=ye,window.clearTimeout(G),G=window.setTimeout(()=>{
B(0)}
,g)}
,fe=()=>{
c||(window.clearTimeout(G),z=!1,N(0),B(0))}
,ae=()=>{
Z||(Z=!0,y.addEventListener("mousemove",ne),y.addEventListener("mouseleave",fe))}
,ie=()=>{
Z=!1,z=!1,y.removeEventListener("mousemove",ne),y.removeEventListener("mouseleave",fe),window.clearTimeout(G)}
,he=new IntersectionObserver(te=>{
te.forEach(se=>{
re=se.isIntersecting,re&&!c?ae():ie()}
)}
,{
threshold:0}
);
return he.observe(u),{
enable:ae,disable:ie,snapToPointer:()=>{
let te=y.getBoundingClientRect(),se=te.left+te.width/2,be=te.width/2;
if(!(x>=te.left&&x<=te.right)){
D=se,z=!1,N(0),B(0);
return}
let ye=x-se,me=gsap.utils.clamp(-be,be,ye);
D=x,z=!0,N(me),B(0)}
,isInView:()=>re,destroy:()=>{
he.disconnect(),ie()}
}
}
K.querySelectorAll("[data-mini-showreel-player]").forEach(u=>{
let y=j(u);
y&&U.set(u,y)}
);
function Q(u){
if(!u||c||(t=P(u),h=b(u),!t||!h)||(w=R("[data-mini-showreel-target]",t),!w))return;
o=u,c=!0,h.dataset.flipId=o,C=h.style.cssText||"";
let y=U.get(h);
y&&y.disable(),gsap.killTweensOf(h),A(),q("active"),W(o),k=window.scrollY,oe&&$&&$.stop(),document.documentElement.style.overflow="hidden";
let N=Flip.getState(h);
L(h),m(h,H(w)),Flip.from(N,{
duration:a,ease:s,absolute:!0,scale:!1}
)}
function O(u){
if(!c||!h||u&&u!==o)return;
F(o),q("not-active");
let y=h,N=U.get(y);
N&&(N.destroy(),U.delete(y));
let B=Flip.getState(h);
h.style.cssText=C,gsap.set(y,{
x:0,rotation:0}
),t&&(t.style.zIndex=String(r)),h&&(h.style.zIndex=String(r)),Flip.from(B,{
duration:a,ease:s,absolute:!0,scale:!1,onComplete:()=>{
M(),I(),o="",c=!1,t=h=w=null,C="",S="",v="",document.documentElement.style.overflow="",window.scrollY!==k&&window.scrollTo(0,k),oe&&$&&(typeof $.scrollTo=="function"&&$.scrollTo(k,{
immediate:!0,force:!0}
),$.start());
let D=j(y);
D&&(U.set(y,D),D.snapToPointer())}
}
)}
function p(){
!c||!h||!w||m(h,H(w))}
n.forEach(u=>{
u.addEventListener("click",y=>{
y.preventDefault(),Q(u.getAttribute("data-mini-showreel-open")||"")}
)}
),document.addEventListener("click",u=>{
let y=u.target.closest("[data-mini-showreel-close]");
y&&(u.preventDefault(),O(y.getAttribute("data-mini-showreel-close")||""))}
),window.addEventListener("keydown",u=>{
u.key==="Escape"&&O("")}
),window.addEventListener("resize",p)}
function Ge(){
let n=document.querySelectorAll("[data-stacking-cards-init]"),a=e();
window.viewportTier=a,ScrollTrigger.getAll().forEach(l=>{
n.forEach(f=>{
f.contains(l.trigger)&&l.kill()}
)}
),n.forEach(l=>{
l.querySelectorAll("[data-stacking-card-target]").forEach(f=>{
gsap.killTweensOf(f),gsap.set(f,{
clearProps:"all"}
)}
)}
),n.forEach(l=>{
let f=a;
if(!(f==="desktop"&&l.dataset.stackingCardsDesktop==="true"||f==="tablet"&&l.dataset.stackingCardsTablet==="true"||(f==="mobile-portrait"||f==="mobile-landscape")&&l.dataset.stackingCardsMobile==="true"))return;
let g=Array.from(l.querySelectorAll("[data-stacking-card]"));
if(!g.length)return;
let o=parseFloat(getComputedStyle(g[0]).top)||0,c=f==="desktop"?s(l,"data-stacking-cards-desktop-rotate"):f==="tablet"?s(l,"data-stacking-cards-tablet-rotate"):s(l,"data-stacking-cards-mobile-rotate"),t=f==="desktop"?r(l,"data-stacking-cards-desktop-x"):f==="tablet"?r(l,"data-stacking-cards-tablet-x"):r(l,"data-stacking-cards-mobile-x"),h=f==="desktop"?r(l,"data-stacking-cards-desktop-y"):f==="tablet"?r(l,"data-stacking-cards-tablet-y"):r(l,"data-stacking-cards-mobile-y");
g.forEach((w,C)=>{
let S=w.querySelector("[data-stacking-card-target]");
if(!S)return;
let v=c[C%c.length],x=t[C%t.length],k=h[C%h.length];
gsap.set(S,{
rotate:0,x:0,y:0,scale:1,zIndex:g.length-C}
),gsap.to(S,{
rotate:v,x,y:k,ease:"power1.in",overwrite:"auto",scrollTrigger:{
id:`stacking-rotate-${
C}
`,trigger:w,start:"top 75%",end:`top-=${
o}
 top`,scrub:!0}
}
),ScrollTrigger.create({
id:`stacking-bounce-${
C}
`,trigger:w,start:`top-=${
o}
 top`,onEnter:()=>i(S)}
)}
)}
),ScrollTrigger.refresh();
function s(l,f){
let d=[0,4,-4],g=(l.getAttribute(f)||"").split(",").map(o=>parseFloat(o.trim()));
return g.length>=1&&g.every(o=>!isNaN(o))?g:d}
function r(l,f){
let d=l.getAttribute(f);
if(!d)return["0em","0em","0em"];
let g=d.split(",").map(o=>o.trim()).filter(o=>o!=="");
return g.length?g:["0em","0em","0em"]}
if(!window._hasStackingResizeListener){
let l=e();
window.addEventListener("resize",Se(()=>{
let f=e();
l!==f&&(ScrollTrigger.getAll().forEach(d=>{
d.vars?.id?.startsWith("stacking")&&d.kill()}
),n.forEach(d=>{
d.querySelectorAll("[data-stacking-card-target]").forEach(g=>{
gsap.killTweensOf(g),gsap.set(g,{
clearProps:"all"}
)}
)}
),Ge()),l=f,window.viewportTier=f}
,250)),window._hasStackingResizeListener=!0}
function e(){
let l=window.innerWidth;
return l<=479?"mobile-portrait":l<=767?"mobile-landscape":l<=991?"tablet":"desktop"}
function i(l){
let f=l.offsetWidth,d=l.offsetHeight,o=1.5*parseFloat(getComputedStyle(l).fontSize),c=(f+o)/f,t=(d-o*.33)/d;
gsap.timeline().to(l,{
scaleX:c,scaleY:t,duration:.1,ease:"power1.out"}
).to(l,{
scaleX:1,scaleY:1,duration:1,ease:"elastic.out(0.5, 0.3)"}
)}
}
function qt(){
let n=K.querySelectorAll("[data-toast-wrap]");
n.length&&n.forEach(a=>{
let s=a.querySelectorAll("[data-toast-item]");
if(!s.length)return;
let r=4;
if(V){
s.forEach((C,S)=>{
let v=S<r;
gsap.set(C,{
autoAlpha:v?1:0,scale:.85+S*.05,yPercent:20-S*10,"--background-opacity":Math.max(0,.3-S*.1),filter:"blur(0rem)",zIndex:s.length-S}
)}
);
return}
let e=.5,i=.8,l=e+i,d=5-1;
gsap.set(s,{
opacity:0}
);
let g=-1,o=99999,c=gsap.timeline({
defaults:{
duration:e,ease:"power1.inOut"}
}
);
for(let C=0;
C<s.length+r;
C++){
g++,g===s.length&&(g=0);
let S=s[g];
o--,c.set(S,{
scale:.85,yPercent:15,"--background-opacity":.4,opacity:1,filter:"blur(0rem)",delay:0,zIndex:o}
,C*l),c.to(S,{
scale:.9,yPercent:10,"--background-opacity":.3}
,"<"+l),c.to(S,{
scale:.95,yPercent:5,"--background-opacity":.2}
,"<"+l),c.to(S,{
scale:1,yPercent:0,"--background-opacity":0}
,"<"+l),c.to(S,{
scale:1.05,yPercent:-5,opacity:0,filter:"blur(0.5rem)"}
,"<"+l)}
let t=gsap.timeline({
repeat:-1,onUpdate:()=>{
let C=l*d;
(c.time()<C-i||c.time()>c.duration()-C)&&c.time(C-i)}
}
);
t.to(c,{
duration:c.duration(),ease:"none"}
);
let h=!1;
ScrollTrigger.create({
trigger:a,start:"top bottom",end:"bottom top",onToggle:({
isActive:C}
)=>{
h=C,C?t.play():t.pause()}
}
);
let w=()=>{
document.hidden?t.pause():h&&(t.invalidate(),t.play())}
;
document.addEventListener("visibilitychange",w)}
)}
function Rt(n,a){
let s;
return n=gsap.utils.toArray(n),a=a||{
}
,gsap.context(()=>{
let r=a.onChange,e=0,i=gsap.timeline({
repeat:a.repeat,onUpdate:r&&function(){
let A=i.closestIndex();
e!==A&&(e=A,r(n[A],A))}
,paused:a.paused,defaults:{
ease:"none"}
,onReverseComplete:()=>i.totalTime(i.rawTime()+i.duration()*100)}
),l=n.length,f=n[0].offsetTop,d=[],g=[],o=[],c=[],t=0,h=!1,w=a.center,C=(a.speed||1)*100,S=a.snap===!1?A=>A:gsap.utils.snap(a.snap||1),v=0,x=w===!0?n[0].parentNode:gsap.utils.toArray(w)[0]||n[0].parentNode,k,R=()=>n[l-1].offsetTop+c[l-1]/100*g[l-1]-f+o[0]+n[l-1].offsetHeight*gsap.getProperty(n[l-1],"scaleY")+(parseFloat(a.paddingBottom)||0),P=()=>{
let A=x.getBoundingClientRect(),M;
n.forEach((W,F)=>{
g[F]=parseFloat(gsap.getProperty(W,"height","px")),c[F]=S(parseFloat(gsap.getProperty(W,"y","px"))/g[F]*100+gsap.getProperty(W,"yPercent")),M=W.getBoundingClientRect(),o[F]=M.top-(F?A.bottom:A.top),A=M}
),gsap.set(n,{
yPercent:W=>c[W]}
),k=R()}
,b,E=()=>{
v=w?i.duration()*(x.offsetHeight/2)/k:0,w&&d.forEach((A,M)=>{
d[M]=b(i.labels["label"+M]+i.duration()*g[M]/2/k-v)}
)}
,T=(A,M,W)=>{
let F=A.length,Y=1e10,U=0,j;
for(;
F--;
)j=Math.abs(A[F]-M),j>W/2&&(j=W-j),j<Y&&(Y=j,U=F);
return U}
,L=()=>{
let A,M,W,F,Y;
for(i.clear(),A=0;
A<l;
A++)M=n[A],W=c[A]/100*g[A],F=M.offsetTop+W-f+o[0],Y=F+g[A]*gsap.getProperty(M,"scaleY"),i.to(M,{
yPercent:S((W-Y)/g[A]*100),duration:Y/C}
,0).fromTo(M,{
yPercent:S((W-Y+k)/g[A]*100)}
,{
yPercent:c[A],duration:(W-Y+k-W)/C,immediateRender:!1}
,Y/C).add("label"+A,F/C),d[A]=F/C;
b=gsap.utils.wrap(0,i.duration())}
,I=A=>{
let M=i.progress();
i.progress(0,!0),P(),A&&L(),E(),A?i.time(d[t],!0):i.progress(M,!0)}
,_=()=>I(!0);
gsap.set(n,{
y:0}
),P(),L(),E(),window.addEventListener("resize",_);
function H(A,M){
M=M||{
}
,Math.abs(A-t)>l/2&&(A+=A>t?-l:l);
let W=gsap.utils.wrap(0,l,A),F=d[W];
return F>i.time()!=A>t&&A!==t&&(F+=i.duration()*(A>t?1:-1)),(F<0||F>i.duration())&&(M.modifiers={
time:b}
),t=W,M.overwrite=!0,M.duration===0?i.time(b(F)):i.tweenTo(F,M)}
i.toIndex=(A,M)=>H(A,M),i.closestIndex=A=>{
let M=T(d,i.time(),i.duration());
return A&&(t=M,h=!1),M}
,i.current=()=>h?i.closestIndex(!0):t,i.next=A=>H(i.current()+1,A),i.previous=A=>H(i.current()-1,A),i.times=d,i.progress(1,!0).progress(0,!0),a.reversed&&(i.vars.onReverseComplete(),i.reverse()),i.closestIndex(!0),e=t,r&&r(n[t],t),s=i,i.eventCallback("onComplete",null);
let m=()=>window.removeEventListener("resize",_),q=i.kill.bind(i);
i.kill=function(...A){
return m(),q(...A)}
}
),s}
function It(n){
let a=n.querySelectorAll("[data-work-slider]");
if(!a.length)return;
let s=3,r="all",e="(min-width: 992px)",i=.5,l=.45,f=.5,d=.7,g=.08;
a.forEach(o=>{
let c=Array.from(o.querySelectorAll("[data-work-slide]")),t=Array.from(o.querySelectorAll("[data-work-filter]"));
if(!c.length)return;
let h=o.querySelector("[data-work-filter-list]"),w=o.querySelector('[data-work-filter="all"]');
if(h&&w&&w.parentElement!==h&&h.prepend(w),t.length){
let b=new Map;
c.forEach(E=>{
E.querySelectorAll("[data-work-category]").forEach(T=>{
let L=(T.dataset.workCategory||"").trim().toLowerCase();
L&&b.set(L,(b.get(L)||0)+1)}
)}
),t.forEach(E=>{
let T=(E.dataset.workFilter||"").trim().toLowerCase();
if(T===r)return;
(b.get(T)||0)<s&&(E.setAttribute("hidden",""),E.setAttribute("aria-hidden","true"))}
)}
let C=o.querySelector("[data-work-slides]"),S=o.querySelector("[data-work-filters]"),v=[C,S].filter(Boolean);
o.setAttribute("data-work-ready","true"),v.length&&!V&&gsap.fromTo(v,{
autoAlpha:0}
,{
autoAlpha:1,duration:.5,ease:"osmo",stagger:.05}
);
let x=r;
function k(b,E){
let T=b.querySelectorAll("[data-work-category]");
for(let L of T)if((L.dataset.workCategory||"").trim().toLowerCase()===E)return!0;
return!1}
function R(b){
if(b===x)return;
x=b,t.forEach(L=>{
let _=(L.dataset.workFilter||"").trim().toLowerCase()===b;
L.setAttribute("aria-pressed",_?"true":"false"),L.classList.toggle("is-active",_)}
);
let E=c.filter(L=>!L.hasAttribute("hidden")),T=gsap.timeline();
E.length&&!V?T.to(E,{
autoAlpha:0,scale:.35,duration:.3,ease:"osmo",stagger:.05,overwrite:"auto"}
):E.length&&T.set(E,{
autoAlpha:0}
),T.add(()=>{
c.forEach(_=>{
b===r||k(_,b)?_.removeAttribute("hidden"):_.setAttribute("hidden","")}
);
let L=typeof o._refreshWorkSliderStates=="function";
L&&o._refreshWorkSliderStates();
let I=c.filter(_=>!_.hasAttribute("hidden"));
if(I.length&&!V){
let _=I.map(H=>L?parseFloat(gsap.getProperty(H,"autoAlpha"))||0:1);
gsap.set(I,{
autoAlpha:0,scale:.35}
),gsap.to(I,{
autoAlpha:H=>_[H],scale:1,duration:.3,ease:"osmo",stagger:.05,overwrite:"auto"}
)}
}
)}
t.forEach(b=>{
b.addEventListener("click",()=>{
let E=(b.dataset.workFilter||"").trim().toLowerCase();
E!==x&&R(E)}
)}
),gsap.matchMedia().add(e,()=>{
let b=null,E=null,T=null,L=!1,I=0,_=-1/0,H=!1,m=!1,q=[],A=40,M=2;
function W(){
return c.filter(D=>!D.hasAttribute("hidden"))}
function F(D,z=!0){
let G=W(),Z=z?l:0,re=z?f:0,ne=z?d:0,fe=z?g:0;
G.forEach(ae=>{
let ie=ae===D,he=ae.querySelector("[data-work-overlay]"),te=ae.querySelector("[data-work-content]");
gsap.to(ae,{
autoAlpha:ie?1:.3,duration:Z,ease:"osmo",overwrite:"auto"}
),he&&gsap.to(he,{
autoAlpha:ie?1:0,duration:re,ease:"osmo",overwrite:"auto"}
),te&&gsap.to(te,{
autoAlpha:ie?1:0,yPercent:ie?0:100,duration:ne,delay:ie?fe:0,ease:"osmo",overwrite:"auto"}
)}
)}
function Y(D=!0){
b&&(b.kill(),b=null);
let z=W();
z.length&&(gsap.set(z,{
clearProps:"transform,y,yPercent"}
),b=Rt(z,{
paused:!0,center:!0,speed:1,onChange:G=>{
E=G,F(G,D)}
}
),b&&(b.time(b.times[b.current()]),E=z[b.current()],F(E,D)))}
function U(){
T=null,L=!1,I=0}
function j(){
if(T){
let D=T;
T=null,L=!1,I=0,D.kill()}
}
function Q(){
if(m||(T=null,L=!1,!I))return;
let D=I;
I=0,requestAnimationFrame(()=>{
m||O(D)}
)}
function O(D){
if(!b||!D||m)return;
L=!0;
let z={
duration:i,ease:"osmo",overwrite:!0,onComplete:Q,onInterrupt:Q}
;
T=D>0?b.next(z):b.previous(z),T||Q()}
function p(D){
if(!(!b||!D||m)){
if(L){
I=D;
return}
O(D)}
}
requestAnimationFrame(()=>{
m||(oe&&$&&typeof $.scrollTo=="function"&&$.scrollTo(0,{
immediate:!0,force:!0}
),oe&&$&&$.stop(),window.scrollTo({
top:0,behavior:"instant"}
),document.documentElement.style.overflow="hidden",ge="work-slider",Y())}
);
let u=()=>{
document.hidden||ge==="work-slider"&&(oe&&$&&$.stop(),document.documentElement.style.overflow="hidden")}
;
document.addEventListener("visibilitychange",u),c.forEach(D=>{
let z=D.querySelector("[data-work-image]");
if(!z)return;
let G=()=>{
D===E&&gsap.to(z,{
scale:1.05,duration:.5,ease:"osmo",overwrite:"auto"}
)}
,Z=()=>{
gsap.to(z,{
scale:1,duration:.5,ease:"none",overwrite:"auto"}
)}
;
D.addEventListener("mouseenter",G),D.addEventListener("mouseleave",Z),q.push({
slideEl:D,image:z,onEnter:G,onLeave:Z}
)}
);
let y=D=>{
let z=D.target.closest("[data-work-slide]");
if(!z||!o.contains(z)||z===E)return;
let Z=W().indexOf(z);
Z!==-1&&(D.preventDefault(),D.stopPropagation(),!(!b||m)&&(j(),U(),L=!0,T=b.toIndex(Z,{
duration:i,ease:"osmo",overwrite:!0,onComplete:Q,onInterrupt:Q}
),T||Q()))}
;
o.addEventListener("click",y);
function N(D){
D.preventDefault();
let z=D.deltaY;
if(Math.abs(z)<M)return;
let Z=performance.now(),re=Z-_>A;
if(_=Z,!re)return;
let ne=z>0?1:-1;
p(ne)}
window.addEventListener("wheel",N,{
passive:!1}
);
let B=Observer.create({
target:window,type:"touch",tolerance:40,preventDefault:!0,lockAxis:!0,onPress:()=>{
H=!1}
,onDown:()=>{
H||(H=!0,p(-1))}
,onUp:()=>{
H||(H=!0,p(1))}
,onRelease:()=>{
H=!1}
}
);
return o._refreshWorkSliderStates=()=>{
j(),U(),_=-1/0,H=!1,Y(!1)}
,o._getWorkSliderState=()=>({
activeIndex:b?b.current():0,visibleCount:W().length}
),()=>{
m=!0,document.removeEventListener("visibilitychange",u),window.removeEventListener("wheel",N),B.kill(),j(),U(),_=-1/0,H=!1,b&&(b.kill(),b=null),o.removeEventListener("click",y),q.forEach(({
slideEl:D,image:z,onEnter:G,onLeave:Z}
)=>{
D.removeEventListener("mouseenter",G),D.removeEventListener("mouseleave",Z),gsap.set(z,{
clearProps:"scale"}
)}
),c.forEach(D=>{
gsap.set(D,{
clearProps:"opacity,visibility,transform,y,yPercent,scale"}
);
let z=D.querySelector("[data-work-overlay]"),G=D.querySelector("[data-work-content]");
z&&gsap.set(z,{
clearProps:"opacity,visibility"}
),G&&gsap.set(G,{
clearProps:"opacity,visibility,yPercent"}
)}
),delete o._refreshWorkSliderStates,delete o._getWorkSliderState,ge=null,oe&&$&&$.start(),document.documentElement.style.overflow=""}
}
)}
)}
function Mt(){
let n=document.querySelector(".cursor");
if(!n)return;
gsap.set(n,{
xPercent:-50,yPercent:-50}
);
let a=gsap.quickTo(n,"x",{
duration:.3,ease:"power3"}
),s=gsap.quickTo(n,"y",{
duration:.3,ease:"power3"}
),r=document.querySelectorAll("[data-cursor-zone]");
if(!r.length)return;
let e=i=>{
a(i.clientX),s(i.clientY)}
;
r.forEach(i=>{
let l=d=>{
let g=i.getBoundingClientRect(),o=d&&d.clientX||g.left+g.width/2,c=d&&d.clientY||g.top+g.height/2;
gsap.set(n,{
x:o,y:c}
),i.addEventListener("pointermove",e,{
passive:!0}
)}
,f=()=>{
i.removeEventListener("pointermove",e)}
;
i.addEventListener("pointerenter",l),i.addEventListener("pointerleave",f),typeof addDisposable=="function"&&addDisposable(()=>{
i.removeEventListener("pointerenter",l),i.removeEventListener("pointerleave",f),i.removeEventListener("pointermove",e)}
),i.matches(":hover")&&l(null)}
)}
function _t(){
let n=K.querySelectorAll("[data-multi-image]");
n.length&&n.forEach(a=>{
let s=a.querySelector("[data-multi-image-viewport]"),r=a.querySelector("[data-multi-image-track]"),e=r?Array.from(r.querySelectorAll("[data-multi-image-slide]")):[];
if(!s||!r||!e.length)return;
let i;
if(e.length===1?i="single":e.length===2?i="double":i="slider",a.setAttribute("data-multi-image-layout",i),i!=="slider"){
r.removeAttribute("data-cursor");
return}
let l=r.querySelectorAll("img"),f=Array.from(l).map(t=>t.complete&&t.naturalWidth>0?Promise.resolve():new Promise(h=>{
t.addEventListener("load",h,{
once:!0}
),t.addEventListener("error",h,{
once:!0}
)}
)),d=null,g=()=>{
let t=r.scrollWidth,h=s.offsetWidth;
return{
minX:-Math.max(0,t-h),maxX:0}
}
,o=()=>{
if(d&&(d.kill(),d=null),window.innerWidth<=767){
gsap.set(r,{
clearProps:"x,transform"}
),r.removeAttribute("data-cursor"),r.removeAttribute("data-dragging");
return}
let t=r.scrollWidth,h=s.offsetWidth;
if(t<=h){
gsap.set(r,{
x:0}
),r.removeAttribute("data-cursor");
return}
if(t<=h){
gsap.set(r,{
x:0}
),r.removeAttribute("data-cursor");
return}
r.setAttribute("data-cursor","drag");
let w=g(),C=gsap.getProperty(r,"x"),S=gsap.utils.clamp(w.minX,w.maxX,C);
gsap.set(r,{
x:S}
),d=Draggable.create(r,{
type:"x",bounds:w,inertia:typeof InertiaPlugin<"u",edgeResistance:.85,dragResistance:.05,allowNativeTouchScrolling:!1,cursor:"inherit",activeCursor:"inherit",onPress(){
oe&&$&&$.stop(),r.setAttribute("data-dragging","true")}
,onRelease(){
oe&&$&&!ge&&$.start(),r.setAttribute("data-dragging","false")}
}
)[0]}
;
Promise.all(f).then(()=>{
o(),Ae&&ScrollTrigger.refresh()}
);
let c=Se(()=>{
o()}
,200);
window.addEventListener("resize",c)}
)}
function Dt(){
let n=K.querySelectorAll("[data-cms-next]");
n.length&&n.forEach(a=>{
let s=a.querySelector(".w-dyn-items");
if(!s)return;
let r=Array.from(s.children);
if(!r.length)return;
let e=a.dataset.cmsNextLoop==="true",i=a.querySelector("[data-cms-next-empty]"),l=r.find(o=>o.querySelector(".w--current"));
if(!l){
g();
return}
let f=r.indexOf(l),d=r[f+1]||null;
if(!d&&e&&(d=r[0]!==l?r[0]:null),!d){
r.forEach(o=>o.remove()),g();
return}
r.forEach(o=>{
o!==d&&o.remove()}
);
function g(){
i&&(i.hidden=!1)}
}
)}
function Ft(){
if(!window.matchMedia("(hover: hover) and (pointer: fine)").matches||V)return;
let n=K.querySelectorAll("[data-momentum-hover]");
if(!n.length)return;
let a=30,s=20,r=200,e=gsap.utils.clamp(-1080,1080),i=gsap.utils.clamp(-60,60);
n.forEach(l=>{
let f=0,d=0,g=0,o=0,c=null,t=w=>{
c||(c=requestAnimationFrame(()=>{
g=w.clientX-f,o=w.clientY-d,f=w.clientX,d=w.clientY,c=null}
))}
;
l.addEventListener("mousemove",t),l.querySelectorAll("[data-momentum-hover-item]").forEach(w=>{
let C=w.querySelector("[data-momentum-hover-target]");
if(!C)return;
let S=v=>{
let{
left:x,top:k,width:R,height:P}
=C.getBoundingClientRect(),b=x+R/2,E=k+P/2,T=v.clientX-b,L=v.clientY-E,I=T*o-L*g,_=Math.hypot(T,L)||1,H=I/_,m=e(g*a),q=e(o*a),A=i(H*s);
gsap.to(C,{
inertia:{
x:{
velocity:m,end:0}
,y:{
velocity:q,end:0}
,rotation:{
velocity:A,end:0}
,resistance:r}
,overwrite:"auto"}
)}
;
w.addEventListener("mouseenter",S)}
)}
)}
function Ot(){
let n=K.querySelectorAll("[data-copy-clipboard]");
if(!n.length)return;
let a=2e3;
n.forEach(s=>{
let r=()=>{
let w=s.getAttribute("data-copy-clipboard");
if(w)return w;
let C=s.querySelector("[data-copy-clipboard-value]");
return C?C.textContent.trim():""}
,e=s.querySelector("[data-copy-clipboard-status]");
e||(e=document.createElement("span"),e.setAttribute("data-copy-clipboard-status",""),e.setAttribute("aria-live","polite"),e.setAttribute("aria-atomic","true"),e.style.cssText=["position:absolute","width:1px","height:1px","padding:0","margin:-1px","overflow:hidden","clip:rect(0,0,0,0)","white-space:nowrap","border:0"].join(";
"),s.appendChild(e));
let i=null,l=w=>{
w?s.setAttribute("data-copy-clipboard-state",w):s.removeAttribute("data-copy-clipboard-state")}
,f=w=>{
e.textContent=w}
,d=()=>{
window.clearTimeout(i),i=null,l(null),f("")}
,g=async()=>{
let w=r();
if(w){
if(!navigator.clipboard?.writeText){
l("error"),f("Could not copy to clipboard");
return}
try{
await navigator.clipboard.writeText(w),l("copied"),f("Copied to clipboard")}
catch{
l("error"),f("Could not copy to clipboard")}
window.clearTimeout(i),i=window.setTimeout(d,a)}
}
,o=w=>{
w.preventDefault(),g()}
,c=s.tagName==="BUTTON",t=w=>{
w.key!=="Enter"&&w.key!==" "||(w.preventDefault(),g())}
,h=()=>{
s.getAttribute("data-copy-clipboard-state")||s.blur()}
;
s.addEventListener("click",o),c||s.addEventListener("keydown",t),s.addEventListener("mouseleave",h)}
)}
function Nt(){
if(!window.matchMedia("(hover: hover) and (pointer: fine)").matches||V)return;
let n=K.querySelectorAll("[data-draw]");
if(!n.length)return;
let a="http://www.w3.org/2000/svg",s=4;
n.forEach(r=>{
if(r.querySelector("[data-draw-canvas]"))return;
let e=document.createElementNS(a,"svg");
e.setAttribute("data-draw-canvas",""),e.setAttribute("aria-hidden","true"),e.setAttribute("preserveAspectRatio","none"),r.appendChild(e);
let i=!1,l=0,f=0,d=0,g=0,o=null,c=null,t=()=>{
c=r.getBoundingClientRect(),e.setAttribute("viewBox",`0 0 ${
c.width}
 ${
c.height}
`)}
,h=P=>(c||t(),{
x:P.clientX-c.left,y:P.clientY-c.top}
),w=(P,b,E,T)=>{
let L=document.createElementNS(a,"line");
return L.setAttribute("x1",P),L.setAttribute("y1",b),L.setAttribute("x2",E),L.setAttribute("y2",T),e.appendChild(L),L}
,C=()=>{
if(o=null,!i)return;
let P=d-l,b=g-f;
P*P+b*b<s*s||(w(l,f,d,g),l=d,f=g)}
,S=P=>{
if(P.pointerType!=="mouse")return;
gsap.killTweensOf(e.children),t();
let{
x:b,y:E}
=h(P);
i=!0,l=b,f=E}
,v=P=>{
if(!i)return;
let{
x:b,y:E}
=h(P);
d=b,g=E,!o&&(o=requestAnimationFrame(C))}
,x=()=>{
if(!i)return;
i=!1,c=null,o&&(cancelAnimationFrame(o),o=null);
let P=e.querySelectorAll("line");
P.length&&gsap.to(P,{
strokeOpacity:0,duration:.01,stagger:.01,ease:"none",onComplete:()=>{
e.isConnected&&P.forEach(b=>b.remove())}
}
)}
,k=()=>{
c=null}
,R=()=>{
t()}
;
r.addEventListener("pointerenter",S),r.addEventListener("pointermove",v),r.addEventListener("pointerleave",x),window.addEventListener("scroll",k,{
passive:!0}
),window.addEventListener("resize",R),t()}
)}
function Bt(){
let n=K.querySelectorAll("[data-team-cycle]");
if(!n.length)return;
let a=500,s=window.matchMedia("(hover: hover) and (pointer: fine)").matches;
n.forEach(r=>{
let e=r.querySelectorAll("[data-team-cycle-image]");
if(e.length<2||(e.forEach((o,c)=>{
gsap.set(o,{
autoAlpha:c===0?1:0}
)}
),V))return;
let i=0,l=null,f=()=>{
let o=(i+1)%e.length;
gsap.set(e[i],{
autoAlpha:0}
),gsap.set(e[o],{
autoAlpha:1}
),i=o}
,d=()=>{
l||(l=setInterval(f,a))}
,g=()=>{
l&&(clearInterval(l),l=null)}
;
s?(r.addEventListener("mouseenter",d),r.addEventListener("mouseleave",g),r.addEventListener("focusin",d),r.addEventListener("focusout",o=>{
r.contains(o.relatedTarget)||g()}
)):new IntersectionObserver(c=>{
c.forEach(t=>{
t.isIntersecting?d():g()}
)}
,{
threshold:1}
).observe(r)}
)}
function zt(){
let n=K.querySelectorAll("[data-video-on-hover]");
if(!n.length)return;
let a=window.matchMedia("(hover: hover) and (pointer: fine)").matches;
n.forEach(s=>{
let r=s.querySelector("video"),e=s.getAttribute("data-video-src")||"";
if(!r||!e)return;
r.muted=!0,r.setAttribute("muted",""),r.setAttribute("playsinline",""),r.setAttribute("webkit-playsinline",""),r.playsInline=!0;
let i=()=>{
r.getAttribute("src")||r.setAttribute("src",e)}
,l=()=>{
let g=r.play();
g&&typeof g.then=="function"&&g.catch(o=>console.warn("video play blocked:",o))}
,f=()=>{
i(),s.dataset.videoOnHover="active",l()}
,d=()=>{
s.dataset.videoOnHover="not-active",setTimeout(()=>{
if(s.dataset.videoOnHover!=="active"){
r.pause();
try{
r.currentTime=0}
catch{
}
}
}
,200)}
;
a?(s.addEventListener("mouseenter",f),s.addEventListener("mouseleave",d)):new IntersectionObserver(o=>{
o.forEach(c=>{
c.isIntersecting?f():d()}
)}
,{
threshold:.5}
).observe(s)}
)}
function Ht(){
let n=document.querySelector('[data-cursor]:not([data-cursor="drag"])');
if(!n||!window.matchMedia("(hover: hover) and (pointer: fine)").matches)return;
let a=0,s=0,r=!1,e=!1,i=gsap.quickTo(n,"x",{
duration:.4,ease:"power3.out"}
),l=gsap.quickTo(n,"y",{
duration:.4,ease:"power3.out"}
);
function f(){
e=!1;
let c=document.elementFromPoint(a,s)?.closest("[data-cursor-hover]"),t=n.getBoundingClientRect(),h=!!c,w=t.right>=window.innerWidth;
n.setAttribute("data-cursor",h?w?"active-edge":"active":"")}
function d(){
e||(e=!0,requestAnimationFrame(f))}
let g=c=>{
a=c.clientX,s=c.clientY,r=!0,i(a),l(s),d()}
,o=()=>{
r&&d()}
;
window.addEventListener("mousemove",g),window.addEventListener("scroll",o,{
passive:!0}
)}
window.FinsweetAttributes||(window.FinsweetAttributes=[]);
var Ue=null,je=null,Vt=new Promise(n=>{
je=n}
);
window.FinsweetAttributes.push(["list",()=>{
Ue=window.FinsweetAttributes.modules?.list||null,je()}
]);
var Ke=!0;
async function Wt(n){
if(!window.FinsweetAttributes)return;
if(Ke){
await Vt,Be(n,()=>ze(n));
return}
let a=Ue||window.FinsweetAttributes.modules?.list;
if(!a)return;
if(!n.querySelectorAll('[fs-list-element="list"]').length){
Be(n,()=>ze(n));
return}
let r=Array.from(document.querySelectorAll('nav [fs-list-element="nest-target"]')),e=l=>{
let f=l.querySelectorAll(':scope > [fs-list-element="wrapper"]');
if(!(f.length<=1))for(let d=1;
d<f.length;
d++)f[d].remove()}
,i=r.map(l=>{
let f=new MutationObserver(()=>e(l));
return f.observe(l,{
childList:!0}
),f}
);
if(Array.isArray(a.lists)&&a.lists.length){
let l=a.lists.filter(f=>{
let d=f?.list||f?.element||f?.target;
return d&&n.contains(d)}
);
await Promise.all(l.map(f=>typeof f.restart=="function"?f.restart():typeof f.init=="function"?f.init():Promise.resolve()))}
else if(typeof a.restart=="function")try{
await a.restart([n])}
catch(l){
console.warn("[finsweet] scoped restart failed:",l)}
setTimeout(()=>{
i.forEach(l=>l.disconnect())}
,3e3),r.forEach(e),Be(n,()=>ze(n))}
function Be(n,a){
let s=!1,r=()=>{
s||(s=!0,oe&&$&&$.resize(),Ae&&ScrollTrigger.refresh(),typeof a=="function"&&a())}
,e=-1,i=0,l=3,f=3e3,d=performance.now(),g=()=>{
if(s)return;
let c=n.querySelectorAll('[fs-list-element="nest-target"]'),t=performance.now()-d;
if(c.length===0&&t>f){
r();
return}
if(c.length===e?i++:(i=0,e=c.length),c.length>0&&i>=l){
o(Array.from(c));
return}
requestAnimationFrame(g)}
,o=c=>{
let t=[],h=!1,w=()=>{
if(s)return;
if(c.every(S=>!S.isConnected||S.children.length>0)){
if(t.forEach(S=>S.disconnect()),h)return;
h=!0,requestAnimationFrame(()=>{
r()}
)}
}
;
c.forEach(C=>{
if(C.children.length>0)return;
let S=new MutationObserver(w);
S.observe(C,{
childList:!0,subtree:!1}
),t.push(S)}
),w(),setTimeout(()=>{
t.forEach(C=>C.disconnect()),r()}
,f)}
;
requestAnimationFrame(g)}
function ze(n){
n.querySelector("[data-work-slider]")&&It(n)}
}
)();

