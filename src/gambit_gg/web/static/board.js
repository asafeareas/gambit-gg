/* Interactive Chessboard Replay & Free Simulation Component for gambit.gg */

const PIECE_SVGS = (() => {
  const wFill = "#f7f6f2";
  const wStroke = "#1d1b19";
  const bFill = "#23211e";
  const bStroke = "#141210";
  const bAccent = "#d4d0c5";

  const wrap = (inner) =>
    `<svg viewBox="0 0 45 45" class="chess-piece-svg" aria-hidden="true">${inner}</svg>`;

  return {
    P: wrap(`<path d="M22.5 9c-2.21 0-4 1.79-4 4 0 .89.29 1.71.78 2.38C17.33 16.5 16 18.59 16 21c0 2.03.94 3.84 2.41 5.03-3 1.06-7.41 5.55-7.41 13.47h23c0-7.92-4.41-12.41-7.41-13.47 1.47-1.19 2.41-3 2.41-5.03 0-2.41-1.33-4.5-3.28-5.62.49-.67.78-1.49.78-2.38 0-2.21-1.79-4-4-4z" fill="${wFill}" stroke="${wStroke}" stroke-width="1.6" stroke-linecap="round"/>`),
    p: wrap(`<path d="M22.5 9c-2.21 0-4 1.79-4 4 0 .89.29 1.71.78 2.38C17.33 16.5 16 18.59 16 21c0 2.03.94 3.84 2.41 5.03-3 1.06-7.41 5.55-7.41 13.47h23c0-7.92-4.41-12.41-7.41-13.47 1.47-1.19 2.41-3 2.41-5.03 0-2.41-1.33-4.5-3.28-5.62.49-.67.78-1.49.78-2.38 0-2.21-1.79-4-4-4z" fill="${bFill}" stroke="${bStroke}" stroke-width="1.6" stroke-linecap="round"/>`),

    R: wrap(`<g fill="${wFill}" stroke="${wStroke}" stroke-width="1.5" stroke-linejoin="round"><path d="M9 39h27v-3H9v3zM12 36v-4h21v4H12zM11 14V9h4v2h5V9h5v2h5V9h4v5"/><path d="M34 14l-3 3H14l-3-3"/><path d="M31 17v12.5H14V17"/><path d="M31 29.5l1.5 2.5h-20l1.5-2.5"/></g>`),
    r: wrap(`<g fill="${bFill}" stroke="${bStroke}" stroke-width="1.5" stroke-linejoin="round"><path d="M9 39h27v-3H9v3zM12.5 32l1.5-2.5h17l1.5 2.5h-20zM12 36v-4h21v4H12z"/><path d="M14 29.5v-13h17v13H14zM14 16.5L11 14h23l-3 2.5H14zM11 14V9h4v2h5V9h5v2h5V9h4v5H11z"/><path d="M12 35.5h21M13 31.5h19M14 29.5h17M14 16.5h17M11 14h23" fill="none" stroke="${bAccent}" stroke-width="1"/></g>`),

    N: wrap(`<g fill="${wFill}" stroke="${wStroke}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M22 10c10.5 1 16.5 8 16 29H15c0-9 10-6.5 8-21"/><path d="M24 18c.38 2.91-5.55 7.37-8 9-3 2-2.82 4.34-5 4-1.042-.94 1.41-3.04 0-3-1 0 .19 1.23-1 2-1 0-4.003 1-4-4 0-2 6-12 6-12s1.89-1.9 2-3.5c-.73-.994-.5-2-.5-3 1-1 3 2.5 3 2.5h2s.78-1.992 2.5-3c1 0 1 3 1 3"/><circle cx="15" cy="15.5" r="1" fill="${wStroke}"/></g>`),
    n: wrap(`<g fill="${bFill}" stroke="${bStroke}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M22 10c10.5 1 16.5 8 16 29H15c0-9 10-6.5 8-21"/><path d="M24 18c.38 2.91-5.55 7.37-8 9-3 2-2.82 4.34-5 4-1.042-.94 1.41-3.04 0-3-1 0 .19 1.23-1 2-1 0-4.003 1-4-4 0-2 6-12 6-12s1.89-1.9 2-3.5c-.73-.994-.5-2-.5-3 1-1 3 2.5 3 2.5h2s.78-1.992 2.5-3c1 0 1 3 1 3"/><circle cx="15" cy="15.5" r="1" fill="${bAccent}" stroke="${bAccent}"/><path d="M24.55 10.4l-.45 1.45.5.15c3.15 1 5.65 2.49 7.9 6.75S35.75 29.06 35.25 39l-.05.5h2.25l.05-.5c.5-10.06-.88-16.85-3.25-21.34-2.37-4.49-5.79-6.64-9.19-7.16l-.51-.1z" fill="${bAccent}" stroke="none" opacity="0.45"/></g>`),

    B: wrap(`<g fill="${wFill}" stroke="${wStroke}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M9 36c3.39-.97 10.11.43 13.5-2 3.39 2.43 10.11 1.03 13.5 2 0 0 1.65.54 3 2-.68.97-1.65.99-3 .5-3.39-.97-10.11.46-13.5-1-3.39 1.46-10.11.03-13.5 1-1.354.49-2.323.47-3-.5 1.354-1.94 3-2 3-2z"/><path d="M15 32c2.5 2.5 12.5 2.5 15 0 .5-1.5 0-2 0-2 0-2.5-2.5-4-2.5-4 5.5-1.5 6-11.5-5-15.5-11 4-10.5 14-5 15.5 0 0-2.5 1.5-2.5 4 0 0-.5.5 0 2z"/><circle cx="22.5" cy="8" r="2.5"/><path d="M17.5 26h10M15 30h15M22.5 15.5v5M20 18h5" fill="none"/></g>`),
    b: wrap(`<g fill="${bFill}" stroke="${bStroke}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M9 36c3.39-.97 10.11.43 13.5-2 3.39 2.43 10.11 1.03 13.5 2 0 0 1.65.54 3 2-.68.97-1.65.99-3 .5-3.39-.97-10.11.46-13.5-1-3.39 1.46-10.11.03-13.5 1-1.354.49-2.323.47-3-.5 1.354-1.94 3-2 3-2z"/><path d="M15 32c2.5 2.5 12.5 2.5 15 0 .5-1.5 0-2 0-2 0-2.5-2.5-4-2.5-4 5.5-1.5 6-11.5-5-15.5-11 4-10.5 14-5 15.5 0 0-2.5 1.5-2.5 4 0 0-.5.5 0 2z"/><circle cx="22.5" cy="8" r="2.5"/><path d="M17.5 26h10M15 30h15M22.5 15.5v5M20 18h5" fill="none" stroke="${bAccent}" stroke-width="1.2"/></g>`),

    Q: wrap(`<g fill="${wFill}" stroke="${wStroke}" stroke-width="1.5" stroke-linejoin="round"><circle cx="6" cy="12" r="2.5"/><circle cx="14" cy="9" r="2.5"/><circle cx="22.5" cy="8" r="2.5"/><circle cx="31" cy="9" r="2.5"/><circle cx="39" cy="12" r="2.5"/><path d="M9 26c8.5-1.5 21-1.5 27 0l2.5-12.5L31 25l-.3-14.1-5.2 13.6-3-14.5-3 14.5-5.2-13.6L14 25 6.5 13.5 9 26z"/><path d="M9 26c0 2 1.5 2 2.5 4 1 1.5 1 1 .5 3.5-1.5 1-1.5 2.5-1.5 2.5-1.5 1.5.5 2.5.5 2.5 6.5 1 16.5 1 23 0 0 0 1.5-1 0-2.5 0 0 .5-1.5-1-2.5-.5-2.5-.5-2 .5-3.5 1-2 2.5-2 2.5-4-8.5-1.5-18.5-1.5-27 0z"/></g>`),
    q: wrap(`<g fill="${bFill}" stroke="${bStroke}" stroke-width="1.5" stroke-linejoin="round"><circle cx="6" cy="12" r="2.5"/><circle cx="14" cy="9" r="2.5"/><circle cx="22.5" cy="8" r="2.5"/><circle cx="31" cy="9" r="2.5"/><circle cx="39" cy="12" r="2.5"/><path d="M9 26c8.5-1.5 21-1.5 27 0l2.5-12.5L31 25l-.3-14.1-5.2 13.6-3-14.5-3 14.5-5.2-13.6L14 25 6.5 13.5 9 26z"/><path d="M9 26c0 2 1.5 2 2.5 4 1 1.5 1 1 .5 3.5-1.5 1-1.5 2.5-1.5 2.5-1.5 1.5.5 2.5.5 2.5 6.5 1 16.5 1 23 0 0 0 1.5-1 0-2.5 0 0 .5-1.5-1-2.5-.5-2.5-.5-2 .5-3.5 1-2 2.5-2 2.5-4-8.5-1.5-18.5-1.5-27 0z"/><path d="M11 38.5a35 35 1 0 0 23 0M11 29a35 35 1 0 1 23 0M12.5 31.5h20" fill="none" stroke="${bAccent}" stroke-width="1.1"/></g>`),

    K: wrap(`<g fill="${wFill}" stroke="${wStroke}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M22.5 11.63V6M20 8h5" fill="none"/><path d="M22.5 25s4.5-7.5 3-10.5c0 0-1-2.5-3-2.5s-3 2.5-3 2.5c-1.5 3 3 10.5 3 10.5"/><path d="M11.5 37c5.5 3.5 15.5 3.5 21 0v-7s9-4.5 6-10.5c-4-6.5-13.5-3.5-16 4V27v-3.5c-3.5-7.5-13-10.5-16-4-3 6 5 10 5 10V37z"/><path d="M11.5 30c5.5-3 15.5-3 21 0M11.5 33.5c5.5-3 15.5-3 21 0" fill="none"/></g>`),
    k: wrap(`<g fill="${bFill}" stroke="${bStroke}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M22.5 11.63V6M20 8h5" fill="none" stroke="${bFill}" stroke-width="2"/><path d="M22.5 25s4.5-7.5 3-10.5c0 0-1-2.5-3-2.5s-3 2.5-3 2.5c-1.5 3 3 10.5 3 10.5"/><path d="M11.5 37c5.5 3.5 15.5 3.5 21 0v-7s9-4.5 6-10.5c-4-6.5-13.5-3.5-16 4V27v-3.5c-3.5-7.5-13-10.5-16-4-3 6 5 10 5 10V37z"/><path d="M11.5 30c5.5-3 15.5-3 21 0M11.5 33.5c5.5-3 15.5-3 21 0M11.5 37c5.5-3 15.5-3 21 0" fill="none" stroke="${bAccent}" stroke-width="1.1"/></g>`),
  };
})();

const CTRL_ICONS = {
  first: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 6v12"/><path d="M17 6l-6 6l6 6"/></svg>`,
  prev: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 6l-6 6l6 6"/></svg>`,
  play: `<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M7 5v14l12-7z"/></svg>`,
  pause: `<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4" height="14"/><rect x="14" y="5" width="4" height="14"/></svg>`,
  next: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6l-6 6"/></svg>`,
  last: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 6v12"/><path d="M7 6l6 6l-6 6"/></svg>`,
  flip: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 3l4 4l-4 4"/><path d="M21 7h-11a4 4 0 0 0 -4 4"/><path d="M7 21l-4 -4l4 -4"/><path d="M3 17h11a4 4 0 0 0 4 -4"/></svg>`,
  expand: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 3h6v6"/><path d="M9 21h-6v-6"/><path d="M21 3l-7 7"/><path d="M3 21l7 -7"/></svg>`,
  soundOn: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 8a5 5 0 0 1 0 8"/><path d="M17.7 5a9 9 0 0 1 0 14"/><path d="M6 15h-2a1 1 0 0 1 -1 -1v-4a1 1 0 0 1 1 -1h2l3.5 -4.5a.8 .8 0 0 1 1.5 .5v14a.8 .8 0 0 1 -1.5 .5l-3.5 -4.5"/></svg>`,
  soundOff: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 15h-2a1 1 0 0 1 -1 -1v-4a1 1 0 0 1 1 -1h2l3.5 -4.5a.8 .8 0 0 1 1.5 .5v14a.8 .8 0 0 1 -1.5 .5l-3.5 -4.5"/><path d="M16 10l4 4m0 -4l-4 4"/></svg>`,
  reset: `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 14l-4 -4l4 -4"/><path d="M5 10h11a4 4 0 1 1 0 8h-1"/></svg>`,
};

/* Tactile Web Audio API Chess Sound Synthesizer (zero external audio files) */
const ChessSounds = (() => {
  let ctx = null;
  let muted = localStorage.getItem("gambit_muted") === "1";

  function getCtx() {
    if (muted) return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!ctx) ctx = new AudioCtx();
    if (ctx.state === "suspended") ctx.resume().catch(() => {});
    return ctx;
  }

  function woodTap(audioCtx, startTime, freq = 195, gainVal = 0.28, decay = 0.065) {
    const osc = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq, startTime);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.42, startTime + decay);
    g.gain.setValueAtTime(gainVal, startTime);
    g.gain.exponentialRampToValueAtTime(0.001, startTime + decay);
    osc.connect(g).connect(audioCtx.destination);
    osc.start(startTime);
    osc.stop(startTime + decay + 0.01);

    const bufSize = Math.floor(audioCtx.sampleRate * 0.018);
    const buf = audioCtx.createBuffer(1, bufSize, audioCtx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufSize * 0.28));
    }
    const noise = audioCtx.createBufferSource();
    noise.buffer = buf;
    const filter = audioCtx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = freq * 4.5;
    filter.Q.value = 1.2;
    const ng = audioCtx.createGain();
    ng.gain.setValueAtTime(gainVal * 0.65, startTime);
    ng.gain.exponentialRampToValueAtTime(0.001, startTime + 0.02);
    noise.connect(filter).connect(ng).connect(audioCtx.destination);
    noise.start(startTime);
  }

  function play(type) {
    const audioCtx = getCtx();
    if (!audioCtx) return;
    const now = audioCtx.currentTime;

    if (type === "castle") {
      woodTap(audioCtx, now, 185, 0.28, 0.065);
      woodTap(audioCtx, now + 0.085, 225, 0.24, 0.06);
    } else if (type === "capture") {
      woodTap(audioCtx, now, 280, 0.36, 0.08);
      woodTap(audioCtx, now + 0.015, 130, 0.24, 0.075);
    } else if (type === "check" || type === "checkmate") {
      woodTap(audioCtx, now, 220, 0.28, 0.065);
      const osc = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(type === "checkmate" ? 660 : 520, now + 0.02);
      if (type === "checkmate") {
        osc.frequency.setValueAtTime(880, now + 0.11);
      }
      g.gain.setValueAtTime(0.14, now + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, now + (type === "checkmate" ? 0.32 : 0.18));
      osc.connect(g).connect(audioCtx.destination);
      osc.start(now + 0.02);
      osc.stop(now + 0.35);
    } else {
      woodTap(audioCtx, now, 195, 0.26, 0.06);
    }
  }

  function classifySan(san) {
    if (!san) return "move";
    if (san.includes("#")) return "checkmate";
    if (san.includes("+")) return "check";
    if (san.startsWith("O-O")) return "castle";
    if (san.includes("x")) return "capture";
    return "move";
  }

  return {
    play,
    playForSan: (san) => play(classifySan(san)),
    isMuted: () => muted,
    toggleMute: () => {
      muted = !muted;
      localStorage.setItem("gambit_muted", muted ? "1" : "0");
      return muted;
    },
  };
})();

const CASTLE_ROOK_MOVES = {
  e1g1: ["h1", "f1"],
  e1c1: ["a1", "d1"],
  e8g8: ["h8", "f8"],
  e8c8: ["a8", "d8"],
};

let arrowIdSeq = 0;

function parseFenBoard(fen) {
  const boardPart = (fen || "").split(" ")[0];
  const rows = boardPart.split("/");
  const grid = [];
  for (let r = 0; r < 8; r++) {
    const rowArr = [];
    for (const ch of rows[r] || "") {
      if (ch >= "1" && ch <= "8") {
        for (let k = 0; k < Number(ch); k++) rowArr.push(null);
      } else {
        rowArr.push(ch);
      }
    }
    grid.push(rowArr);
  }
  return grid;
}

function squareToGrid(sq, flipped) {
  const file = sq.charCodeAt(0) - 97;
  const rank = 8 - Number(sq[1]);
  const col = flipped ? 7 - file : file;
  const row = flipped ? 7 - rank : rank;
  return { col, row, x: col * 12.5 + 6.25, y: row * 12.5 + 6.25 };
}

/**
 * Draw Chess.com-style arrows:
 * - Knight moves (2x1 or 1x2) render as crisp L-shaped orthogonal paths!
 * - Straight/diagonal moves render as clean slightly-inset arrows.
 */
function buildArrowSvg(fromSq, toSq, flipped, color = "rgba(129, 182, 76, 0.88)") {
  if (!fromSq || !toSq || fromSq === toSq) return "";
  const a = squareToGrid(fromSq, flipped);
  const b = squareToGrid(toSq, flipped);
  const dx = b.col - a.col;
  const dy = b.row - a.row;
  const id = `arr-${++arrowIdSeq}`;

  const marker = `
    <defs>
      <marker id="${id}" markerWidth="3.6" markerHeight="3.6" refX="2.2" refY="1.8" orient="auto">
        <polygon points="0 0, 3.6 1.8, 0 3.6" fill="${color}" />
      </marker>
    </defs>`;

  const isKnight =
    (Math.abs(dx) === 2 && Math.abs(dy) === 1) ||
    (Math.abs(dx) === 1 && Math.abs(dy) === 2);

  if (isKnight) {
    // Move 2 squares along the long axis first, then 1 square perpendicular (classic L-shape)
    const elbowX = Math.abs(dx) === 2 ? b.x : a.x;
    const elbowY = Math.abs(dy) === 2 ? b.y : a.y;
    // Shorten final tip slightly so arrowhead lands cleanly inside target square
    const endX = b.x - Math.sign(b.x - elbowX) * 2.1;
    const endY = b.y - Math.sign(b.y - elbowY) * 2.1;
    const startX = a.x + Math.sign(elbowX - a.x) * 1.4;
    const startY = a.y + Math.sign(elbowY - a.y) * 1.4;

    return `${marker}
      <path d="M ${startX} ${startY} L ${elbowX} ${elbowY} L ${endX} ${endY}"
            fill="none" stroke="${color}" stroke-width="2.5"
            stroke-linecap="round" stroke-linejoin="round"
            marker-end="url(#${id})" />`;
  }

  const vx = b.x - a.x;
  const vy = b.y - a.y;
  const len = Math.hypot(vx, vy) || 1;
  const ux = vx / len;
  const uy = vy / len;
  const x1 = a.x + ux * 1.6;
  const y1 = a.y + uy * 1.6;
  const x2 = b.x - ux * 2.4;
  const y2 = b.y - uy * 2.4;

  return `${marker}
    <line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"
          stroke="${color}" stroke-width="2.6" stroke-linecap="round"
          marker-end="url(#${id})" />`;
}

class ChessReplay {
  constructor(container, data, options = {}) {
    this.container = container;
    this.data = data;
    this.initialFen = data.initial_fen;
    this.moves = data.moves || [];
    this.playerColor = data.player_color || "white";
    this.flipped = options.flipped ?? this.playerColor === "black";
    this.plyIndex = options.startPly ?? 0;
    this.fullPage = Boolean(options.fullPage);
    this.errors = options.errors || data.errors || [];
    this.onExpand = options.onExpand || null;
    this.timer = null;

    // Free-form simulation state (branching off any ply)
    this.simLine = []; // [{ fen, uci, san, eval_white_cp, best_move_uci }]
    this.simCursor = -1; // -1 = on main game line; 0..simLine.length-1 = inside variation
    this.selectedSq = null;
    this.legalTargets = [];
    this.dragState = null;

    this._buildShell();
    this.render();
  }

  _buildShell() {
    const expandBtnHtml = !this.fullPage && this.onExpand
      ? `<button type="button" class="ctrl-btn ctrl-expand" data-act="expand" title="Abrir página de análise em tela cheia">${CTRL_ICONS.expand}</button>`
      : "";

    const errorsPanelHtml = this.fullPage && this.errors.length
      ? `<div class="review-errors-section">
          <div class="review-errors-head">Lances Críticos (Stockfish)</div>
          <div class="review-errors-list">
            ${this.errors.map((e) => {
              const cls = e.error_type === "blunder" ? "tag-danger" : e.error_type === "mistake" ? "tag-warn" : "tag-info";
              const lbl = e.error_type === "blunder" ? "Blunder" : e.error_type === "mistake" ? "Erro" : "Imprecisão";
              return `<button type="button" class="review-err-item" data-jump-ply="${e.ply}">
                <span class="tag ${cls}">${lbl}</span>
                <span class="mono"><strong>L${e.move_number}</strong> ${e.played_move}</span>
                <span class="mono" style="color:#a9de72;">${e.stockfish_best || "--"}</span>
                <span class="mono" style="color:var(--text-muted);">-${(e.cp_loss / 100).toFixed(1)}</span>
              </button>`;
            }).join("")}
          </div>
        </div>`
      : "";

    this.container.innerHTML = `
      <div class="replay-layout ${this.fullPage ? "replay-layout-fullpage" : ""}">
        <div class="replay-board-col">
          <div class="board-with-eval">
            <div class="eval-bar" title="Avaliação Stockfish">
              <div class="eval-bar-fill"></div>
              <div class="eval-bar-label">0.0</div>
            </div>
            <div class="chess-board-wrap">
              <div class="chess-board"></div>
              <svg class="chess-arrow-layer" viewBox="0 0 100 100" preserveAspectRatio="none"></svg>
            </div>
          </div>
          <div class="replay-controls ${expandBtnHtml ? "has-expand" : ""}">
            <button type="button" class="ctrl-btn" data-act="first" title="Início">${CTRL_ICONS.first}</button>
            <button type="button" class="ctrl-btn" data-act="prev" title="Anterior">${CTRL_ICONS.prev}</button>
            <button type="button" class="ctrl-btn ctrl-play" data-act="play" title="Play / Pause">${CTRL_ICONS.play}</button>
            <button type="button" class="ctrl-btn" data-act="next" title="Próximo">${CTRL_ICONS.next}</button>
            <button type="button" class="ctrl-btn" data-act="last" title="Final">${CTRL_ICONS.last}</button>
            <button type="button" class="ctrl-btn" data-act="flip" title="Inverter tabuleiro">${CTRL_ICONS.flip}</button>
            <button type="button" class="ctrl-btn" data-act="sound" title="Ativar/Silenciar sons">${ChessSounds.isMuted() ? CTRL_ICONS.soundOff : CTRL_ICONS.soundOn}</button>
            ${expandBtnHtml}
          </div>
        </div>
        <div class="replay-moves-col">
          <div class="replay-status-bar"></div>
          <div class="sim-banner hidden"></div>
          <div class="replay-move-list"></div>
          ${errorsPanelHtml}
        </div>
      </div>
    `;

    this.boardEl = this.container.querySelector(".chess-board");
    this.arrowEl = this.container.querySelector(".chess-arrow-layer");
    this.evalFillEl = this.container.querySelector(".eval-bar-fill");
    this.evalLabelEl = this.container.querySelector(".eval-bar-label");
    this.statusEl = this.container.querySelector(".replay-status-bar");
    this.simBannerEl = this.container.querySelector(".sim-banner");
    this.moveListEl = this.container.querySelector(".replay-move-list");
    this.playBtn = this.container.querySelector('[data-act="play"]');

    this.container.querySelectorAll(".ctrl-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const act = btn.dataset.act;
        if (act === "first") this.goToPly(0);
        else if (act === "prev") this.stepBack();
        else if (act === "next") this.stepForward();
        else if (act === "last") this.goToPly(this.moves.length);
        else if (act === "play") this.togglePlay();
        else if (act === "flip") {
          this.flipped = !this.flipped;
          this.render();
        } else if (act === "sound") {
          const isMuted = ChessSounds.toggleMute();
          btn.innerHTML = isMuted ? CTRL_ICONS.soundOff : CTRL_ICONS.soundOn;
          if (!isMuted) ChessSounds.play("move");
        } else if (act === "expand" && this.onExpand) {
          this.stopPlay();
          this.onExpand(this);
        }
      });
    });

    this.container.querySelectorAll(".review-err-item").forEach((btn) => {
      btn.addEventListener("click", () => {
        this.stopPlay();
        this.goToPly(Number(btn.dataset.jumpPly));
      });
    });

    this._bindBoardInteractions();
    this._renderMoveList();
  }

  _currentFen() {
    if (this.simCursor >= 0 && this.simLine[this.simCursor]) {
      return this.simLine[this.simCursor].fen;
    }
    const move = this.plyIndex > 0 ? this.moves[this.plyIndex - 1] : null;
    return move ? move.fen_after : this.initialFen;
  }

  _getChessInstance() {
    if (typeof window.Chess !== "function") return null;
    return new window.Chess(this._currentFen());
  }

  _bindBoardInteractions() {
    this.boardEl.addEventListener("dragstart", (e) => e.preventDefault());

    this.boardEl.addEventListener("pointerdown", (e) => {
      if (e.button !== 0) return;
      const sqEl = e.target.closest(".sq");
      if (!sqEl) return;
      const sq = sqEl.dataset.sq;
      if (!sq) return;

      e.preventDefault();
      const chess = this._getChessInstance();
      if (!chess) return;

      // If user clicked a legal destination for an already selected piece -> move it with smooth animation!
      if (this.selectedSq && this.legalTargets.includes(sq)) {
        this._trySimMove(this.selectedSq, sq, true);
        return;
      }

      const piece = chess.get(sq);
      if (!piece || piece.color !== chess.turn()) {
        this.selectedSq = null;
        this.legalTargets = [];
        this.render();
        return;
      }

      this.stopPlay();
      const legal = chess.moves({ square: sq, verbose: true });
      this.selectedSq = sq;
      this.legalTargets = legal.map((m) => m.to);
      this.render();

      // Start drag ghost
      const pieceKey = piece.color === "w" ? piece.type.toUpperCase() : piece.type;
      const ghost = document.createElement("div");
      ghost.className = "drag-piece-ghost";
      ghost.innerHTML = PIECE_SVGS[pieceKey] || "";
      ghost.style.left = `${e.clientX}px`;
      ghost.style.top = `${e.clientY}px`;
      document.body.appendChild(ghost);

      const startX = e.clientX;
      const startY = e.clientY;
      let moved = false;

      const onMove = (ev) => {
        if (Math.hypot(ev.clientX - startX, ev.clientY - startY) > 4) {
          moved = true;
        }
        ghost.style.left = `${ev.clientX}px`;
        ghost.style.top = `${ev.clientY}px`;
      };

      const onUp = (ev) => {
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onUp);
        ghost.remove();

        if (!moved) return; // keep selected for click-to-move
        const elBelow = document.elementFromPoint(ev.clientX, ev.clientY);
        const targetSqEl = elBelow ? elBelow.closest(".sq") : null;
        const targetSq = targetSqEl ? targetSqEl.dataset.sq : null;

        if (targetSq && targetSq !== sq && this.legalTargets.includes(targetSq)) {
          this._trySimMove(sq, targetSq, false);
        }
      };

      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onUp);
    });
  }

  _buildAnimForUci(uci, san, reverse = false) {
    if (!uci || uci.length < 4) return null;
    const fromSq = uci.slice(0, 2);
    const toSq = uci.slice(2, 4);
    const isCastle = typeof san === "string" && san.startsWith("O-O");
    const rookPair = isCastle ? CASTLE_ROOK_MOVES[uci.slice(0, 4)] : null;
    const legs = [];
    if (reverse) {
      legs.push({ fromSq: toSq, toSq: fromSq });
      if (rookPair) legs.push({ fromSq: rookPair[1], toSq: rookPair[0] });
    } else {
      legs.push({ fromSq, toSq });
      if (rookPair) legs.push({ fromSq: rookPair[0], toSq: rookPair[1] });
    }
    return legs;
  }

  _animateLegs(legs) {
    if (!legs || !legs.length) return;
    const boardRect = this.boardEl.getBoundingClientRect();
    const sqSize = boardRect.width / 8;
    if (!sqSize) return;

    legs.forEach(({ fromSq, toSq }) => {
      const targetEl = this.boardEl.querySelector(`.sq[data-sq="${toSq}"]`);
      if (!targetEl) return;
      const svg = targetEl.querySelector(".chess-piece-svg");
      if (!svg) return;

      const a = squareToGrid(fromSq, this.flipped);
      const b = squareToGrid(toSq, this.flipped);
      const dx = (a.col - b.col) * sqSize;
      const dy = (a.row - b.row) * sqSize;

      targetEl.classList.add("sq-animating");
      svg.style.transition = "none";
      svg.style.transform = `translate(${dx}px, ${dy}px)`;
      void svg.getBoundingClientRect();
      svg.style.transition = "transform 190ms cubic-bezier(0.22, 1, 0.36, 1)";
      svg.style.transform = "translate(0px, 0px)";

      setTimeout(() => {
        targetEl.classList.remove("sq-animating");
      }, 210);
    });
  }

  async _trySimMove(fromSq, toSq, animate = true) {
    const chess = this._getChessInstance();
    if (!chess) return;

    const result = chess.move({ from: fromSq, to: toSq, promotion: "q" });
    if (!result) return;

    const newFen = chess.fen();
    const uci = `${fromSq}${toSq}${result.promotion || ""}`;

    // If we branched from mid-simulation, truncate forward simulated moves
    if (this.simCursor < this.simLine.length - 1) {
      this.simLine = this.simLine.slice(0, this.simCursor + 1);
    }

    const entry = {
      fen: newFen,
      uci,
      san: result.san,
      eval_white_cp: null,
      best_move_uci: null,
      evaluating: true,
    };
    this.simLine.push(entry);
    this.simCursor = this.simLine.length - 1;
    this.selectedSq = null;
    this.legalTargets = [];

    ChessSounds.playForSan(result.san);
    this.render(animate ? this._buildAnimForUci(uci, result.san, false) : null);

    // Live Stockfish evaluation of the simulated position
    try {
      const resp = await fetch(`/api/position/evaluate?fen=${encodeURIComponent(newFen)}&depth=10`);
      if (resp.ok) {
        const evalData = await resp.json();
        entry.eval_white_cp = evalData.eval_white_cp;
        entry.best_move_uci = evalData.best_move_uci;
      }
    } finally {
      entry.evaluating = false;
      this.render();
    }
  }

  exitSimulation() {
    this.simLine = [];
    this.simCursor = -1;
    this.selectedSq = null;
    this.legalTargets = [];
    this.render();
  }

  stepBack() {
    this.stopPlay();
    this.selectedSq = null;
    this.legalTargets = [];
    if (this.simCursor > 0) {
      const leaving = this.simLine[this.simCursor];
      this.simCursor -= 1;
      ChessSounds.play("move");
      this.render(this._buildAnimForUci(leaving.uci, leaving.san, true));
      return;
    }
    if (this.simCursor === 0) {
      const leaving = this.simLine[0];
      this.simLine = [];
      this.simCursor = -1;
      ChessSounds.play("move");
      this.render(this._buildAnimForUci(leaving.uci, leaving.san, true));
      return;
    }
    this.goToPly(this.plyIndex - 1);
  }

  stepForward() {
    this.stopPlay();
    this.selectedSq = null;
    this.legalTargets = [];
    if (this.simCursor >= 0 && this.simCursor < this.simLine.length - 1) {
      this.simCursor += 1;
      const entering = this.simLine[this.simCursor];
      ChessSounds.playForSan(entering.san);
      this.render(this._buildAnimForUci(entering.uci, entering.san, false));
      return;
    }
    if (this.simCursor >= 0) return;
    this.goToPly(this.plyIndex + 1);
  }

  _renderMoveList() {
    let html = "";
    for (let i = 0; i < this.moves.length; i += 2) {
      const w = this.moves[i];
      const b = this.moves[i + 1];
      const num = w ? w.move_number : Math.floor(i / 2) + 1;
      html += `<div class="ml-row">
        <span class="ml-num mono">${num}.</span>
        ${this._moveBtnHtml(w, i + 1)}
        ${b ? this._moveBtnHtml(b, i + 2) : `<span></span>`}
      </div>`;
    }
    this.moveListEl.innerHTML = html || `<div style="color:var(--text-muted);padding:8px;">Sem lances registrados.</div>`;

    this.moveListEl.querySelectorAll(".ml-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        this.stopPlay();
        this.goToPly(Number(btn.dataset.ply));
      });
    });
  }

  _moveBtnHtml(m, idx) {
    if (!m) return `<span></span>`;
    let dot = "";
    if (m.error_type === "blunder") dot = `<span class="ml-dot dot-blunder" title="Blunder"></span>`;
    else if (m.error_type === "mistake") dot = `<span class="ml-dot dot-mistake" title="Erro"></span>`;
    else if (m.error_type === "inaccuracy") dot = `<span class="ml-dot dot-inacc" title="Imprecisão"></span>`;
    return `<button type="button" class="ml-btn mono" data-ply="${idx}">${m.san}${dot}</button>`;
  }

  goToPly(target) {
    const prevPly = this.plyIndex;
    const clamped = Math.max(0, Math.min(this.moves.length, target));
    this.simLine = [];
    this.simCursor = -1;
    this.selectedSq = null;
    this.legalTargets = [];
    this.plyIndex = clamped;

    let animLegs = null;
    if (clamped === prevPly + 1 && this.moves[clamped - 1]) {
      const m = this.moves[clamped - 1];
      animLegs = this._buildAnimForUci(m.uci, m.san, false);
      ChessSounds.playForSan(m.san);
    } else if (clamped === prevPly - 1 && this.moves[prevPly - 1]) {
      const m = this.moves[prevPly - 1];
      animLegs = this._buildAnimForUci(m.uci, m.san, true);
      ChessSounds.play("move");
    } else if (clamped !== prevPly && clamped > 0 && this.moves[clamped - 1]) {
      ChessSounds.playForSan(this.moves[clamped - 1].san);
    }

    this.render(animLegs);
  }

  togglePlay() {
    if (this.timer) {
      this.stopPlay();
      return;
    }
    if (this.simCursor >= 0) this.exitSimulation();
    if (this.plyIndex >= this.moves.length) {
      this.plyIndex = 0;
    }
    this.playBtn.innerHTML = CTRL_ICONS.pause;
    this.timer = setInterval(() => {
      if (this.plyIndex >= this.moves.length) {
        this.stopPlay();
        return;
      }
      this.goToPly(this.plyIndex + 1);
    }, 850);
  }

  stopPlay() {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
    if (this.playBtn) {
      this.playBtn.innerHTML = CTRL_ICONS.play;
    }
  }

  render(animLegs = null) {
    const inSim = this.simCursor >= 0 && Boolean(this.simLine[this.simCursor]);
    const simMove = inSim ? this.simLine[this.simCursor] : null;
    const gameMove = this.plyIndex > 0 ? this.moves[this.plyIndex - 1] : null;

    const fen = this._currentFen();
    const grid = parseFenBoard(fen);

    const activeUci = inSim ? simMove.uci : gameMove?.uci;
    const fromSq = activeUci ? activeUci.slice(0, 2) : null;
    const toSq = activeUci ? activeUci.slice(2, 4) : null;
    const files = "abcdefgh";

    let squaresHtml = "";
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const boardRow = this.flipped ? 7 - r : r;
        const boardCol = this.flipped ? 7 - c : c;
        const sqName = `${files[boardCol]}${8 - boardRow}`;
        const isLight = (boardRow + boardCol) % 2 === 0;
        const piece = grid[boardRow][boardCol];
        const isHl = sqName === fromSq || sqName === toSq;
        const isSel = sqName === this.selectedSq;
        const isLegal = this.legalTargets.includes(sqName);
        const errCls =
          !inSim && sqName === toSq && gameMove?.error_type === "blunder"
            ? " sq-blunder"
            : !inSim && sqName === toSq && gameMove?.error_type === "mistake"
              ? " sq-mistake"
              : "";

        const rankLabel = c === 0 ? `<span class="coord-rank">${8 - boardRow}</span>` : "";
        const fileLabel = r === 7 ? `<span class="coord-file">${files[boardCol]}</span>` : "";
        const legalMarker = isLegal
          ? `<span class="${piece ? "legal-ring" : "legal-dot"}"></span>`
          : "";

        squaresHtml += `<div class="sq ${isLight ? "sq-light" : "sq-dark"}${isHl ? " sq-hl" : ""}${isSel ? " sq-selected" : ""}${errCls}" data-sq="${sqName}">
          ${rankLabel}${fileLabel}${legalMarker}${piece ? PIECE_SVGS[piece] || "" : ""}
        </div>`;
      }
    }
    this.boardEl.innerHTML = squaresHtml;
    if (animLegs) {
      this._animateLegs(animLegs);
    }

    // Arrows:
    // - In simulation: show Stockfish's recommended reply for the simulated position (teal-green arrow)
    // - In real game: show Stockfish's best move arrow (L-shaped for knights!) when blunder/mistake
    if (inSim && simMove.best_move_uci && simMove.best_move_uci.length >= 4) {
      this.arrowEl.innerHTML = buildArrowSvg(
        simMove.best_move_uci.slice(0, 2),
        simMove.best_move_uci.slice(2, 4),
        this.flipped,
        "rgba(38, 194, 163, 0.88)"
      );
    } else if (
      !inSim &&
      gameMove &&
      gameMove.best_move_uci &&
      gameMove.best_move_uci.length >= 4 &&
      ["blunder", "mistake"].includes(gameMove.error_type)
    ) {
      this.arrowEl.innerHTML = buildArrowSvg(
        gameMove.best_move_uci.slice(0, 2),
        gameMove.best_move_uci.slice(2, 4),
        this.flipped,
        "rgba(129, 182, 76, 0.9)"
      );
    } else {
      this.arrowEl.innerHTML = "";
    }

    // Eval bar
    let whiteCp = null;
    if (inSim) {
      whiteCp = simMove.eval_white_cp;
    } else if (gameMove && gameMove.eval_after_cp != null) {
      whiteCp = this.playerColor === "white" ? gameMove.eval_after_cp : -gameMove.eval_after_cp;
    }
    const clamped = whiteCp != null ? Math.max(-600, Math.min(600, whiteCp)) : 0;
    const whitePct = 50 + (clamped / 600) * 45;
    this.evalFillEl.style.height = `${whitePct.toFixed(1)}%`;
    this.evalLabelEl.textContent =
      whiteCp != null ? (whiteCp >= 0 ? "+" : "") + (whiteCp / 100).toFixed(1) : "0.0";

    // Simulation banner
    if (inSim) {
      const lineStr = this.simLine.slice(0, this.simCursor + 1).map((m) => m.san).join(" ");
      this.simBannerEl.classList.remove("hidden");
      this.simBannerEl.innerHTML = `
        <div style="display:flex;align-items:center;gap:6px;min-width:0;overflow:hidden;">
          <span class="tag tag-warn">Simulação</span>
          <span class="mono" style="font-size:11px;color:var(--text-cream);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${lineStr}</span>
        </div>
        <button type="button" class="sim-reset-btn">${CTRL_ICONS.reset} Voltar</button>`;
      this.simBannerEl.querySelector(".sim-reset-btn").addEventListener("click", () => this.exitSimulation());
    } else {
      this.simBannerEl.classList.add("hidden");
    }

    // Status bar
    if (inSim) {
      const bestText = simMove.evaluating
        ? `<span style="color:var(--text-muted);">Stockfish calculando...</span>`
        : simMove.best_move_uci
          ? `<span style="color:#6ee7d0;">Resposta SF: <code>${simMove.best_move_uci}</code></span>`
          : "";
      this.statusEl.innerHTML = `
        <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
          <strong class="mono">${simMove.san}</strong>
          ${bestText}
        </div>
        <span class="mono" style="color:var(--text-muted);font-size:11px;">Livre</span>`;
    } else if (!gameMove) {
      this.statusEl.innerHTML = `<span>Posição inicial</span><span class="mono" style="color:var(--text-muted)">0 / ${this.moves.length}</span>`;
    } else {
      let badge = "";
      if (gameMove.error_type === "blunder") {
        badge = `<span class="tag tag-danger">Blunder -${(gameMove.cp_loss / 100).toFixed(1)}</span>`;
      } else if (gameMove.error_type === "mistake") {
        badge = `<span class="tag tag-warn">Erro -${(gameMove.cp_loss / 100).toFixed(1)}</span>`;
      } else if (gameMove.error_type === "inaccuracy") {
        badge = `<span class="tag tag-info">Imprecisão</span>`;
      }
      const bestHint =
        gameMove.best_move_uci && ["blunder", "mistake"].includes(gameMove.error_type)
          ? ` <span style="color:#a9de72;">Melhor: <code>${gameMove.best_move_uci}</code></span>`
          : "";
      const clk = gameMove.clock_sec != null ? `<span class="mono" style="color:var(--text-muted);">${gameMove.clock_sec}s</span>` : "";
      this.statusEl.innerHTML = `
        <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
          <strong class="mono">${gameMove.move_number}.${gameMove.side === "black" ? ".." : ""} ${gameMove.san}</strong>
          ${badge}${bestHint}
        </div>
        ${clk}`;
    }

    // Active move highlight in move list
    this.moveListEl.querySelectorAll(".ml-btn").forEach((b) => {
      const isActive = !inSim && Number(b.dataset.ply) === this.plyIndex;
      b.classList.toggle("active", isActive);
      if (isActive) {
        b.scrollIntoView({ block: "nearest", behavior: "smooth" });
      }
    });
  }
}

window.ChessReplay = ChessReplay;
