import * as T from '../vendor/three.module.min.js';
import { buildMainHall } from './main-hall.js?v=12';
import { buildMainProjectsRoom } from './room-main-projects.js?v=6';
import { buildFunProjectsRoom } from './room-fun-projects.js?v=7';
import { createAudioEngine } from './audio.js?v=6';
import { createFirstPersonRig } from './first-person-hands.js?v=6';
import { renderChessPieceSvg } from './chess-pieces.js?v=1';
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
let targetDpr = Math.min(window.devicePixelRatio || 1, 1.5);
let activeDpr = targetDpr, avgFrameMs = 16.6, perfAdjustCooldown = 0;
const porchCamera = new T.PerspectiveCamera(66,1,.08,260);
const porchSheet = window.matchMedia('(max-width: 720px)');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
let previewingPorch = false, previewTime = 0, viewingSky = false;
const skyView = $('#sky-view');
const eastSky = new T.Vector3(44,21,-1.5);
skyView.onclick = ()=>{
  viewingSky = !viewingSky;
  skyView.textContent = viewingSky ? 'View porch' : 'View sky';
  fitPorchPreview();
};
function fitPorchPreview() {
  // WebGL viewport coordinates start at the bottom left. setViewport handles DPR.
  const drawer = inspector.getBoundingClientRect();
  const width = porchSheet.matches ? canvas.clientWidth : Math.round(drawer.left);
  const height = porchSheet.matches ? Math.round(drawer.top) : canvas.clientHeight;
  renderer.setViewport(0, canvas.clientHeight-height, width, height);
  porchCamera.aspect = width/height;
  // Frame the outer planters and stalls on the porch, and both duelists in the sky.
  const halfSpan = viewingSky ? .63 : T.MathUtils.clamp(1.05*porchCamera.aspect,.43,.82);
  porchCamera.fov = Math.max(66, T.MathUtils.radToDeg(2*Math.atan(halfSpan/porchCamera.aspect)));
  porchCamera.updateProjectionMatrix();
}
function updatePorchPreview(dt) {
  previewTime += dt;
  // A short centered pullback avoids flying through props from an arbitrary player pose.
  const ease = reduceMotion.matches ? 1 : T.MathUtils.smoothstep(previewTime,0,.32);
  porchCamera.position.set(0, EYE_HEIGHT, 11.6+1.2*ease);
  if(viewingSky) porchCamera.lookAt(hall.getSkyFocus() ?? eastSky);
  else porchCamera.rotation.set(T.MathUtils.degToRad(-2-3*ease),0,0);
}
function applySize() {
  renderer.setPixelRatio(activeDpr);
  renderer.setSize(canvas.clientWidth,canvas.clientHeight,false);
  camera.aspect = canvas.clientWidth/canvas.clientHeight;
  camera.updateProjectionMatrix();
  if(previewingPorch) fitPorchPreview();
}
function resize() {
  targetDpr = Math.min(window.devicePixelRatio || 1, 1.5);
  activeDpr = Math.min(activeDpr, targetDpr);
  applySize();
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
const seasonButton = $('#season');
const porchPlaque = targets.find(item => item.type === 'porch_seasons');
seasonButton.onclick = () => interact(porchPlaque);
$('#season span').textContent = hall.getPorchTheme().name;

function revealSelectedSeason() {
  if(previewingPorch && porchSheet.matches) {
    $('.season-grid [aria-pressed=true]').scrollIntoView({block:'nearest',inline:'center'});
  }
}
porchSheet.addEventListener('change', ()=>{
  if(!previewingPorch) return;
  $('.season-picker details').open = !porchSheet.matches;
  revealSelectedSeason();
});

function porchPicker() {
  const today = hall.getAutoPorchThemeId();
  const labels = {
    holi: 'Holi', easter_sakura: 'Easter & Sakura', midsummer: 'Summer Beach & Lemonade',
    mid_autumn: 'Mid-Autumn Harvest', diwali: 'Diwali', winter_lights: 'Winter Lights'
  };
  content.insertAdjacentHTML('beforeend', `
    <div class="season-grid" role="group" aria-label="Porch themes">
      ${hall.getPorchThemes().map(t => `
        <button data-season="${t.id}">${labels[t.id] || t.name}<small>${t.window}</small></button>
      `).join('')}
    </div>
    <article class="live-panel">
      <div id="season-info" role="status"></div>
      <button id="season-reset">Use today’s theme</button>
      <details ${porchSheet.matches ? '' : 'open'}>
        <summary>About this theme</summary>
        <div id="season-description"></div>
      </details>
    </article>`);
  const buttons = content.querySelectorAll('[data-season]');
  function showTheme() {
    const theme = hall.getPorchTheme();
    $('#season span').textContent = theme.name;
    $('#season-info').innerHTML = `
      <small class="eyebrow">${theme.id === today ? 'Today’s season' : 'Preview'} · ${theme.window}</small>
      <h2>${theme.name}</h2>`;
    $('#season-description').innerHTML = `<small>${theme.region}</small><p>${theme.description}</p>`;
    $('#season-reset').disabled = theme.id === today;
    buttons.forEach(btn => btn.setAttribute('aria-pressed', btn.dataset.season === theme.id));
    revealSelectedSeason();
  }
  function choose(id) {
    if(id === hall.getPorchTheme().id) return;
    hall.setPorchTheme(id);
    audio.playLightSwitch();
    showTheme();
  }
  buttons.forEach(btn => btn.onclick = () => choose(btn.dataset.season));
  $('#season-reset').onclick = () => choose(today);
  showTheme();
}

const pieceNames = { K: 'king', Q: 'queen', R: 'rook', B: 'bishop', N: 'knight', P: 'pawn' };
const squareIndex = ([file, rank]) => rank * 8 + file;
const squareName = i => 'abcdefgh'[i % 8] + (1 + Math.floor(i / 8));

function chessPuzzle() {
  let state = fun.enterChessPuzzle();
  let selected = null, hint = null;
  const white = state.turnColor === 'white';
  const panel = $('#chess-panel');
  panel.innerHTML = `
    <small class="eyebrow">${white ? 'White' : 'Black'} · Move ${Math.floor(state.puzzlePly / 2) + 1} · vs ${state.game.opponent}</small>
    <div class="chessboard" role="group" aria-label="Chessboard. Use arrow keys to move and Enter to select."></div>
    <p id="puzzle-feedback" class="feedback" role="status"></p>
    <div class="demo-controls puzzle-actions">
      <button id="hint-piece">Hint</button><button id="reveal">Reveal Move</button>
      <button id="next-puzzle">Next Puzzle ↻</button>
    </div>`;
  const board = $('.chessboard'), feedback = $('#puzzle-feedback');
  const squares = Array.from({ length: 64 }, (_, pos) => {
    const row = Math.floor(pos / 8), col = pos % 8;
    const idx = white ? (7 - row) * 8 + col : row * 8 + 7 - col;
    const name = squareName(idx);
    const btn = document.createElement('button');
    btn.className = (row + col) % 2 ? 'dark' : 'light';
    btn.dataset.square = idx;
    btn.tabIndex = pos === 0 ? 0 : -1;
    if (col === 0) btn.dataset.rank = name[1];
    if (row === 7) btn.dataset.file = name[0];
    btn.onclick = () => choose(idx);
    btn.onfocus = () => {
      squares.forEach(b => b.tabIndex = b === btn ? 0 : -1);
    };
    btn.onkeydown = e => {
      const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -8, ArrowDown: 8 }[e.key];
      if (!step) return;
      e.preventDefault();
      if (col + step % 8 >= 0 && col + step % 8 < 8) squares[pos + step]?.focus();
    };
    board.append(btn);
    return btn;
  });
  function draw(message, tone = '') {
    const last = state.lastMove;
    squares.forEach(btn => {
      const idx = Number(btn.dataset.square), piece = state.board[idx];
      btn.innerHTML = renderChessPieceSvg(piece);
      btn.dataset.color = piece?.color || '';
      btn.classList.toggle('last', !!last && (idx === squareIndex(last.from) || idx === squareIndex(last.to)));
      btn.classList.toggle('hinted', idx === hint);
      btn.setAttribute('aria-label', `${squareName(idx)}, ${piece ? piece.color + ' ' + pieceNames[piece.type] : 'empty'}`);
      btn.setAttribute('aria-pressed', idx === selected);
      btn.setAttribute('aria-disabled', state.solved);
    });
    feedback.textContent = message;
    feedback.dataset.tone = tone;
    $('#hint-piece').disabled = $('#reveal').disabled = state.solved;
  }
  function choose(idx) {
    if (state.solved) return;
    if (state.board[idx]?.color === state.turnColor) {
      selected = selected === idx ? null : idx;
      draw(selected === null ? 'Select a piece.' : `${squareName(idx)} selected. Choose a destination.`);
    } else if (selected !== null) {
      const result = fun.submitChessPuzzleMove(selected, idx);
      state = result.state;
      audio.playPuzzleResult(result.correct);
      selected = null;
      if (result.correct) hint = null;
      draw(state.feedback, result.correct ? 'success' : 'retry');
    } else {
      draw(`Choose a ${state.turnColor} piece first.`);
    }
  }
  $('#hint-piece').onclick = () => {
    hint = squareIndex(state.hintFrom);
    selected = null;
    draw(`Try moving the ${pieceNames[state.board[hint].type]} on ${squareName(hint)}.`);
  };
  $('#reveal').onclick = () => {
    state = fun.revealChessPuzzleMove();
    selected = hint = null;
    draw(state.feedback);
    $('#next-puzzle').focus({ preventScroll: true });
  };
  $('#next-puzzle').onclick = () => {
    fun.pickRandomChessGame();
    chessPuzzle();
    $('.chessboard button').focus({ preventScroll: true });
    panel.scrollIntoView({ block: 'nearest' });
  };
  draw(`Find Abhiram’s last move. Select a ${state.turnColor} piece, then its destination.`);
}

let updateReplay = null;
function chessExhibit(data) {
  content.insertAdjacentHTML('beforeend', `
    <div class="segments" role="group" aria-label="Chess mode">
      <button id="replay-mode">Live PGN Replay</button>
      <button id="puzzle-mode">Puzzle: What did Abhiram play?</button>
    </div>
    <section id="chess-panel"></section>
    <div class="links">
      <button id="mma-punch-btn">Punch Heavy Bag 🥊</button>
      <a href="${about.chess.url}" target="_blank" rel="noopener noreferrer">Chess.com Profile ↗</a>
    </div><h2>${data.subtitle}</h2><p>${data.description}</p>`);
  const panel = $('#chess-panel');
  function replay() {
    panel.innerHTML = `<article id="game"></article>
      <div class="links"><button id="chess-random">Play Random Game ↻</button></div>
      <h2>Saved Games (3 Rapid · 3 Blitz · 3 Bullet)</h2>
      <div class="chess-picker">${CHESS_GAMES.map((item, idx) =>
        `<button data-chess-index="${idx}"><small>${item.timeClass.toUpperCase()}</small>vs ${item.opponent}</button>`
      ).join('')}</div>`;
    const buttons = panel.querySelectorAll('[data-chess-index]');
    buttons.forEach(btn => btn.onclick = () => fun.pickRandomChessGame(Number(btn.dataset.chessIndex)));
    $('#chess-random').onclick = () => fun.pickRandomChessGame();
    let gameIndex, ply;
    updateReplay = () => {
      const state = fun.getChessState();
      if (gameIndex !== state.gameIndex) {
        gameIndex = state.gameIndex;
        ply = null;
        const g = state.game;
        const player = `monkey_with_drip (${g.myRating})`, other = `${g.opponent} (${g.oppRating})`;
        buttons.forEach((btn, i) => btn.setAttribute('aria-pressed', i === gameIndex));
        $('#game').innerHTML = `
          <span class="status">${g.timeClass.toUpperCase()}</span>${g.date} · ${g.finish === 'checkmated' ? 'Checkmate' : 'Resignation'}
          ${g.accuracy ? ` · ${g.accuracy}% accuracy` : ''}
          <h2>${g.color === 'white' ? player + ' vs ' + other : other + ' vs ' + player}</h2>
          <p>${g.opening} · <span id="ply"></span></p>
          ${links([{label:'View Game on Chess.com', url:g.url}])}
          <details class="pgn-box"><summary>Saved PGN (${g.result})</summary><pre class="pgn">${g.pgn}</pre></details>`;
      }
      if (ply !== state.ply) {
        ply = state.ply;
        $('#ply').textContent = `Ply ${ply}/${state.totalPlies}${state.lastSan ? ` (${state.lastSan})` : ''}`;
      }
    };
    updateReplay();
  }
  function switchMode(puzzle) {
    $('#replay-mode').setAttribute('aria-pressed', !puzzle);
    $('#puzzle-mode').setAttribute('aria-pressed', puzzle);
    if (puzzle) {
      updateReplay = null;
      chessPuzzle();
    } else {
      if (fun.getChessPuzzleState().active) fun.exitChessPuzzle();
      replay();
    }
  }
  $('#replay-mode').onclick = () => { if (!updateReplay) switchMode(false); };
  $('#puzzle-mode').onclick = () => { if (updateReplay) switchMode(true); };
  $('#mma-punch-btn').onclick = () => {
    hands.triggerBagPunch();
    fun.punchBag(-0.35, -0.94);
    audio.playBagPunch();
  };
  switchMode(false);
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
function routingChallenge(host, sync) {
  const routes = { rag: 'Route to Retrieval', lora: 'Load LoRA Cartridge', broken_mask: 'Inspect Broken Response Mask' };
  const cards = [
    {
      prompt: 'Remember our changing product codes.', answer: 'rag',
      reason: 'Retrieval looks up the latest codes without retraining.',
      retry: 'A trained adapter can go stale. Which route reads an up-to-date catalog?'
    },
    {
      prompt: 'Always return tool calls in this strict JSON format.', answer: 'lora',
      reason: 'A LoRA adapter can learn a consistent response format from examples.',
      retry: 'Retrieval supplies facts. Which route trains a repeatable behavior?'
    },
    {
      prompt: 'Debug run: 3 epochs trained, behavior unchanged.', answer: 'broken_mask',
      reason: 'The response mask hid every target token. The run finished with no supervised signal.'
    }
  ];
  host.insertAdjacentHTML('beforeend', '<h2>Punched-Card Routing Challenge</h2>');
  cards.forEach(({ prompt, answer, reason, retry }, i) => {
    const card = document.createElement('section');
    card.className = 'route-card';
    const choices = retry ? ['rag', 'lora'] : ['broken_mask'];
    card.innerHTML = `<small class="eyebrow">Card 0${i + 1}</small><h3>${prompt}</h3>
      <div class="demo-controls">${choices.map(id => `<button data-route="${id}">${routes[id]}</button>`).join('')}</div>
      <p class="feedback" role="status"></p>`;
    const result = card.querySelector('.feedback');
    card.querySelectorAll('button').forEach(btn => btn.onclick = () => {
      const correct = btn.dataset.route === answer;
      if (correct) {
        main.setFinetuneMode(answer);
        sync();
      }
      if (answer === 'broken_mask') audio.playScanResult('fail');
      else audio.playPuzzleResult(correct);
      result.dataset.tone = answer === 'broken_mask' || !correct ? 'retry' : 'success';
      result.textContent = correct ? (retry ? 'Correct! ' : 'Bug found. ') + reason : retry;
    });
    host.append(card);
  });
}

function verificationFactory(host) {
  const tasks = main.getAnyBenchTasks();
  host.innerHTML = `<small class="eyebrow">AnyBench · Verification Factory</small>
    <p class="demo-note">Select a task to run it through the scanner.</p>
    <div class="task-grid">${tasks.map((task, i) =>
      `<button data-task="${i}"><small>0${i + 1}</small>${task.name}</button>`).join('')}</div>
    <div class="receipt" role="status"></div>`;
  const buttons = host.querySelectorAll('[data-task]');
  function printTask(index) {
    const task = main.triggerAnyBenchTask(index);
    buttons.forEach((btn, i) => btn.setAttribute('aria-pressed', index === i));
    host.querySelector('.receipt').innerHTML = `
      <strong>AnyBench · ${task.name}</strong>
      <dl>
        <dt>Parent Commit</dt><dd class="negative">${task.parent}</dd>
        <dt>Historical Fix</dt><dd>${task.fix}</dd>
        <dt>Candidate Patch</dt><dd class="${task.ok ? '' : 'negative'}">${task.ok ? task.candidate : 'TOKEN BUDGET EXHAUSTED'}</dd>
      </dl>${task.summary}`;
    return task;
  }
  buttons.forEach((btn, i) => btn.onclick = () => {
    const task = printTask(i);
    audio.playScanResult(task.ok ? 'pass' : 'timeout');
  });
  printTask(0);
}

// Keep focus on each control as the 3D exhibit changes.
function modeControls(host, label, attribute, modes, read, change) {
  host.innerHTML = `<small class="eyebrow">${label}</small>
    <div class="demo-controls" role="group" aria-label="${label}">${modes.map(([id, name]) =>
      `<button data-${attribute}="${id}">${name}</button>`).join('')}</div>
    <p class="demo-note" role="status"></p>`;
  const buttons = host.querySelectorAll('button');
  function sync() {
    const current = read();
    buttons.forEach((btn, i) => btn.setAttribute('aria-pressed', modes[i][0] === current));
    const note = host.querySelector('.demo-note');
    note.textContent = modes.find(([id]) => id === current)?.[2] || '';
    note.hidden = !note.textContent;
  }
  buttons.forEach((btn, i) => btn.onclick = () => {
    change(modes[i][0]);
    sync();
  });
  sync();
  return sync;
}

function attachLiveControls(key) {
  const host = document.createElement('article');
  host.className = 'live-panel';
  if (key === 'vllm_train') {
    modeControls(host, 'Live experiment · vLLM Express', 'vllm-mode', [
      ['split_kv', '64-Seg Split-KV', '137 → 75 µs · 64 cyan segments fan out and recombine'],
      ['ple_offload', 'PLE Host Offload', '75 → 608 tok/s · amber embedding blocks shuttle from host'],
      ['softcap', 'Triton Softcap', '2.9× kernel · 3 gates fuse into 1 while cruise speed stays constant'],
    ], () => main.getVllmState().mode, id => { main.setVllmMode(id); audio.playLeverPull(); });
  } else if (key === 'anybench_docker') {
    verificationFactory(host);
  } else if (key === 'inference_rack') {
    const sync = modeControls(host, 'Where Knowledge Belongs', 'ft-mode', [
      ['normal', 'Serving Ready', 'Balanced vLLM / Unsloth telemetry across both racks.'],
      ['lora', 'LoRA Cartridge', 'Slides the QLoRA adapter cartridge into the bay (CPT → SFT → SimPO).'],
      ['rag', 'Retrieval Route', 'Routes changing domain facts outward toward the Graph Loom.'],
      ['broken_mask', 'Broken Mask Bug', 'Fans spin at max RPM while supervised tokens stay flat at 0.'],
    ], () => main.getFinetuneState().mode, id => { main.setFinetuneMode(id); audio.playLeverPull(); });
    routingChallenge(host, sync);
  } else if (key === 'lantern_comic') {
    modeControls(host, 'Comic Studio · Light-table mode', 'lt-mode', [
      ['full', 'Full Art'], ['pencils', 'Blue Pencils'], ['wash', 'Emerald Wash']
    ], fun.getLightTableMode, id => { fun.setLightTableMode(id); audio.playLightSwitch(); });
    host.insertAdjacentHTML('beforeend', `
      <div class="demo-controls tools">
        <button id="loupe">Brass Magnifying Loupe</button>
        <button id="issue-note">Slide Issue 05 Note</button>
      </div><p class="demo-note">Watch panel 4 ink itself on the Bristol board as you switch the backlight.</p>`);
    function toggle(selector, read, action, sound) {
      const btn = host.querySelector(selector);
      btn.setAttribute('aria-pressed', read());
      btn.onclick = () => {
        action();
        sound();
        btn.setAttribute('aria-pressed', read());
      };
    }
    toggle('#loupe', fun.getLoupeActive, fun.toggleLoupe, audio.playLightSwitch);
    toggle('#issue-note', fun.getIssueNoteOpen, fun.toggleIssueNote, audio.playCardPickup);
  } else if (key === 'genesis_theater') {
    modeControls(host, 'Live Story Branch', 'branch', [
      ['citadel', 'Emerald Citadel'], ['abyss', 'Shadow Abyss']
    ], fun.getStoryBranch, branch => { fun.setStoryBranch(branch); audio.playLightSwitch(); });
  } else if (key === 'market_arcade') {
    function printTrade() {
      const { feesOn } = fun.getTimestralState();
      host.querySelector('.receipt').innerHTML = `
        <strong>Thermal Trade Receipt</strong>
        <dl><dt>Fees ${feesOn ? 'on' : 'off'}</dt><dd class="${feesOn ? 'negative' : ''}">${feesOn ? '−22.14%' : '+1.08%'}</dd></dl>
        256 TRADES · 51.17% CORRECT DIRECTION · 1.17% PROFITABLE AFTER COSTS`;
    }
    modeControls(host, 'Timestral · The cost of being right', 'fees', [
      ['0', 'FEES OFF (+1.08%)'], ['1', 'FEES ON (−22.14%)']
    ], () => fun.getTimestralState().feesOn ? '1' : '0', id => {
      fun.setTimestralFees(id === '1');
      audio.playArcadeSwitch(id === '1');
      printTrade();
    });
    host.insertAdjacentHTML('beforeend', '<div class="receipt" role="status"></div>');
    printTrade();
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
  } else return;
  content.insertBefore(host, content.children[1] || null);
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
  const liveKeys = new Set(['anybench_docker', 'genesis_theater', 'vllm_train', 'inference_rack', 'lantern_comic', 'market_arcade', 'flysim_terrarium', 'chess_hobbies']);
  inspector.classList.toggle('holding-card', item.type === 'experience' || item.type === 'contact' || liveKeys.has(item.dataKey));
  inspector.classList.toggle('season-picker', item.type === 'porch_seasons');
  switch(item.type) {
    case 'porch_seasons': porchPicker(); break;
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
  if(item.type === 'porch_seasons') {
    previewingPorch = true;
    viewingSky = false;
    skyView.textContent = 'View sky';
    previewTime = 0;
    fitPorchPreview();
    revealSelectedSeason();
  }
}
$('#close').onclick = ()=>inspector.close();
inspector.addEventListener('close', ()=>{
  inspector.classList.remove('holding-card','season-picker');
  if(previewingPorch) {
    previewingPorch = false;
    renderer.setViewport(0,0,canvas.clientWidth,canvas.clientHeight);
  }
  updateReplay = null;
  if(fun.getChessPuzzleState().active) fun.exitChessPuzzle();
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
  if(current==='entry') return hall.getPorchTheme().id==='mid_autumn' ? 'leaves' : 'stone';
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
  // Only raycast the 4 lightweight ID cards when standing near the badge rail (avoids costly per-frame recursive mesh raycasts).
  if (current === 'hall' && camera.position.x < -3.0) {
    ray.setFromCamera(centerNdc, camera);
    let directHit = null, directDist = Infinity;
    for (const item of targets) {
      if (item.type !== 'experience' || !inRange(item)) continue;
      const hit = ray.intersectObject(item.object, true)[0];
      if (hit && hit.distance <= (item.radius || 3) + .6 && hit.distance < directDist) {
        directDist = hit.distance;
        directHit = item;
      }
    }
    if (directHit) return directHit;
  }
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
    const p=camera.position,b=item.collider;
    if(item.open && Math.abs(p.z-item.focusPoint.z)<radius+.1 && p.x>b.minX-radius && p.x<b.maxX+radius) {
      p.z=item.focusPoint.z+(p.z>=item.focusPoint.z?1:-1)*(radius+.11);
    }
    item.setOpen(!item.open);
    if(item.id==='fun_door' && item.open) { fun.pickRandomChessGame(); funDoorRolled=true; }
    audio.playDoor();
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
    hands.triggerBagPunch();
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

const comicDesk = new T.Vector3(-8.8, 1, -11.5), train = new T.Vector3(3.6, 1, -12.6);
const rack = new T.Vector3(8.4, 1, -18.1), terrarium = new T.Vector3(-2.5, 1.2, -11.2);

// Progressively pre-compile every door-open / door-closed WebGL shader permutation and
// pre-upload room CanvasTextures right after initial load so the very first door open/close
// after a reload has zero shader-compilation or texture-upload hitch.
let warmingUp = false;
function uploadTextures(root) {
  if (!renderer.initTexture) return;
  const seen = new Set();
  root.traverse(obj => {
    const mats = Array.isArray(obj.material) ? obj.material : obj.material ? [obj.material] : [];
    for (const m of mats) {
      if (m?.map && !seen.has(m.map)) {
        seen.add(m.map);
        try { renderer.initTexture(m.map); } catch { /* Ignore incomplete images. */ }
      }
    }
  });
}
function compileVisibilityState(porchVis, interiorVis, cosmosVis, mainVis, funVis, extraRoot = null) {
  const saved = [
    hall.porch.visible, hall.interior.visible, hall.cosmos.visible,
    main.group.visible, fun.group.visible,
  ];
  const savedExtra = [];
  if (extraRoot) {
    extraRoot.traverse(o => { savedExtra.push([o, o.visible]); o.visible = true; });
  }
  hall.group.visible = true;
  hall.porch.visible = porchVis;
  hall.interior.visible = interiorVis;
  hall.cosmos.visible = cosmosVis;
  main.group.visible = mainVis;
  fun.group.visible = funVis;
  try { renderer.compile(scene, camera); } catch { /* Non-fatal if context lost. */ }
  [hall.porch.visible, hall.interior.visible, hall.cosmos.visible, main.group.visible, fun.group.visible] = saved;
  for (const [o, vis] of savedExtra) o.visible = vis;
}
function startGpuWarmup() {
  const steps = [
    () => {
      uploadTextures(hall.interior);
      compileVisibilityState(true, true, true, false, false);  // Front Door opening
      compileVisibilityState(false, true, true, false, false); // Main Hall closed
    },
    () => {
      uploadTextures(main.group);
      compileVisibilityState(false, true, true, true, false);  // Main Room Door opening
      compileVisibilityState(false, false, false, true, false); // Main Room closed
    },
    () => {
      uploadTextures(fun.group);
      compileVisibilityState(false, true, true, false, true);  // Fun Room Door opening
      compileVisibilityState(false, false, false, false, true); // Fun Room closed
    },
    () => {
      uploadTextures(hands.viewGroup);
      compileVisibilityState(false, true, true, false, false, hands.viewGroup); // ID card & wraps
    },
  ];
  let idx = 0;
  function nextStep() {
    if (idx >= steps.length) return;
    warmingUp = true;
    steps[idx++]();
    // Skip the warmup frame spike in the adaptive DPR governor.
    requestAnimationFrame(() => { warmingUp = false; });
    if (idx < steps.length) setTimeout(nextStep, 140);
  }
  setTimeout(nextStep, 120);
}
startGpuWarmup();

const clock=new T.Clock();
function frame() {
  const rawDt=clock.getDelta();
  const dt=Math.min(rawDt,.05);
  // Smooth adaptive DPR governor so HiDPI/integrated GPUs maintain fluid 60 FPS.
  if (!warmingUp && rawDt > 0 && rawDt < 0.15) {
    avgFrameMs = avgFrameMs * 0.92 + rawDt * 1000 * 0.08;
    perfAdjustCooldown = Math.max(0, perfAdjustCooldown - dt);
    if (perfAdjustCooldown === 0) {
      if (avgFrameMs > 23 && activeDpr > 0.85) {
        activeDpr = Math.max(0.85, Math.round((activeDpr - 0.15) * 100) / 100);
        applySize();
        perfAdjustCooldown = 1.4;
      } else if (avgFrameMs < 13 && activeDpr < targetDpr) {
        activeDpr = Math.min(targetDpr, Math.round((activeDpr + 0.1) * 100) / 100);
        applySize();
        perfAdjustCooldown = 2.0;
      }
    }
  }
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
    seasonButton.hidden = current !== 'entry';
    roomButtons.forEach(b=>b.setAttribute('aria-current',b.dataset.room===name));
  }
  // Strict room & sub-tree culling: keep doorways always solid while culling occluded rooms, porch, cosmos & their PointLights!
  const inEntry = current === 'entry';
  const inHall = current === 'hall';
  const seeHallFromNorth = (current === 'fun' && visibleThrough(funDoor)) || (current === 'main' && visibleThrough(mainDoor));
  hall.group.visible = true;
  hall.porch.visible = inEntry || (inHall && visibleThrough(frontDoor));
  hall.cosmos.visible = inEntry || inHall || seeHallFromNorth;
  hall.interior.visible = inHall || seeHallFromNorth || (inEntry && visibleThrough(frontDoor));
  main.group.visible = current==='main' || (inHall && visibleThrough(mainDoor));
  fun.group.visible = current==='fun' || (inHall && visibleThrough(funDoor));
  active=travel||inspector.open||pendingCardTimer?null:findTarget();
  hall.setHighlightedBadge(active?.type==='experience'?active.cardIndex:-1);
  hall.update(dt,clock.elapsedTime,{x:camera.position.x,z:camera.position.z,moving:movingNow});
  if(main.group.visible) main.update(dt,clock.elapsedTime);
  if(fun.group.visible) fun.update(dt,clock.elapsedTime);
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
  audio.updateExhibitAmbience(dt, {
    room: current,
    comicDist: camera.position.distanceTo(comicDesk),
    trainDist: camera.position.distanceTo(train),
    rackDist: camera.position.distanceTo(rack),
    flyDist: camera.position.distanceTo(terrarium)
  });
  updateReplay?.();
  prompt.classList.toggle('visible',!!active);
  if(active) {
    const label = active.type==='door' ? `${active.open?'Close':'Open'} ${active.title}` : active.prompt;
    if(prompt.lastElementChild.textContent!==label) prompt.lastElementChild.textContent=label;
  }
  if(previewingPorch) {
    updatePorchPreview(dt);
    hands.feetGroup.visible = false;
  }
  renderer.render(scene,previewingPorch ? porchCamera : camera);
  requestAnimationFrame(frame);
}
frame();
