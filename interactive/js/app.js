import * as T from '../vendor/three.module.min.js';
import { buildMainHall } from './main-hall.js?v=5';
import { buildMainProjectsRoom } from './room-main-projects.js?v=4';
import { buildFunProjectsRoom } from './room-fun-projects.js?v=5';
import { createAudioEngine } from './audio.js?v=4';
import { createFirstPersonRig } from './first-person-hands.js?v=4';
import { ABOUT_DATA as about, EXPERIENCE_CARDS, BLOG_ARTICLES, MAIN_ROOM_EXHIBITS, FUN_ROOM_EXHIBITS, RESUME_DATA as resumeData } from '../data/portfolio-data.js?v=2';
import { CHESS_GAMES } from '../data/chess-games.js';

const $ = selector => document.querySelector(selector);
const canvas = $('#scene'), inspector = $('#inspector'), content = $('main'), prompt = $('#prompt');
const renderer = new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
renderer.toneMapping = T.ACESFilmicToneMapping;
renderer.outputColorSpace = T.SRGBColorSpace;
const scene = new T.Scene(), camera = new T.PerspectiveCamera(66,1,.08,260);
camera.rotation.order = 'YXZ';
scene.add(camera);
scene.fog = new T.FogExp2(0x0c0b0e,.018);
scene.add(new T.HemisphereLight(0xfff0da,0xb49588,1.38));
const audio = createAudioEngine(), keys = new Set();
let current = '';
const hall = buildMainHall({
  onSpaceImpact: () => { if (current === 'hall' || current === 'entry') audio.playSpaceRumble(); }
});
const main = buildMainProjectsRoom();
const fun = buildFunProjectsRoom({
  onChessMove: ({ captured, checkmate }) => { if (current === 'fun') audio.playChessClack(captured, checkmate); }
});
const rooms = [hall,main,fun];
const [frontDoor,funDoor,mainDoor] = hall.doors;
const visibleThrough = door => door.open || door.object.rotation.y > .01;
for(const room of rooms) scene.add(room.group);
const hands = createFirstPersonRig();
camera.add(hands.viewGroup);
scene.add(hands.feetGroup);
const colliders = rooms.flatMap(r=>r.colliders), targets = rooms.flatMap(r=>r.interactables);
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

function experience(initialIndex = 0) {
  content.insertAdjacentHTML('beforeend','<div class="tabs">'+EXPERIENCE_CARDS.map(c=>
    `<button style="--accent:${c.accentColor}">${c.company}<small>${c.active?'CURRENT EMPLOYER · ':'PAST · '}${c.badgeCode}</small></button>`
  ).join('')+'</div><article></article>');
  const tabs = [...content.querySelectorAll('button')];
  function select(i, swapped = false) {
    const c = EXPERIENCE_CARDS[i], card = $('article'), titleEl = $('#title');
    if (titleEl) titleEl.textContent = `${c.company} · Employee ID`;
    tabs.forEach((t,n)=>t.setAttribute('aria-pressed',n===i));
    card.style.setProperty('--accent',c.accentColor);
    const era = c.active
      ? `<span class="status">CURRENT EMPLOYER · ACTIVE ROLE</span>`
      : `<span class="status Closed">PAST EMPLOYER · ${c.badgeCode}</span>`;
    card.innerHTML = `${era}<small>${c.company} · ${c.dates}</small><h2>${c.role}</h2>${c.subrole}
      <ul>${c.highlights.map(h=>`<li>${h}</li>`).join('')}</ul>${tags(c.tags)}`;
    if (swapped) {
      hall.setHeldBadge(i);
      const rec = hall.badgeRecords[i];
      if (rec) hands.swapHeldCard(rec.card, rec.texture);
      audio.playCardPickup();
    }
  }
  tabs.forEach((t,i)=>t.onclick=()=>select(i, true));
  select(initialIndex, false);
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
          <button type="button" id="mma-punch-btn">Punch Heavy Bag 🥊</button>
        </div>
        <details class="pgn-box"><summary>Saved PGN (${g.result})</summary><pre class="pgn">${g.pgn}</pre></details>
      </article>
      <h2>Saved Games (3 Rapid · 3 Blitz · 3 Bullet)</h2>
      <div class="chess-picker">${buttons}</div>`;
    $('#chess-random').onclick = () => { fun.pickRandomChessGame(); render(); };
    $('#mma-punch-btn').onclick = () => { fun.punchBag(-0.35, -0.94); audio.playBagPunch(); };
    content.querySelectorAll('[data-chess-index]').forEach(btn => {
      btn.onclick = () => { fun.pickRandomChessGame(Number(btn.dataset.chessIndex)); render(); };
    });
  }
  render();
}
function contactDesk() {
  const eras = [
    ['2026', 'Panasonic Avionics', 0],
    ['2025', 'Calsoft, Inc.', 1],
    ['2023', 'Softsensor.AI', 2],
    ['2022', 'Blackcoffer', 3],
  ];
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
    <article style="--accent:#ffd291">
      <small>ROTARY TELEPHONE · LIVE STUDIO INTERACTION</small>
      <h2>Dial a Career Era</h2>
      <p>Spin the rotary dial to spotlight the matching Employee ID badge on the opposite wall.</p>
      <div class="demo-controls">${eras.map(([yr, co, idx]) =>
        `<button type="button" data-dial-era="${idx}"><small>${yr}</small>${co}</button>`
      ).join('')}</div>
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
  content.querySelectorAll('[data-dial-era]').forEach(btn => {
    btn.onclick = () => {
      const idx = Number(btn.dataset.dialEra);
      content.querySelectorAll('[data-dial-era]').forEach(b => b.setAttribute('aria-pressed', b === btn));
      hall.dialCareerEra(idx);
      audio.playRotaryDial(4 + idx);
    };
  });
}
function attachLiveControls(key) {
  const host = document.createElement('article');
  host.className = 'live-panel';
  if (key === 'vllm_train') {
    const modes = [
      ['split_kv', '64-Seg Split-KV', '137 → 75 µs · 64 cyan segments fan out and recombine'],
      ['ple_offload', 'PLE Host Offload', '75 → 608 tok/s · amber embedding blocks shuttle from host'],
      ['softcap', 'Triton Softcap', '2.9× kernel · 3 gates fuse into 1 while cruise speed stays constant'],
    ];
    const render = () => {
      const cur = main.getVllmState().mode;
      const activeInfo = modes.find(m => m[0] === cur)?.[2] || '';
      host.style.setProperty('--accent', '#5ce2ff');
      host.innerHTML = `<small>LIVE 3D EXPERIMENT · vLLM EXPRESS</small>
        <div class="demo-controls">${modes.map(([id, label]) =>
          `<button type="button" data-vllm-mode="${id}" aria-pressed="${cur === id}">${label}</button>`
        ).join('')}</div><p class="demo-note">${activeInfo}</p>`;
      host.querySelectorAll('[data-vllm-mode]').forEach(btn => {
        btn.onclick = () => { main.setVllmMode(btn.dataset.vllmMode); audio.playLeverPull(); render(); };
      });
    };
    render();
    content.insertBefore(host, content.children[1] || null);
  } else if (key === 'inference_rack') {
    const modes = [
      ['normal', 'Serving Ready', 'Balanced vLLM / Unsloth telemetry across both racks.'],
      ['lora', 'LoRA Cartridge', 'Slides the QLoRA adapter cartridge into the bay (CPT → SFT → SimPO).'],
      ['rag', 'Retrieval Route', 'Routes changing domain facts outward toward the Graph Loom.'],
      ['broken_mask', 'Broken Mask Bug', 'Fans spin at max RPM while supervised tokens stay flat at 0.'],
    ];
    const render = () => {
      const cur = main.getFinetuneState().mode;
      const activeInfo = modes.find(m => m[0] === cur)?.[2] || '';
      host.style.setProperty('--accent', cur === 'broken_mask' ? '#ff9d5c' : '#85e8ff');
      host.innerHTML = `<small>LIVE 3D EXPERIMENT · WHERE KNOWLEDGE BELONGS</small>
        <div class="demo-controls">${modes.map(([id, label]) =>
          `<button type="button" data-ft-mode="${id}" aria-pressed="${cur === id}">${label}</button>`
        ).join('')}</div><p class="demo-note">${activeInfo}</p>`;
      host.querySelectorAll('[data-ft-mode]').forEach(btn => {
        btn.onclick = () => { main.setFinetuneMode(btn.dataset.ftMode); audio.playLeverPull(); render(); };
      });
    };
    render();
    content.insertBefore(host, content.children[1] || null);
  } else if (key === 'lantern_comic') {
    const modes = [
      ['full', 'Full Art'],
      ['pencils', 'Blue Pencils'],
      ['wash', 'Emerald Wash'],
    ];
    const render = () => {
      const cur = fun.getLightTableMode();
      host.style.setProperty('--accent', '#63ffb1');
      host.innerHTML = `<small>LIVE DRAFTING TABLE · LIGHT-TABLE MODE</small>
        <div class="demo-controls">${modes.map(([id, label]) =>
          `<button type="button" data-lt-mode="${id}" aria-pressed="${cur === id}">${label}</button>`
        ).join('')}</div><p class="demo-note">Watch Panel 4 ink itself live on the Bristol board while switching the backlight.</p>`;
      host.querySelectorAll('[data-lt-mode]').forEach(btn => {
        btn.onclick = () => { fun.setLightTableMode(btn.dataset.ltMode); audio.playLightSwitch(); render(); };
      });
    };
    render();
    content.insertBefore(host, content.children[1] || null);
  } else if (key === 'market_arcade') {
    const render = () => {
      const { feesOn } = fun.getTimestralState();
      host.style.setProperty('--accent', feesOn ? '#ff6478' : '#63ffb1');
      host.innerHTML = `<small>LIVE 3D EXPERIMENT · THE COST OF BEING RIGHT</small>
        <div class="demo-controls">
          <button type="button" data-fees="0" aria-pressed="${!feesOn}">FEES OFF · +1.08%</button>
          <button type="button" data-fees="1" aria-pressed="${feesOn}">FEES ON · −22.14%</button>
        </div>
        <p class="demo-note">${feesOn
          ? '256 trades · 51.17% directionally right · only 1.17% profitable once fees drain each fill.'
          : 'Zero-fee simulation shows +1.08% before real trading costs erase the edge.'}</p>`;
      host.querySelectorAll('[data-fees]').forEach(btn => {
        btn.onclick = () => {
          const next = btn.dataset.fees === '1';
          fun.setTimestralFees(next);
          audio.playArcadeSwitch(next);
          render();
        };
      });
    };
    render();
    content.insertBefore(host, content.children[1] || null);
  } else if (key === 'flysim_terrarium') {
    const flowers = [
      [0, 'Gold'], [1, 'Crimson'], [2, 'Violet'], [3, 'Teal'],
    ];
    host.style.setProperty('--accent', '#64eaff');
    host.innerHTML = `<small>LIVE 3D EXPERIMENT · TEACH THE FLY</small>
      <div class="demo-controls">${flowers.map(([idx, name]) =>
        `<button type="button" data-flower="${idx}" data-bitter="0">🌸 ${name} (Sweet)</button>
         <button type="button" data-flower="${idx}" data-bitter="1">⚠ ${name} (Bitter)</button>`
      ).join('')}</div>
      <p class="demo-note">Release a scent spiral from any flower—watch the fly investigate sweet blooms or swerve away from bitter ones.</p>`;
    host.querySelectorAll('[data-flower]').forEach(btn => {
      btn.onclick = () => {
        fun.triggerFlowerScent(Number(btn.dataset.flower), btn.dataset.bitter === '1');
        audio.playLightSwitch();
      };
    });
    content.insertBefore(host, content.children[1] || null);
  }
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
  const liveKeys = new Set(['vllm_train', 'inference_rack', 'lantern_comic', 'market_arcade', 'flysim_terrarium', 'chess_hobbies']);
  inspector.classList.toggle('holding-card', item.type === 'experience' || item.type === 'contact' || liveKeys.has(item.dataKey));
  switch(item.type) {
    case 'experience': experience(item.cardIndex ?? 0); break;
    case 'blogs': blogs(); break;
    case 'resume': hall.triggerResumeFlip(); resume(); break;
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
      else {
        content.innerHTML += exhibit(data);
        attachLiveControls(item.dataKey);
      }
      break;
  }
  content.scrollTop = 0;
  inspector.showModal();
}
$('#close').onclick = ()=>inspector.close();
inspector.addEventListener('close', ()=>{
  inspector.classList.remove('holding-card');
  if(hands.isHoldingCard()) {
    audio.playCardPutDown();
    hands.putDownCard(()=>hall.setHeldBadge(-1));
  }
});

const EYE_HEIGHT = 1.85, STEP_LEN = .86;
const places = {
  entry:['Entry Porch',0,11,0],
  hall:['Main Hall',0,5.05,0],
  main:['Main Room',4.35,-8.65,-.12],
  fun:['Fun Room',-4.65,-8.65,.33]
};
const roomButtons = [...document.querySelectorAll('[data-room]')];
let yaw=0,pitch=0,travel=null,active=null,drag=null,walk=0,stepCount=0,movingNow=false,camRoll=0,funDoorRolled=false,pendingCardTimer=null;
camera.position.set(0,EYE_HEIGHT,11);
function locationName() {
  const {x,z}=camera.position;
  return z>7?'entry':z>=-6.5?'hall':x>=0?'main':'fun';
}
function floorSurface() {
  if(current==='entry') return 'stone';
  const {x,z}=camera.position;
  if(current==='hall' && Math.abs(x)<1.28 && z>-4.25 && z<6.25) return 'carpet';
  return 'wood';
}
function cancelPendingCard() {
  if(pendingCardTimer) { clearTimeout(pendingCardTimer); pendingCardTimer=null; }
  if(hands.isHoldingCard()) { hands.clearHeldCard(); hall.setHeldBadge(-1); }
}
function jump(name) {
  cancelPendingCard();
  if(inspector.open) inspector.close();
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
  movingNow=distance>.0001;
  if(movingNow) {
    if(Math.floor((walk+distance)/STEP_LEN)>Math.floor(walk/STEP_LEN)) {
      audio.playFootstep(floorSurface(), stepCount++);
    }
    walk+=distance;
  }
  const stridePhase=walk*Math.PI/STEP_LEN;
  p.y=T.MathUtils.damp(p.y,EYE_HEIGHT+(movingNow?.032*Math.sin(stridePhase*2)*.5+.024*Math.abs(Math.sin(stridePhase)):0),16,dt);
  camRoll=T.MathUtils.damp(camRoll,movingNow?.0075*Math.sin(stridePhase):0,12,dt);
}

const direction=new T.Vector3(),delta=new T.Vector3(),ray=new T.Raycaster();
const centerNdc=new T.Vector2(0,0);
const _hingePos=new T.Vector3(),_handleCur=new T.Vector3(),_handleTarget=new T.Vector3();
const _doorChord=new T.Vector3(),_toDoor=new T.Vector3(),_localTarget=new T.Vector3(),_localSwing=new T.Vector3();
const _invCamQuat=new T.Quaternion();
const DOOR_OPEN_ANGLE=Math.PI*5/9;

function computeDoorInteraction(item) {
  const hinge=item.hinge||item.object;
  hinge.updateWorldMatrix(true,false);
  hinge.getWorldPosition(_hingePos);
  const hl=item.handleLocal||new T.Vector3(1.51,1.2,0);
  const curAngle=hinge.rotation.y;
  const targetAngle=item.open?0:DOOR_OPEN_ANGLE;
  // Current & destination handle world positions (hinge local +X rotates around +Y).
  _handleCur.set(
    _hingePos.x+hl.x*Math.cos(curAngle),
    _hingePos.y+hl.y,
    _hingePos.z-hl.x*Math.sin(curAngle)
  );
  _handleTarget.set(
    _hingePos.x+hl.x*Math.cos(targetAngle),
    _hingePos.y+hl.y,
    _hingePos.z-hl.x*Math.sin(targetAngle)
  );
  _doorChord.subVectors(_handleTarget,_handleCur);
  _doorChord.y=0;
  if(_doorChord.lengthSq()<1e-6) _doorChord.set(0,0,item.open?1:-1);
  else _doorChord.normalize();
  _toDoor.subVectors(item.focusPoint,camera.position);
  _toDoor.y=0;
  if(_toDoor.lengthSq()<1e-6) _toDoor.set(0,0,-1);
  else _toDoor.normalize();
  // Door moving away from player => push; moving toward player => pull.
  const action=_toDoor.dot(_doorChord)>=0?'push':'pull';
  camera.updateMatrixWorld(true);
  _localTarget.copy(_handleCur).applyMatrix4(camera.matrixWorldInverse);
  _invCamQuat.copy(camera.quaternion).invert();
  _localSwing.copy(_doorChord).applyQuaternion(_invCamQuat);
  const handSide=_localTarget.x<-.14?'left':'right';
  return {
    action,
    handSide,
    targetLocal:_localTarget.clone(),
    swingDirLocal:_localSwing.clone(),
  };
}

function inRange(item) {
  if(item.type!=='door' && (item.room ? item.room!==current+'_room' : current!=='hall')) return false;
  return camera.position.distanceTo(item.focusPoint)<=(item.radius||3);
}
function findTarget() {
  // Prioritize direct crosshair hit so individual ID cards on the rail are effortlessly selectable.
  ray.setFromCamera(centerNdc,camera);
  let directHit=null,directDist=Infinity;
  for(const item of targets) {
    if(!inRange(item)) continue;
    const hit=ray.intersectObject(item.object,true)[0];
    if(hit && hit.distance<=(item.radius||3)+.6 && hit.distance<directDist) {
      directDist=hit.distance;
      directHit=item;
    }
  }
  if(directHit) return directHit;
  camera.getWorldDirection(direction);
  let best=null,score=-Infinity;
  for(const item of targets) {
    if(!inRange(item)) continue;
    delta.subVectors(item.focusPoint,camera.position);
    const distance=delta.length(),dot=direction.dot(delta.normalize());
    if(dot<=.35 && distance>1.8) continue;
    const value=dot-distance*.09;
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
  if(!item||travel||inspector.open||pendingCardTimer) return;
  if(item.type==='door') {
    const doorMotion=computeDoorInteraction(item);
    const p=camera.position,b=item.collider;
    if(item.open && Math.abs(p.z-item.focusPoint.z)<radius+.1 && p.x>b.minX-radius && p.x<b.maxX+radius) {
      p.z=item.focusPoint.z+(p.z>=item.focusPoint.z?1:-1)*(radius+.11);
    }
    hands.triggerDoorAction(doorMotion);
    item.setOpen(!item.open,.075);
    if(item.id==='fun_door' && item.open) { fun.pickRandomChessGame(); funDoorRolled=true; }
    audio.playDoor(doorMotion.action);
  } else if(item.type==='experience') {
    const idx=item.cardIndex??0;
    const rec=hall.badgeRecords[idx];
    keys.clear();
    drag=null;
    audio.playCardPickup();
    hall.setHeldBadge(idx);
    if(rec) hands.pickUpCard(rec.card,rec.texture);
    pendingCardTimer=setTimeout(()=>{
      pendingCardTimer=null;
      inspect(item);
    },250);
  } else if(item.type==='mma_bag') {
    const dx=item.focusPoint.x-camera.position.x, dz=item.focusPoint.z-camera.position.z;
    const len=Math.hypot(dx,dz)||1;
    fun.punchBag(dx/len,dz/len);
    audio.playBagPunch();
  } else {
    hands.triggerInteractTap(1);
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
  movingNow=false;
  if(travel) { fly(dt); camRoll=T.MathUtils.damp(camRoll,0,12,dt); }
  else if(!inspector.open && !pendingCardTimer) move(dt);
  else camRoll=T.MathUtils.damp(camRoll,0,12,dt);
  camera.rotation.set(pitch,yaw,camRoll,'YXZ');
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
  active=travel||inspector.open||pendingCardTimer?null:findTarget();
  hall.setHighlightedBadge(active?.type==='experience'?active.cardIndex:-1);
  for(const room of rooms) if(room.group.visible) room.update(dt,clock.elapsedTime);
  hands.update(dt,clock.elapsedTime,{
    moving:movingNow,
    walk,
    stepLen:STEP_LEN,
    yaw,
    pitch,
    cameraPos:camera.position,
    travel:Boolean(travel),
    wideViewport:window.innerWidth>780,
  });
  audio.updateFireplaceDistance(camera.position.distanceTo(hall.fireplacePosition));
  prompt.classList.toggle('visible',!!active);
  if(active) {
    let label=active.prompt;
    if(active.type==='door') {
      const verb=computeDoorInteraction(active).action==='pull'?'Pull':'Push';
      label=`${verb} ${active.open?'Close':'Open'} ${active.title}`;
    }
    if(prompt.lastElementChild.textContent!==label) prompt.lastElementChild.textContent=label;
  }
  renderer.render(scene,camera);
  requestAnimationFrame(frame);
}
frame();
