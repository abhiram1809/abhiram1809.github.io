import * as THREE from '../vendor/three.module.min.js';
import { CHESS_GAMES } from '../data/chess-games.js';

const names = { P: 'pawn', N: 'knight', B: 'bishop', R: 'rook', Q: 'queen', K: 'king' };
const files = 'abcdefgh';
const coords = i => [i % 8, Math.floor(i / 8)];
const index = (file, rank) => rank * 8 + file;

// The starting square is a stable identity, even after promotion.
const start = Array.from('RNBQKBNRPPPPPPPP' + '.'.repeat(32) + 'pppppppprnbqkbnr', (c, id) =>
  c === '.' ? null : { id, type: c.toUpperCase(), color: id < 16 ? 'white' : 'black', moved: false });

export function parsePgnMoves(pgn) {
  const text = pgn.replace(/\[(?:"(?:\\.|[^"\\])*"|[^"\]])*\]|\{[^}]*\}|;[^\r\n]*/g, ' ');
  let depth = 0, main = '';
  for (const ch of text) {
    if (ch === '(') depth++;
    else if (ch === ')') {
      if (!depth) throw new Error('Unexpected PGN variation end');
      depth--;
      main += ' ';
    } else if (!depth) main += ch;
  }
  if (depth) throw new Error('Unclosed PGN variation');
  return main.replace(/\d+\.{1,3}|\.{3}|\$\d+|[!?]+/g, ' ').split(/\s+/)
    .filter(token => token && !/^(?:1-0|0-1|1\/2-1\/2|\*|e\.p\.)$/.test(token));
}

function reaches(board, from, to, capture) {
  if (from === to) return false;
  const { type, color } = board[from];
  const dx = to % 8 - from % 8, dy = (to >> 3) - (from >> 3);
  const x = Math.abs(dx), y = Math.abs(dy);
  switch (type) {
    case 'P': {
      const dir = color === 'white' ? 1 : -1;
      if (capture) return x === 1 && dy === dir;
      return !x && (dy === dir || (dy === 2*dir && (from >> 3) === (dir === 1 ? 1 : 6)
        && !board[from + 8*dir]));
    }
    case 'K': return Math.max(x, y) === 1;
    case 'N': return x*y === 2;
    case 'B': if (x !== y) return false; break;
    case 'R': if (x && y) return false; break;
    case 'Q': if (x && y && x !== y) return false; break;
  }
  const delta = Math.sign(dx) + 8*Math.sign(dy);
  for (let i = from + delta; i !== to; i += delta) if (board[i]) return false;
  return true;
}

function inCheck(board, color) {
  const king = board.findIndex(p => p?.color === color && p.type === 'K');
  return board.some((p, i) => p && p.color !== color && reaches(board, i, king, true));
}

function relocate(board, from, to) {
  board[to] = { ...board[from], moved: true };
  board[from] = null;
}

function castle(board, color, long) {
  const rank = color === 'white' ? 0 : 7;
  const from = index(4, rank), rook = index(long ? 0 : 7, rank);
  const mid = from + (long ? -1 : 1), to = from + (long ? -2 : 2);
  if (board[from]?.type !== 'K' || board[rook]?.type !== 'R' ||
      [from, rook].some(i => board[i].color !== color || board[i].moved) ||
      !reaches(board, rook, from, true) || inCheck(board, color)) return null;
  const next = board.slice();
  relocate(next, from, mid);
  if (inCheck(next, color)) return null;
  relocate(next, mid, to);
  relocate(next, rook, mid);
  if (inCheck(next, color)) return null;
  return { next, from, to, castleRook: { pieceId: board[rook].id, from: coords(rook), to: coords(mid) } };
}

function resolve(board, color, san, ep) {
  const move = san.replace(/[+#]+$/, '').replaceAll('0', 'O');
  if (/^O-O(-O)?$/.test(move)) return castle(board, color, move === 'O-O-O');
  const match = /^([KQRBN])?([a-h])?([1-8])?(x)?([a-h])([1-8])(?:=([QRBN]))?$/.exec(move);
  if (!match) return null;
  const [, type = 'P', file, rank, take, dest, row, promotion] = match;
  const to = index(files.indexOf(dest), row - 1);
  if (type === 'P' && (rank || !!file !== !!take)) return null;
  if (!!promotion !== (type === 'P' && (row === '1' || row === '8'))) return null;
  const captured = type === 'P' && take && to === ep ? to + (color === 'white' ? -8 : 8) : to;
  const victim = board[captured];
  if (!!take !== !!victim || victim?.color === color || victim?.type === 'K') return null;

  let legal = null;
  for (let from = 0; from < 64; from++) {
    const piece = board[from];
    if (piece?.color !== color || piece.type !== type ||
        (file && files[from % 8] !== file) || (rank && (from >> 3) !== rank - 1) ||
        !reaches(board, from, to, take)) continue;
    const next = board.slice();
    next[captured] = null;
    relocate(next, from, to);
    if (promotion) next[to].type = promotion;
    if (inCheck(next, color)) continue;
    if (legal) return null; // Ambiguous SAN
    legal = { next, from, to, capturedId: victim?.id ?? null, promotion: names[promotion] };
  }
  return legal;
}

function compileGame(pgn, player) {
  let board = start, ep = null, puzzle;
  const steps = parsePgnMoves(pgn).map((san, i) => {
    const color = i % 2 ? 'black' : 'white';
    const result = resolve(board, color, san, ep);
    if (!result) throw new Error(`Illegal or ambiguous SAN at ply ${i+1}: ${san}`);
    const { next, from, to, capturedId = null, castleRook, promotion } = result;
    const piece = board[from];
    ep = piece.type === 'P' && Math.abs(to-from) === 16 ? (from+to)/2 : null;
    // PGNs can include a reply before resignation. Keep the player's last turn.
    if (color === player) puzzle = { puzzlePly: i, before: board, after: next };
    board = next;
    return { ply: i+1, san, color, pieceId: piece.id, from: coords(from), to: coords(to),
      capturedId, castleRook, promotion, isKnight: piece.type === 'N' };
  });
  return { steps, ...puzzle };
}

export function buildGameTimeline(pgn) {
  return compileGame(pgn).steps;
}

const timelines = CHESS_GAMES.map(game => compileGame(game.pgn, game.color));
const landingTime = 0.85, plyDuration = 1.15, finalPause = 3.5;

export function createChessReplay({ boardGroup, pieceFactory, squarePos, onGameChange, onMove, onChessWin }) {
  const pieces = [], originals = [], promotions = new Map();
  function make(type, id, square) {
    const mesh = pieceFactory(type, ...square, start[id].color === 'white');
    if (mesh.parent !== boardGroup) boardGroup.add(mesh);
    return mesh;
  }
  for (const piece of start) {
    if (piece) originals[piece.id] = make(names[piece.type], piece.id, coords(piece.id));
  }

  const halo = new THREE.Mesh(new THREE.RingGeometry(0.074, 0.091, 48),
    new THREE.MeshBasicMaterial({ color: 0xffc45b, transparent: true, depthWrite: false,
      blending: THREE.AdditiveBlending, toneMapped: false }));
  halo.rotation.x = -Math.PI/2;
  boardGroup.add(halo);
  const light = new THREE.PointLight(0xffba40, 0, 0.6);
  boardGroup.add(light);
  const highlights = new THREE.InstancedMesh(halo.geometry, halo.material.clone(), 16);
  highlights.material.color.set(0x65ffcb);
  highlights.material.opacity = 0.44;
  boardGroup.add(highlights);

  let gameIndex = -1, steps, puzzlePly, ply, elapsed, trays, captureStart, puzzle;
  function getState() {
    return { game: CHESS_GAMES[gameIndex], gameIndex, ply, totalPlies: steps.length,
      lastSan: steps[ply-1]?.san ?? '', totalGames: CHESS_GAMES.length };
  }

  function selectGame(index) {
    const count = CHESS_GAMES.length;
    if (!Number.isInteger(index) || index < 0 || index >= count) {
      index = Math.floor(Math.random() * (gameIndex < 0 ? count : count-1));
      if (gameIndex >= 0 && index >= gameIndex) index++;
    }
    gameIndex = index;
    ({ steps, puzzlePly } = timelines[index]);
    resetPosition(false);
    const state = getState();
    onGameChange?.(state);
    return state;
  }

  function resetPosition(active) {
    puzzle = { active, solved: false, revealed: false, attempts: 0, feedback: '' };
    elapsed = 0;
    ply = active ? puzzlePly : 0;
    trays = { white: 0, black: 0 };
    captureStart = null;
    halo.visible = light.visible = false;
    highlights.visible = active;
    originals.forEach((mesh, id) => {
      if (pieces[id] && pieces[id] !== mesh) pieces[id].removeFromParent();
      if (!mesh.parent) boardGroup.add(mesh);
      pieces[id] = mesh;
      mesh.position.copy(squarePos(...coords(id)));
      mesh.scale.setScalar(1);
    });
    if (!active) return;
    // Reconstruct the tray order and promoted meshes without replaying any events.
    for (let i = 0; i < ply; i++) {
      const step = steps[i];
      if (step.capturedId !== null) transfer(step.capturedId, 1);
      finishStep(step);
    }
    highlights.count = 0;
    const matrix = new THREE.Matrix4().makeRotationX(-Math.PI/2);
    timelines[gameIndex].before.forEach((piece, i) => {
      if (!piece) return;
      const pos = squarePos(...coords(i));
      pieces[piece.id].position.copy(pos);
      if (piece.color === CHESS_GAMES[gameIndex].color) {
        highlights.setMatrixAt(highlights.count++, matrix.setPosition(pos.x, pos.y+0.002, pos.z));
      }
    });
    highlights.instanceMatrix.needsUpdate = true;
    highlights.computeBoundingSphere();
  }

  function getPuzzleState() {
    const game = CHESS_GAMES[gameIndex], { before, after } = timelines[gameIndex];
    const move = step => step && { from: [...step.from], to: [...step.to], san: step.san };
    const solution = move(steps[puzzlePly]);
    return { ...puzzle, gameIndex, game, puzzlePly, turnColor: game.color,
      board: (puzzle.solved ? after : before).map(p => p && { type: p.type, color: p.color }),
      solution, hintFrom: [...solution.from], lastMove: puzzle.solved ? solution : move(steps[puzzlePly-1]) ?? null };
  }

  function enterPuzzleMode() {
    resetPosition(true);
    return getPuzzleState();
  }

  function exitPuzzleMode() {
    puzzle.active = highlights.visible = false;
    return getState();
  }

  function solve(revealed) {
    puzzle.solved = true;
    puzzle.revealed = revealed;
    puzzle.feedback = (revealed ? 'Abhiram played ' : 'Correct! ') + steps[puzzlePly].san;
    highlights.visible = false;
    if (!revealed) onChessWin?.();
  }

  function submitPuzzleMove(fromIndex, toIndex) {
    let correct = false;
    if (puzzle.active && !puzzle.solved) {
      const { from, to } = steps[puzzlePly];
      const rightPiece = fromIndex === index(...from);
      correct = rightPiece && toIndex === index(...to);
      if (correct) solve(false);
      else {
        puzzle.attempts++;
        puzzle.feedback = rightPiece ? 'Right piece! Look for a sharper square.'
          : 'Try another move for ' + CHESS_GAMES[gameIndex].color + '.';
      }
    }
    return { correct, state: getPuzzleState() };
  }

  function revealPuzzleMove() {
    if (puzzle.active && !puzzle.solved) solve(true);
    return getPuzzleState();
  }

  function glide(move, t, height) {
    const mesh = pieces[move.pieceId];
    mesh.position.lerpVectors(squarePos(...move.from), squarePos(...move.to), t);
    mesh.position.y += Math.sin(Math.PI*t)*height;
  }

  function transfer(id, t) {
    const mesh = pieces[id], color = start[id].color;
    captureStart ??= mesh.position.clone(); // En passant starts off the destination square.
    const end = new THREE.Vector3(color === 'white' ? -0.9 : 0.9, 0.052, (trays[color]-7)*0.105);
    const travel = THREE.MathUtils.smoothstep(t, 0.15, 0.85);
    mesh.position.lerpVectors(captureStart, end, travel);
    mesh.position.y += 0.41*Math.sin(Math.PI*t);
    mesh.scale.setScalar(1 - 0.4*t);
  }

  function promote({ pieceId, promotion, to }) {
    const key = pieceId + promotion;
    const pawn = pieces[pieceId];
    const mesh = promotions.get(key) ?? make(promotion, pieceId, to);
    promotions.set(key, mesh);
    if (!mesh.parent) boardGroup.add(mesh);
    mesh.position.copy(pawn.position);
    mesh.scale.setScalar(1);
    pawn.removeFromParent();
    pieces[pieceId] = mesh;
  }

  function finishStep(step) {
    if (step.promotion) promote(step);
    if (step.capturedId !== null) trays[start[step.capturedId].color]++;
    captureStart = null;
  }

  function update(dt) {
    if (!Number.isFinite(dt) || dt <= 0) return;
    if (puzzle.active && (!puzzle.solved || ply > puzzlePly)) return;
    const previous = elapsed;
    elapsed += Math.min(dt, 0.1);
    if (ply === steps.length) {
      if (elapsed >= finalPause) return selectGame();
      const winner = CHESS_GAMES[gameIndex].color === 'white' ? 4 : 60;
      light.visible = true;
      light.position.copy(pieces[winner].position);
      light.position.y += 0.36;
      light.intensity = 0.19 + 0.07*Math.sin(elapsed*5);
      halo.material.opacity = 0.72 + 0.2*Math.sin(elapsed*5);
      return;
    }

    const step = steps[ply];
    const t = THREE.MathUtils.smoothstep(elapsed, 0, landingTime);
    glide(step, t, step.isKnight ? 0.34 : 0.08);
    // Carry the rook above the king as their paths cross.
    if (step.castleRook) glide(step.castleRook, t, 0.66);
    if (step.capturedId !== null) transfer(step.capturedId, THREE.MathUtils.smoothstep(elapsed, 0, 0.72));
    halo.visible = true;
    halo.position.copy(pieces[step.pieceId].position);
    halo.position.y = squarePos(...step.to).y + 0.002;
    halo.material.opacity = 0.6 + 0.22*Math.sin(Math.PI*t);
    if (previous < landingTime && elapsed >= landingTime) {
      const checkmate = step.san.endsWith('#');
      if (checkmate && (!puzzle.solved || puzzle.revealed)) onChessWin?.();
      onMove?.({ san: step.san, captured: step.capturedId !== null, checkmate, ply: step.ply });
    }
    if (elapsed >= plyDuration) {
      finishStep(step);
      elapsed -= plyDuration;
      ply++;
    }
  }

  selectGame();
  return { selectGame, getState, update, enterPuzzleMode, exitPuzzleMode, getPuzzleState,
    submitPuzzleMove, revealPuzzleMove };
}
