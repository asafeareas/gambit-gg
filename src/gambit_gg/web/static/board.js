/* Interactive Chessboard Replay Component for gambit.gg */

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
};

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

function squareToCoords(sq, flipped) {
  const file = sq.charCodeAt(0) - 97; // 0..7 (a..h)
  const rank = 8 - Number(sq[1]); // 0..7 (8..1)
  const col = flipped ? 7 - file : file;
  const row = flipped ? 7 - rank : rank;
  return { x: col * 12.5 + 6.25, y: row * 12.5 + 6.25 };
}

class ChessReplay {
  constructor(container, data) {
    this.container = container;
    this.initialFen = data.initial_fen;
    this.moves = data.moves || [];
    this.playerColor = data.player_color || "white";
    this.flipped = this.playerColor === "black";
    this.plyIndex = this.moves.length > 0 ? 0 : 0; // 0 = starting position, 1..N = after ply k
    this.timer = null;

    this._buildShell();
    this.render();
  }

  _buildShell() {
    this.container.innerHTML = `
      <div class="replay-layout">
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
          <div class="replay-controls">
            <button type="button" class="ctrl-btn" data-act="first" title="Início">${CTRL_ICONS.first}</button>
            <button type="button" class="ctrl-btn" data-act="prev" title="Anterior">${CTRL_ICONS.prev}</button>
            <button type="button" class="ctrl-btn ctrl-play" data-act="play" title="Play / Pause">${CTRL_ICONS.play}</button>
            <button type="button" class="ctrl-btn" data-act="next" title="Próximo">${CTRL_ICONS.next}</button>
            <button type="button" class="ctrl-btn" data-act="last" title="Final">${CTRL_ICONS.last}</button>
            <button type="button" class="ctrl-btn" data-act="flip" title="Inverter tabuleiro">${CTRL_ICONS.flip}</button>
          </div>
        </div>
        <div class="replay-moves-col">
          <div class="replay-status-bar"></div>
          <div class="replay-move-list"></div>
        </div>
      </div>
    `;

    this.boardEl = this.container.querySelector(".chess-board");
    this.arrowEl = this.container.querySelector(".chess-arrow-layer");
    this.evalFillEl = this.container.querySelector(".eval-bar-fill");
    this.evalLabelEl = this.container.querySelector(".eval-bar-label");
    this.statusEl = this.container.querySelector(".replay-status-bar");
    this.moveListEl = this.container.querySelector(".replay-move-list");
    this.playBtn = this.container.querySelector('[data-act="play"]');

    this.container.querySelectorAll(".ctrl-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const act = btn.dataset.act;
        if (act === "first") this.goToPly(0);
        else if (act === "prev") this.goToPly(this.plyIndex - 1);
        else if (act === "next") this.goToPly(this.plyIndex + 1);
        else if (act === "last") this.goToPly(this.moves.length);
        else if (act === "play") this.togglePlay();
        else if (act === "flip") {
          this.flipped = !this.flipped;
          this.render();
        }
      });
    });

    this._renderMoveList();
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
    const clamped = Math.max(0, Math.min(this.moves.length, target));
    this.plyIndex = clamped;
    this.render();
  }

  togglePlay() {
    if (this.timer) {
      this.stopPlay();
      return;
    }
    if (this.plyIndex >= this.moves.length) {
      this.plyIndex = 0;
    }
    this.playBtn.innerHTML = CTRL_ICONS.pause;
    this.timer = setInterval(() => {
      if (this.plyIndex >= this.moves.length) {
        this.stopPlay();
        return;
      }
      this.plyIndex += 1;
      this.render();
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

  render() {
    const move = this.plyIndex > 0 ? this.moves[this.plyIndex - 1] : null;
    const fen = move ? move.fen_after : this.initialFen;
    const grid = parseFenBoard(fen);

    const fromSq = move && move.uci ? move.uci.slice(0, 2) : null;
    const toSq = move && move.uci ? move.uci.slice(2, 4) : null;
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
        const errCls =
          sqName === toSq && move?.error_type === "blunder"
            ? " sq-blunder"
            : sqName === toSq && move?.error_type === "mistake"
              ? " sq-mistake"
              : "";

        const rankLabel = c === 0 ? `<span class="coord-rank">${8 - boardRow}</span>` : "";
        const fileLabel = r === 7 ? `<span class="coord-file">${files[boardCol]}</span>` : "";

        squaresHtml += `<div class="sq ${isLight ? "sq-light" : "sq-dark"}${isHl ? " sq-hl" : ""}${errCls}">
          ${rankLabel}${fileLabel}${piece ? PIECE_SVGS[piece] || "" : ""}
        </div>`;
      }
    }
    this.boardEl.innerHTML = squaresHtml;

    // Best-move arrow for blunders/mistakes
    if (move && move.best_move_uci && move.best_move_uci.length >= 4 && ["blunder", "mistake"].includes(move.error_type)) {
      const aFrom = squareToCoords(move.best_move_uci.slice(0, 2), this.flipped);
      const aTo = squareToCoords(move.best_move_uci.slice(2, 4), this.flipped);
      this.arrowEl.innerHTML = `
        <defs>
          <marker id="sf-head-${this.plyIndex}" markerWidth="4" markerHeight="4" refX="2.5" refY="2" orient="auto">
            <polygon points="0 0, 4 2, 0 4" fill="rgba(129, 182, 76, 0.9)" />
          </marker>
        </defs>
        <line x1="${aFrom.x}" y1="${aFrom.y}" x2="${aTo.x}" y2="${aTo.y}"
              stroke="rgba(129, 182, 76, 0.85)" stroke-width="2.4" stroke-linecap="round"
              marker-end="url(#sf-head-${this.plyIndex})" />`;
    } else {
      this.arrowEl.innerHTML = "";
    }

    // Eval bar (convert player perspective eval_after_cp to White % for standard eval bar)
    let whiteCp = 0;
    if (move && move.eval_after_cp != null) {
      whiteCp = this.playerColor === "white" ? move.eval_after_cp : -move.eval_after_cp;
    }
    const clamped = Math.max(-600, Math.min(600, whiteCp));
    const whitePct = 50 + (clamped / 600) * 45;
    this.evalFillEl.style.height = `${whitePct.toFixed(1)}%`;
    this.evalLabelEl.textContent = move && move.eval_after_cp != null ? (whiteCp >= 0 ? "+" : "") + (whiteCp / 100).toFixed(1) : "0.0";

    // Status bar
    if (!move) {
      this.statusEl.innerHTML = `<span>Posição inicial</span><span class="mono" style="color:var(--text-muted)">0 / ${this.moves.length}</span>`;
    } else {
      let badge = "";
      if (move.error_type === "blunder") {
        badge = `<span class="tag tag-danger">Blunder -${(move.cp_loss / 100).toFixed(1)}</span>`;
      } else if (move.error_type === "mistake") {
        badge = `<span class="tag tag-warn">Erro -${(move.cp_loss / 100).toFixed(1)}</span>`;
      } else if (move.error_type === "inaccuracy") {
        badge = `<span class="tag tag-info">Imprecisão</span>`;
      }
      const bestHint =
        move.best_move_uci && ["blunder", "mistake"].includes(move.error_type)
          ? ` <span style="color:#a9de72;">Melhor: <code>${move.best_move_uci}</code></span>`
          : "";
      const clk = move.clock_sec != null ? `<span class="mono" style="color:var(--text-muted);">${move.clock_sec}s</span>` : "";
      this.statusEl.innerHTML = `
        <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
          <strong class="mono">${move.move_number}.${move.side === "black" ? ".." : ""} ${move.san}</strong>
          ${badge}${bestHint}
        </div>
        ${clk}`;
    }

    // Active move highlight in move list
    this.moveListEl.querySelectorAll(".ml-btn").forEach((b) => {
      const isActive = Number(b.dataset.ply) === this.plyIndex;
      b.classList.toggle("active", isActive);
      if (isActive) {
        b.scrollIntoView({ block: "nearest", behavior: "smooth" });
      }
    });
  }
}

window.ChessReplay = ChessReplay;
