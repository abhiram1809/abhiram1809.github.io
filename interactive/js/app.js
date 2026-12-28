import * as T from '../vendor/three.module.min.js';
import { buildMainHall } from './main-hall.js?v=2';
import { buildMainProjectsRoom } from './room-main-projects.js?v=2';
import { buildFunProjectsRoom } from './room-fun-projects.js?v=2';
import { createAudioEngine } from './audio.js';
import { ABOUT_DATA as about, EXPERIENCE_CARDS, BLOG_ARTICLES, MAIN_ROOM_EXHIBITS, FUN_ROOM_EXHIBITS, RESUME_DATA as resumeData } from '../data/portfolio-data.js';
import { CHESS_GAMES } from '../data/chess-games.js';

const $ = selector => document.querySelector(selector);
const canvas = $('#scene'), inspector = $('#inspector'), content = $('main'), prompt = $('#prompt');
const renderer = new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
renderer.toneMapping = T.ACESFilmicToneMapping;
renderer.outputColorSpace = T.SRGBColorSpace;
const scene = new T.Scene(), camera = new T.PerspectiveCamera(66,1,.15,260);
camera.rotation.order = 'YXZ';
scene.fog = new T.FogExp2(0x0c0b0e,.018);
scene.add(new T.HemisphereLight(0xfff0da,0xb49588,1.38));
const hall = buildMainHall(), main = buildMainProjectsRoom(), fun = buildFunProjectsRoom();
const rooms = [hall,main,fun];
const [frontDoor,funDoor,mainDoor] = hall.doors;
const visibleThrough = door => door.open || door.object.rotation.y > .01;
for(const room of rooms) scene.add(room.group);
const colliders = rooms.flatMap(r=>r.colliders), targets = rooms.flatMap(r=>r.interactables);
const audio = createAudioEngine(), keys = new Set();
function resize() {
  renderer.setPixelRatio(Math.min(window.devicePixelRatio,2));
  renderer.setSize(canvas.clientWidth,canvas.clientHeight,false);
  camera.aspect = canvas.clientWidth/canvas.clientHeight;
  camera.updateProjectionMatrix();
}
resize();
window.addEventListener('resize',resize);

// Only the local portfolio records supply markup. Search text stays in the filter.
const links = entries => '<div class="links">'+entries.map(({label,url})=>
  `<a href="${url}" target="_blank" rel="noopener noreferrer">${label} ↗</a>`).join('')+'</div>';
const tags = list => '<div class="tags">'+list.map(t=>`<span>${t}</span>`).join('')+'</div>';
const contact = links(['email','cv','github','linkedin','youtube'].map((key,i)=>({
  label:[about.links.emailText,'CV','GitHub','LinkedIn','YouTube'][i],url:about.links[key]
})));

function experience() {
  content.insertAdjacentHTML('beforeend','<div class="tabs">'+EXPERIENCE_CARDS.map(c=>
    `<button style="--accent:${c.accentColor}">${c.company}<small>${c.active?'ACTIVE · ':'PAST · '}${c.badgeCode}</small></button>`
  ).join('')+'</div><article></article>');
  const tabs = [...content.querySelectorAll('button')];
  function select(i) {
    const c = EXPERIENCE_CARDS[i], card = $('article');
    tabs.forEach((t,n)=>t.setAttribute('aria-pressed',n===i));
    card.style.setProperty('--accent',c.accentColor);
    const era = c.active
      ? '<span class="status">ACTIVE ROLE</span>'
      : '<span class="status Closed">PAST ROLE</span>';
    card.innerHTML = `${era}<small>${c.dates}</small><h2>${c.role}</h2>${c.subrole}
      <ul>${c.highlights.map(h=>`<li>${h}</li>`).join('')}</ul>${tags(c.tags)}`;
  }
  tabs.forEach((t,i)=>t.onclick=()=>select(i));
  select(0);
}
function blogs() {
  content.insertAdjacentHTML('beforeend','<input type="search" aria-label="Filter articles" placeholder="Filter by topic, date or title"><div id="books"></div>');
  const search = $('input');
  function filter() {
    const q = search.value.trim().toLowerCase();
    $('#books').innerHTML = BLOG_ARTICLES.filter(b=>[b.title,b.category,b.summary,b.date].join(' ').toLowerCase().includes(q))
      .map(b=>`<article style="--accent:${b.spineColor}"><small>${b.date} · ${b.category}</small>
        <h2>${b.title}</h2><p>${b.summary}</p>${links([{label:'Read Article',url:b.url}])}</article>`
      ).join('') || '<p>No matching articles.</p>';
  }
  search.oninput = filter;
  filter();
}
function resume() {
  const c = resumeData.contact;
  const actions = `<div class="links">
    <a href="${c.pdfUrl}" target="_blank" rel="noopener noreferrer">Open Full PDF Resume ↗</a>
    <a href="${c.pdfUrl}" download="Abhiram-Sharma-CV.pdf">Download PDF ↓</a>
    <a href="mailto:${c.email}">${c.email} ↗</a>
    <a href="${c.github}" target="_blank" rel="noopener noreferrer">GitHub ↗</a>
    <a href="${c.linkedin}" target="_blank" rel="noopener noreferrer">LinkedIn ↗</a>
    <a href="${c.youtube}" target="_blank" rel="noopener noreferrer">YouTube ↗</a>
  </div>`;
  const expHtml = EXPERIENCE_CARDS.map(e => `<article style="--accent:${e.accentColor}">
    <small>${e.dates} · ${e.company}</small>
    <h2>${e.role}</h2>${e.subrole}
    <ul>${e.highlights.map(h => `<li>${h}</li>`).join('')}</ul>
  </article>`).join('');
  const skillsHtml = resumeData.skills.map(s => `<article>
    <small>${s.group}</small>${tags(s.items)}
  </article>`).join('');
  content.insertAdjacentHTML('beforeend',
    `<h2>${resumeData.headline}</h2><small>${c.location} · ${about.availability}</small>${actions}
    <h2>Experience</h2>${expHtml}
    <h2>Technical Skills</h2>${skillsHtml}
    <h2>Education</h2><article><h2>${resumeData.education.degree}</h2>
    <small>${resumeData.education.school} · ${resumeData.education.year}</small></article>`);
}
function chessExhibit(data) {
  function render() {
    const state = fun.getChessState();
    const g = state.game;
    const tcColor = g.timeClass === 'rapid' ? '#f5c469' : g.timeClass === 'blitz' ? '#7dd3fc' : '#fca5a5';
    const white = g.color === 'white' ? `monkey_with_drip (${g.myRating})` : `${g.opponent} (${g.oppRating})`;
    const black = g.color === 'black' ? `monkey_with_drip (${g.myRating})` : `${g.opponent} (${g.oppRating})`;
    const finishLabel = g.finish === 'checkmated' ? 'Checkmate' : 'Resignation';
    const accText = g.accuracy ? ` · ${g.accuracy}% accuracy` : '';
    const buttons = CHESS_GAMES.map((item, idx) =>
      `<button data-chess-index="${idx}" aria-pressed="${idx === state.gameIndex}">
        <small>${item.timeClass.toUpperCase()}</small>vs ${item.opponent}
      </button>`).join('');
    content.innerHTML = `<h1 id="title">${data.title}</h1>
      <h2>${data.subtitle}</h2><p>${data.description}</p>
      <article style="--accent:${tcColor}">
        <span class="status">${g.timeClass.toUpperCase()}</span>${g.date} · ${finishLabel}${accText}
        <h2>${white} vs ${black}</h2>
        <p>${g.opening} · Ply ${state.ply}/${state.totalPlies}${state.lastSan ? ` (${state.lastSan})` : ''}</p>
        <div class="links">
          <a href="${g.url}" target="_blank" rel="noopener noreferrer">View Game on Chess.com ↗</a>
          <a href="${about.chess.url}" target="_blank" rel="noopener noreferrer">Chess.com Profile ↗</a>
          <button type="button" id="chess-random">Play Random Game ↻</button>
        </div>
        <details class="pgn-box"><summary>Saved PGN (${g.result})</summary><pre class="pgn">${g.pgn}</pre></details>
      </article>
      <h2>Saved Games (3 Rapid · 3 Blitz · 3 Bullet)</h2>
      <div class="chess-picker">${buttons}</div>`;
    $('#chess-random').onclick = () => { fun.pickRandomChessGame(); render(); };
    content.querySelectorAll('[data-chess-index]').forEach(btn => {
      btn.onclick = () => { fun.pickRandomChessGame(Number(btn.dataset.chessIndex)); render(); };
    });
  }
  render();
}
function contactDesk() {
  content.insertAdjacentHTML('beforeend', `<article style="--accent:#f09458">
      <small>BUSINESS CARD · ${about.location.toUpperCase()}</small>
      <h2>${about.name}</h2>
      <p><strong>${about.title}</strong> · ${about.focus}</p>
      <p>${about.availability}</p>
      <div class="links">
        <a href="${about.links.email}">${about.links.emailText} ↗</a>
        <button type="button" id="copy-email-btn">Copy Email</button>
      </div>
    </article>
    <article style="--accent:#ff4d4d">
      <small>CHANNELS & PROFILES</small>
      <h2>Connect & Watch</h2>
      ${links([
        { label: 'YouTube (@abhiramsharma7464)', url: about.links.youtube },
        { label: 'GitHub', url: about.links.github },
        { label: 'LinkedIn', url: about.links.linkedin },
        { label: 'Resume PDF', url: about.links.cv },
      ])}
    </article>`);
  const copyBtn = $('#copy-email-btn');
  copyBtn.onclick = async () => {
    try {
      await navigator.clipboard.writeText(about.links.emailText);
      copyBtn.textContent = 'Copied ✓';
    } catch {
      copyBtn.textContent = about.links.emailText;
    }
  };
}
function exhibit(data) {
  const items = (data.items||[]).map(i=>`<article>
    ${i.status?`<span class="status ${i.status}">${i.status}</span>`:''}${i.metric||''}
    <h2>${i.label}</h2><p>${i.description}</p>
    ${links([{label:i.status?'View PR':'GitHub',url:i.url},...(i.blog?[{label:'Blog',url:i.blog}]:[])])}</article>`);
  return `<h2>${data.subtitle}</h2><p>${data.description}</p>
    ${data.artwork?`<img src="${data.artwork}" alt="${data.title}">`:''}
    ${items.join('')}${links(data.links||[])}`;
}
function inspect(item) {
  keys.clear();
  drag = null;
  if(document.pointerLockElement) document.exitPointerLock();
  const data = (item.room==='main_room'?MAIN_ROOM_EXHIBITS:FUN_ROOM_EXHIBITS)[item.dataKey];
  content.innerHTML = `<h1 id="title">${data?.title||item.title}</h1>`;
  switch(item.type) {
    case 'experience': experience(); break;
    case 'blogs': blogs(); break;
    case 'resume': resume(); break;
    case 'contact': contactDesk(); break;
    case 'about':
      content.innerHTML += `<img class="profile" src="${about.portraitUrl}" alt="${about.name}">
        <h2>${about.title}</h2><small>${about.location}</small><p>${about.focus}</p>
        <p>${about.bio}</p><p>${about.education}</p><p>${about.mentorship}</p>${tags(about.hobbies)}
        <article>♞ Chess.com · ${about.chess.percentile} percentile
        ${links([{label:about.chess.rating+' Rapid',url:about.chess.url}])}</article>${contact}`;
      break;
    case 'fireplace':
      content.innerHTML += `<h2>${about.name} · ${about.location}</h2><p>${about.availability}</p>${contact}
        <article><h2>← Fun Room</h2>Play a game, run a neural simulation or explore creative projects.
        <h2>Main Room →</h2>Explore inference benchmarks, GPU kernels and open-source contributions.</article>`;
      break;
    case 'exhibit':
      if(item.dataKey === 'chess_hobbies') chessExhibit(data);
      else content.innerHTML += exhibit(data);
      break;
  }
  content.scrollTop = 0;
  inspector.showModal();
}
$('#close').onclick = ()=>inspector.close();

const EYE_HEIGHT = 1.85;
const places = {
  entry:['Entry Porch',0,11,0],
  hall:['Main Hall',0,5.05,0],
  main:['Main Room',4.35,-8.65,-.12],
  fun:['Fun Room',-4.65,-8.65,.33]
};
const roomButtons = [...document.querySelectorAll('[data-room]')];
let yaw=0,pitch=0,travel=null,current='',active=null,drag=null,walk=0,funDoorRolled=false;
camera.position.set(0,EYE_HEIGHT,11);
function locationName() {
  const {x,z}=camera.position;
  return z>7?'entry':z>=-6.5?'hall':x>=0?'main':'fun';
}
function jump(name) {
  const [,x,z,angle]=places[name];
  const door=hall.doors.find(d=>d.id===(name==='main'||name==='fun'?name+'_door':'front_door'));
  if(!door.open) door.setOpen(true);
  keys.clear();
  travel={from:camera.position.clone(),to:new T.Vector3(x,EYE_HEIGHT,z),yaw,pitch,
    turn:Math.atan2(Math.sin(angle-yaw),Math.cos(angle-yaw)),time:0};
}
roomButtons.forEach(b=>b.onclick=()=>jump(b.dataset.room));
function fly(dt) {
  const t=travel;
  t.time+=dt;
  const progress=T.MathUtils.smoothstep(t.time,0,.55);
  camera.position.lerpVectors(t.from,t.to,progress);
  yaw=t.yaw+t.turn*progress;
  pitch=t.pitch*(1-progress);
  if(progress===1) travel=null;
}

const radius=.36, clamp=T.MathUtils.clamp;
function move(dt) {
  const held=(code,arrow)=>Number(keys.has(code)||keys.has('Arrow'+arrow));
  const forward=held('KeyW','Up')-held('KeyS','Down'),right=held('KeyD','Right')-held('KeyA','Left');
  const p=camera.position, x=p.x,z=p.z;
  const step=3.6*dt/Math.max(1,Math.hypot(forward,right));
  p.x+=(right*Math.cos(yaw)-forward*Math.sin(yaw))*step;
  p.z-=(forward*Math.cos(yaw)+right*Math.sin(yaw))*step;
  for(const b of colliders) {
    if(b.disabled) continue;
    const dx=p.x-clamp(p.x,b.minX,b.maxX),dz=p.z-clamp(p.z,b.minZ,b.maxZ);
    const d=Math.hypot(dx,dz);
    if(d>0 && d<radius) {
      p.x+=dx*(radius/d-1);
      p.z+=dz*(radius/d-1);
    }
  }
  const distance=Math.hypot(p.x-x,p.z-z);
  if(distance>.0001) {
    if(Math.floor((walk+distance)/.86)>Math.floor(walk/.86)) audio.playFootstep();
    walk+=distance;
  }
  p.y=T.MathUtils.damp(p.y,EYE_HEIGHT+(distance>.0001?.028*Math.sin(walk*Math.PI/.86):0),18,dt);
}

const direction=new T.Vector3(),delta=new T.Vector3(),ray=new T.Raycaster();
function inRange(item) {
  if(item.type!=='door' && (item.room ? item.room!==current+'_room' : current!=='hall')) return false;
  return camera.position.distanceTo(item.focusPoint)<=(item.radius||3);
}
function findTarget() {
  camera.getWorldDirection(direction);
  let best=null,score=-Infinity;
  for(const item of targets) {
    if(!inRange(item)) continue;
    delta.subVectors(item.focusPoint,camera.position);
    const distance=delta.length(),dot=direction.dot(delta.normalize());
    if(dot<=.35 && distance>1.8) continue;
    const value=dot-distance*.115;
    if(value>score) { best=item; score=value; }
  }
  return best;
}
function clicked(x,y) {
  ray.setFromCamera({x:2*x/canvas.clientWidth-1,y:1-2*y/canvas.clientHeight},camera);
  let nearest=Infinity,hit=null;
  for(const item of targets) {
    if(!inRange(item)) continue;
    const first=ray.intersectObject(item.object,true)[0];
    if(first && first.distance<nearest) { nearest=first.distance; hit=item; }
  }
  return hit;
}
function interact(item=active) {
  if(!item||travel||inspector.open) return;
  if(item.type==='door') {
    const p=camera.position,b=item.collider;
    if(item.open && Math.abs(p.z-item.focusPoint.z)<radius+.1 && p.x>b.minX-radius && p.x<b.maxX+radius) {
      p.z=item.focusPoint.z+(p.z>=item.focusPoint.z?1:-1)*(radius+.11);
    }
    item.setOpen(!item.open);
    if(item.id==='fun_door' && item.open) { fun.pickRandomChessGame(); funDoorRolled=true; }
    audio.playDoor();
  } else {
    audio.playInteract();
    inspect(item);
  }
}
prompt.onclick=$('#touch').onclick=()=>interact();
$('#sound').onclick=event=>{
  audio.setMuted(!audio.isMuted());
  event.currentTarget.setAttribute('aria-pressed',audio.isMuted());
  event.currentTarget.setAttribute('aria-label',audio.isMuted()?'Unmute audio':'Mute audio');
};

function start() {
  $('#welcome').style.opacity='0';
  audio.unlock();
}
window.addEventListener('pointerdown',start,true);
window.addEventListener('keydown',e=>{
  if(inspector.open) {
    if(e.code==='KeyE' && !e.repeat && !e.target.matches('input')) inspector.close();
    return;
  }
  if(e.metaKey||e.ctrlKey||e.altKey) return;
  if(!e.repeat) start();
  if(e.code==='KeyE'&&!e.repeat) interact();
  if(e.code.startsWith('Arrow')||['KeyW','KeyA','KeyS','KeyD'].includes(e.code)) {
    e.preventDefault();
    keys.add(e.code);
  }
});
window.addEventListener('keyup',e=>keys.delete(e.code));
window.addEventListener('blur',()=>{ keys.clear(); drag=null; });
for(const button of document.querySelectorAll('[data-key]')) {
  button.onpointerdown=e=>{
    button.setPointerCapture(e.pointerId);
    keys.add(button.dataset.key);
  };
  button.onlostpointercapture=()=>keys.delete(button.dataset.key);
}
function look(dx,dy,speed) {
  if(inspector.open||travel) return;
  yaw-=dx*speed;
  pitch=clamp(pitch-dy*speed,-1.42,1.42);
}
document.addEventListener('mousemove',e=>{
  if(document.pointerLockElement===canvas) look(e.movementX,e.movementY,.0023);
});
canvas.onpointerdown=e=>{
  if(e.button!==0||!e.isPrimary) return;
  if(document.pointerLockElement===canvas) { interact(); return; }
  canvas.setPointerCapture(e.pointerId);
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,length:0};
};
canvas.onpointermove=e=>{
  if(drag?.id!==e.pointerId) return;
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  drag.length+=Math.hypot(dx,dy);
  drag.x=e.clientX; drag.y=e.clientY;
  look(dx,dy,e.pointerType==='touch'?.005:.0035);
};
canvas.onpointercancel=()=>{drag=null;};
canvas.onpointerup=e=>{
  if(drag?.id!==e.pointerId) return;
  const tap=drag.length<5;
  drag=null;
  if(!tap||travel) return;
  const hit=clicked(e.clientX,e.clientY);
  if(hit) interact(hit);
  if(!inspector.open && e.pointerType==='mouse') {
    try { canvas.requestPointerLock?.()?.catch(()=>{}); } catch { /* Drag stays available. */ }
  }
};

const clock=new T.Clock();
function frame() {
  const dt=Math.min(clock.getDelta(),.05);
  if(travel) fly(dt);
  else if(!inspector.open) move(dt);
  camera.rotation.set(pitch,yaw,0,'YXZ');
  const name=locationName();
  if(name!==current) {
    const prev=current;
    current=name;
    if(name==='fun' && prev!=='fun') {
      if(!funDoorRolled) fun.pickRandomChessGame();
      funDoorRolled=false;
    } else if(prev==='fun') {
      funDoorRolled=false;
    }
    $('#room').textContent=places[name][0];
    roomButtons.forEach(b=>b.setAttribute('aria-current',b.dataset.room===name));
  }
  hall.interior.visible = current!=='entry' || visibleThrough(frontDoor);
  main.group.visible = current==='main' || (hall.interior.visible && visibleThrough(mainDoor));
  fun.group.visible = current==='fun' || (hall.interior.visible && visibleThrough(funDoor));
  for(const room of rooms) if(room.group.visible) room.update(dt,clock.elapsedTime);
  audio.updateFireplaceDistance(camera.position.distanceTo(hall.fireplacePosition));
  active=travel||inspector.open?null:findTarget();
  prompt.classList.toggle('visible',!!active);
  if(active && prompt.lastElementChild.textContent!==active.prompt) prompt.lastElementChild.textContent=active.prompt;
  renderer.render(scene,camera);
  requestAnimationFrame(frame);
}
frame();
