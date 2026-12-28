let currentData = null;
let currentUsername = "asafeareas";
let activeFilter = "all";
const charts = {};

const PHASE_PT = {
  opening: "Abertura",
  middlegame: "Meio-jogo",
  endgame: "Final",
};

const TERM_PT = {
  checkmated: "Xeque-mate",
  resigned: "Desistência",
  timeout: "Tempo esgotado",
  agreed: "Empate acordado",
  stalemate: "Afogamento",
  repetition: "Repetição",
  insufficient: "Material insuficiente",
  abandoned: "Abandono",
};

function modeIcon(timeClass) {
  if (timeClass === "rapid") return ICONS.rapid(18);
  if (timeClass === "blitz") return ICONS.blitz(18);
  if (timeClass === "bullet") return ICONS.bullet(18);
  if (timeClass === "daily") return ICONS.daily(18);
  return ICONS.knight(18);
}

function pieceBadgeHtml(color, small = false) {
  const isWhite = color === "white";
  const cls = `piece-badge ${small ? "piece-badge-sm" : ""} ${isWhite ? "piece-white" : "piece-black"}`;
  return `<span class="${cls}" title="${isWhite ? "Brancas" : "Pretas"}">${ICONS.king(small ? 14 : 18, !isWhite)}</span>`;
}

function showToast(msg, duration = 3500) {
  const el = document.getElementById("toast");
  el.textContent = msg;
  el.classList.remove("hidden");
  clearTimeout(el._timer);
  el._timer = setTimeout(() => el.classList.add("hidden"), duration);
}

function relativeTime(isoStr) {
  if (!isoStr) return "";
  const diffSec = Math.max(0, (Date.now() - new Date(isoStr + "Z").getTime()) / 1000);
  if (diffSec < 3600) return `há ${Math.max(1, Math.round(diffSec / 60))} min`;
  if (diffSec < 86400) return `há ${Math.round(diffSec / 3600)} h`;
  const days = Math.round(diffSec / 86400);
  return days === 1 ? "há 1 dia" : `há ${days} dias`;
}

function destroyChart(id) {
  if (charts[id]) {
    charts[id].destroy();
    delete charts[id];
  }
}

function wrClass(wr) {
  if (wr >= 60) return "wr-high";
  if (wr >= 50) return "wr-good";
  return "wr-low";
}

function formatMarkdownBold(text) {
  return text.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
}

function setActiveTab(tabName) {
  document.querySelectorAll(".profile-tab, .subnav-item").forEach((el) => {
    el.classList.toggle("active", el.dataset.tab === tabName);
  });
  document.querySelectorAll(".tab-panel").forEach((panel) => {
    panel.classList.toggle("hidden", panel.id !== `tab-${tabName}`);
  });
}

function renderHeroProfile(data) {
  const profile = data.profile || {};
  const crestEl = document.getElementById("heroCrest");
  if (profile.avatar_url) {
    crestEl.innerHTML = `<img src="${profile.avatar_url}" alt="${data.username}" class="avatar-img" onerror="this.parentElement.innerHTML = ICONS.knight(36)" />`;
  } else {
    crestEl.innerHTML = ICONS.knight(36);
  }

  const titleHtml = profile.title ? `<span class="title-badge">${profile.title}</span> ` : "";
  document.getElementById("heroUsername").innerHTML = `${titleHtml}${data.username}`;
}

async function loadPlayer(username) {
  currentUsername = username.trim().toLowerCase();
  document.getElementById("searchInput").value = currentUsername;
  document.getElementById("heroUsername").textContent = currentUsername;
  document.getElementById("heroMeta").textContent = "Carregando estatísticas...";

  const resp = await fetch(`/api/player/${encodeURIComponent(currentUsername)}`);
  if (!resp.ok) {
    showToast("Erro ao carregar perfil.");
    return;
  }
  const data = await resp.json();
  currentData = data;
  renderHeroProfile(data);

  if (!data.has_data) {
    document.getElementById("emptyState").classList.remove("hidden");
    document.querySelectorAll(".tab-panel").forEach((p) => p.classList.add("hidden"));
    document.getElementById("heroRating").textContent = "--";
    document.getElementById("heroMeta").textContent = "Sem partidas em cache";
    document.getElementById("heroTags").innerHTML = "";
    return;
  }

  document.getElementById("emptyState").classList.add("hidden");
  setActiveTab("summary");
  renderAll(data);
}

function renderAll(data) {
  const s = data.summary;
  const wr = s.total_games ? ((100 * s.wins) / s.total_games).toFixed(1) : "0.0";

  renderHeroProfile(data);
  document.getElementById("heroRating").textContent = Math.round(s.avg_rating || 0);
  document.getElementById("heroMeta").innerHTML =
    `<span class="mono">${s.total_games}</span> partidas em cache &middot; ` +
    `<span class="mono">${s.wins}V ${s.draws}E ${s.losses}D (${wr}%)</span> &middot; ` +
    `<span class="mono">${data.evaluated_moves_count}</span> lances analisados`;

  document.getElementById("heroTags").innerHTML = (data.tags || [])
    .map((t) => `<span class="tag ${t.tone === "good" ? "tag-good" : "tag-warn"}">${t.label}</span>`)
    .join("");

  renderRatingsSidebar(data.ratings_by_time_class || []);
  renderPhaseSidebar(data.phase_summary || []);
  renderHeatmap(data.activity_heatmap || []);
  renderOpeningsSidebar(data.openings || []);
  renderRecentSummary(data);
  renderAdvice(data.advice || []);
  renderMatchList();
  renderXrayTab(data);
  renderOpeningsTab(data);
}

function renderRatingsSidebar(rows) {
  const container = document.getElementById("ratingsSidebar");
  if (!rows.length) {
    container.innerHTML = `<div style="color:var(--text-muted)">Sem dados</div>`;
    return;
  }
  container.innerHTML = rows
    .map(
      (r) => `
      <div class="rank-row">
        <div class="rank-left">
          <div class="rank-icon ${r.time_class}">${modeIcon(r.time_class)}</div>
          <div>
            <div>
              <span class="rank-title">${r.current_rating}</span>
              <span class="rank-mode">${r.time_class}</span>
            </div>
            <div class="rank-sub">Pico <span class="mono">${r.peak_rating}</span> &middot; <span class="mono">${r.games}</span> jogos</div>
          </div>
        </div>
        <div class="rank-right">
          <div class="${wrClass(r.winrate_pct)}">${r.winrate_pct}%</div>
          <div class="rank-sub mono">${r.wins}V ${r.losses}D</div>
        </div>
      </div>`
    )
    .join("");
}

function renderPhaseSidebar(phases) {
  const container = document.getElementById("phaseSidebar");
  if (!phases.length) {
    container.innerHTML = `<div style="color:var(--text-muted)">Clique em <strong>Analisar Stockfish</strong> para ver sua solidez por fase.</div>`;
    return;
  }
  container.innerHTML = phases
    .map((p) => {
      const solidity = Math.max(0, Math.min(100, Math.round(100 - p.blunder_rate_pct * 3)));
      const color = p.blunder_rate_pct >= 15 ? "#ca3431" : p.blunder_rate_pct >= 10 ? "#e5a93c" : "#81b64c";
      return `
        <div class="phase-bar-item">
          <div class="phase-bar-head">
            <strong>${PHASE_PT[p.game_phase] || p.game_phase}</strong>
            <span class="mono" style="color:${color};font-weight:700;font-size:11.5px;">${p.blunder_rate_pct}% (${p.blunders})</span>
          </div>
          <div class="progress-track">
            <div class="progress-fill" style="width:${solidity}%; background:${color};"></div>
          </div>
        </div>`;
    })
    .join("");
}

function renderHeatmap(hours) {
  const container = document.getElementById("heatmapSidebar");
  const maxGames = Math.max(1, ...hours.map((h) => h.games));

  const buildRow = (label, slice) => {
    const cells = slice
      .map((h) => {
        const intensity = h.games === 0 ? 0.08 : 0.22 + 0.78 * (h.games / maxGames);
        const bg = h.games === 0 ? "#1d1b19" : `rgba(129, 182, 76, ${intensity.toFixed(2)})`;
        return `<div class="heatmap-cell" style="background:${bg};" title="${h.hour}h: ${h.games} partidas (${h.winrate_pct}% winrate)">${h.hour}</div>`;
      })
      .join("");
    return `<div class="heatmap-row"><div class="heatmap-label">${label}</div>${cells}</div>`;
  };

  container.innerHTML = buildRow("AM", hours.slice(0, 12)) + buildRow("PM", hours.slice(12, 24));
}

function renderOpeningsSidebar(openings) {
  const container = document.getElementById("openingsSidebar");
  const top = openings.slice(0, 7);
  container.innerHTML = top
    .map(
      (o) => `
      <div class="opening-row">
        <div style="display:flex; align-items:center; gap:8px; min-width:0;">
          ${pieceBadgeHtml(o.player_color, true)}
          <div style="min-width:0;">
            <div class="opening-name" title="${o.opening_name}">${o.opening_name}</div>
            <div class="opening-sub"><span class="mono">${o.eco_code || "--"}</span> &middot; ${o.avg_moves} lances</div>
          </div>
        </div>
        <div style="text-align:right; flex-shrink:0;">
          <div class="${wrClass(o.winrate_pct)}">${o.winrate_pct}%</div>
          <div class="opening-sub mono">${o.games}j</div>
        </div>
      </div>`
    )
    .join("");
}

function renderRecentSummary(data) {
  const s = data.summary;
  const wr = s.total_games ? Math.round((100 * s.wins) / s.total_games) : 0;
  document.getElementById("recentCountLabel").textContent = `${s.total_games} PARTIDAS`;
  document.getElementById("donutPct").textContent = `${wr}%`;
  document.getElementById("recentRecord").innerHTML =
    `<span style="color:#a9de72">${s.wins}V</span> &middot; <span style="color:#aba8a1">${s.draws}E</span> &middot; <span style="color:#e86c69">${s.losses}D</span>`;
  document.getElementById("recentAvgRating").innerHTML = `Rating médio <span class="mono" style="color:var(--text-cream)">${s.avg_rating}</span>`;
  document.getElementById("recentEvaluated").textContent =
    data.evaluated_moves_count > 0
      ? `${data.evaluated_moves_count} lances avaliados (SF)`
      : "Sem avaliação Stockfish";

  destroyChart("winrateDonut");
  charts.winrateDonut = new Chart(document.getElementById("winrateDonut"), {
    type: "doughnut",
    data: {
      datasets: [
        {
          data: [s.wins, s.losses, s.draws],
          backgroundColor: ["#81b64c", "#ca3431", "#5c5954"],
          borderWidth: 0,
        },
      ],
    },
    options: {
      cutout: "74%",
      plugins: { legend: { display: false }, tooltip: { enabled: false } },
    },
  });

  const top3 = (data.openings || []).slice(0, 3);
  document.getElementById("recentTopOpenings").innerHTML =
    `<div style="font-size:10.5px;color:var(--text-muted);font-weight:700;letter-spacing:0.04em;text-transform:uppercase;margin-bottom:6px;">Principais Aberturas</div>` +
    top3
      .map(
        (o) => `
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:5px;gap:6px;">
          <span style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:155px;" title="${o.opening_name}">${o.opening_name}</span>
          <span class="${wrClass(o.winrate_pct)}" style="font-size:11px;flex-shrink:0;">${o.winrate_pct}% (${o.games})</span>
        </div>`
      )
      .join("");

  const tt = data.time_stats || {};
  const ml = data.ml || {};
  document.getElementById("recentQuickStats").innerHTML = `
    <div style="font-size:10.5px;color:var(--text-muted);font-weight:700;letter-spacing:0.04em;text-transform:uppercase;margin-bottom:6px;">Indicadores</div>
    <div style="margin-bottom:4px;display:flex;justify-content:space-between;"><span>Tempo/lance</span><strong class="mono">${tt.avg_seconds_per_move || 0}s</strong></div>
    <div style="margin-bottom:4px;display:flex;justify-content:space-between;"><span>Apuro (&lt;30s)</span><strong class="mono">${tt.time_trouble_games || 0}j</strong></div>
    <div style="display:flex;justify-content:space-between;"><span>Taxa Blunder</span><strong class="mono" style="color:#f4a9a7;">${ml.status === "ok" ? ml.blunder_rate_pct + "%" : "--"}</strong></div>
  `;
}

function renderAdvice(advice) {
  const box = document.getElementById("adviceBox");
  const list = document.getElementById("adviceList");
  if (!advice.length) {
    box.classList.add("hidden");
    return;
  }
  box.classList.remove("hidden");
  list.innerHTML = advice.map((a) => `<li>${formatMarkdownBold(a)}</li>`).join("");
}

function buildMatchBadges(m) {
  const tags = [];
  if (m.evaluated_moves > 0) {
    if (m.blunders === 0) tags.push(`<span class="tag tag-good">0 Blunders</span>`);
    else if (m.blunders >= 3) tags.push(`<span class="tag tag-danger mono">${m.blunders} Blunders</span>`);
    else tags.push(`<span class="tag tag-warn mono">${m.blunders} Blunder${m.blunders > 1 ? "s" : ""}</span>`);

    if (m.avg_cp_loss !== null && m.avg_cp_loss <= 60) {
      tags.push(`<span class="tag tag-gold">Precisão Alta</span>`);
    }
  } else {
    tags.push(`<span class="tag tag-neutral">Sem Stockfish</span>`);
  }

  if (m.min_clock_sec !== null && m.min_clock_sec < 30) {
    tags.push(`<span class="tag tag-info">Apuro de Tempo</span>`);
  }
  return tags.join(" ");
}

function renderMatchList() {
  if (!currentData || !currentData.recent_matches) return;
  const query = document.getElementById("openingFilterInput").value.trim().toLowerCase();

  const matches = currentData.recent_matches.filter((m) => {
    if (activeFilter === "evaluated" && (!m.evaluated_moves || m.evaluated_moves === 0)) return false;
    if (["rapid", "blitz", "bullet"].includes(activeFilter) && m.time_class !== activeFilter) return false;
    if (query) {
      const hay = `${m.opening_name} ${m.opponent_username} ${m.eco_code}`.toLowerCase();
      if (!hay.includes(query)) return false;
    }
    return true;
  });

  const container = document.getElementById("matchList");
  if (!matches.length) {
    container.innerHTML = `<div class="card"><div class="card-body" style="color:var(--text-muted);text-align:center;">Nenhuma partida corresponde ao filtro.</div></div>`;
    return;
  }

  container.innerHTML = matches
    .map((m, idx) => {
      const resLabel = m.result === "win" ? "Vitória" : m.result === "loss" ? "Derrota" : "Empate";
      const termLabel = TERM_PT[m.termination] || m.termination || "";
      const movesCount = Math.ceil((m.num_plies || 0) / 2);

      return `
        <article class="match-card ${m.result}" data-idx="${idx}">
          <div class="match-main">
            <div class="match-col">
              <div class="match-meta-title">${m.time_class || "chess"}</div>
              <div class="match-sub">${relativeTime(m.played_at)}</div>
              <div class="match-divider"></div>
              <div class="match-result">${resLabel}</div>
              <div class="match-sub">${termLabel} &middot; <span class="mono">${movesCount}</span>L</div>
            </div>

            <div class="match-col match-center">
              <div class="match-opening-row">
                ${pieceBadgeHtml(m.player_color, false)}
                <div style="min-width:0; flex:1;">
                  <div class="match-opening-title" title="${m.opening_name}">
                    ${m.opening_name}
                  </div>
                  <div class="match-sub">
                    <strong class="mono" style="color:var(--text-primary)">${m.player_rating}</strong> vs ${m.opponent_username} (<span class="mono">${m.opponent_rating}</span>) &middot; <span class="mono">${m.eco_code || "--"}</span>
                  </div>
                </div>
              </div>
              <div class="tags-row" style="margin-top:8px;">
                ${buildMatchBadges(m)}
              </div>
            </div>

            <div class="match-col match-stats">
              ${
                m.evaluated_moves > 0
                  ? `<div>Perda média <strong class="mono">${m.avg_cp_loss} cp</strong></div>
                     <div class="match-sub mono" style="margin-top:3px;">
                       <span style="color:#f4a9a7;">${m.blunders}B</span> &middot;
                       <span style="color:#f5d896;">${m.mistakes}E</span> &middot;
                       <span style="color:#9be8d9;">${m.inaccuracies}I</span>
                     </div>`
                  : `<div class="match-sub">Não analisada</div>`
              }
              <div class="match-sub" style="margin-top:4px;">
                Média/lance <span class="mono">${m.avg_move_sec != null ? m.avg_move_sec + "s" : "--"}</span>
              </div>
            </div>

            <button class="match-rail" onclick="toggleMatchDetail(this, '${encodeURIComponent(m.game_url)}')" title="Ver erros da partida">${ICONS.chevronDown(15)}</button>
          </div>
          <div class="match-expand hidden"></div>
        </article>`;
    })
    .join("");
}

let activeModalReplay = null;

function closeReplayModal() {
  const modal = document.getElementById("replayModal");
  if (activeModalReplay) {
    activeModalReplay.stopPlay();
    activeModalReplay = null;
  }
  modal.classList.add("hidden");
  document.getElementById("replayModalBody").innerHTML = "";
}

function openReplayModal(data, startPly, flipped, gameUrl) {
  const modal = document.getElementById("replayModal");
  const body = document.getElementById("replayModalBody");
  const link = document.getElementById("replayModalLink");
  link.href = gameUrl;
  link.innerHTML = `Abrir no Chess.com ${ICONS.external(12)}`;

  modal.classList.remove("hidden");
  body.innerHTML = `<div class="modal-replay-mount"></div>`;
  activeModalReplay = new window.ChessReplay(body.querySelector(".modal-replay-mount"), data, {
    isModal: true,
    startPly,
    flipped,
  });
}

document.getElementById("replayModalClose")?.addEventListener("click", closeReplayModal);
document.getElementById("replayModalBackdrop")?.addEventListener("click", closeReplayModal);
document.addEventListener("keydown", (e) => {
  if (!activeModalReplay) return;
  if (e.key === "Escape") closeReplayModal();
  else if (e.key === "ArrowLeft") {
    e.preventDefault();
    activeModalReplay.stepBack();
  } else if (e.key === "ArrowRight") {
    e.preventDefault();
    activeModalReplay.stepForward();
  }
});

window.toggleMatchDetail = async function (btn, encodedUrl) {
  const card = btn.closest(".match-card");
  const panel = card.querySelector(".match-expand");
  const gameUrl = decodeURIComponent(encodedUrl);

  if (!panel.classList.contains("hidden")) {
    if (panel._replay) panel._replay.stopPlay();
    panel.classList.add("hidden");
    btn.innerHTML = ICONS.chevronDown(15);
    return;
  }

  panel.classList.remove("hidden");
  btn.innerHTML = ICONS.chevronUp(15);
  panel.innerHTML = `<div style="color:var(--text-secondary);">Carregando tabuleiro e lances...</div>`;

  const resp = await fetch(`/api/game/details?game_url=${encodedUrl}`);
  const data = await resp.json();
  const errors = data.errors || [];
  const moves = data.moves || [];

  const headerHtml = `
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;flex-wrap:wrap;gap:8px;">
      <strong style="font-size:12px;text-transform:uppercase;letter-spacing:0.03em;color:var(--text-cream);">Replay Interativo da Partida</strong>
      <div style="display:flex;align-items:center;gap:12px;">
        <button type="button" class="btn btn-secondary btn-open-fullscreen" style="padding:4px 10px;font-size:11.5px;">Tela Cheia</button>
        <a class="link-btn" href="${gameUrl}" target="_blank" rel="noopener">Abrir no Chess.com ${ICONS.external(12)}</a>
      </div>
    </div>
    <div class="replay-mount"></div>`;

  let errorsHtml = "";
  if (errors.length) {
    const rows = errors
      .map((e) => {
        const badgeCls =
          e.error_type === "blunder" ? "tag-danger" : e.error_type === "mistake" ? "tag-warn" : "tag-info";
        const label =
          e.error_type === "blunder" ? "Blunder" : e.error_type === "mistake" ? "Erro" : "Imprecisão";
        const pawnsLost = (e.cp_loss / 100).toFixed(1);
        return `
          <tr class="error-row-clickable" data-jump-ply="${e.ply}" title="Clique para ver este lance no tabuleiro">
            <td><span class="tag ${badgeCls}">${label}</span></td>
            <td class="mono"><strong>${e.move_number}</strong></td>
            <td>${PHASE_PT[e.game_phase] || e.game_phase}</td>
            <td><code>${e.played_move}</code></td>
            <td><code style="color:#a9de72;">${e.stockfish_best || "--"}</code></td>
            <td class="mono">-${pawnsLost} (${e.cp_loss} cp)</td>
            <td class="mono">${e.clock_sec != null ? e.clock_sec + "s" : "--"}</td>
          </tr>`;
      })
      .join("");

    errorsHtml = `
      <div style="margin-top:4px;">
        <div style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.04em;color:var(--text-muted);margin-bottom:6px;">
          Lances críticos (clique na linha para saltar no tabuleiro)
        </div>
        <div class="table-scroll">
          <table class="data-table">
            <thead>
              <tr>
                <th>Tipo</th><th>Lance</th><th>Fase</th><th>Jogado</th><th>Melhor (SF)</th><th>Impacto</th><th>Relógio</th>
              </tr>
            </thead>
            <tbody>${rows}</tbody>
          </table>
        </div>
      </div>`;
  } else {
    errorsHtml = `<div style="color:var(--text-muted);font-size:11.5px;">Sem avaliação Stockfish em cache para esta partida — você ainda pode navegar por todos os lances no tabuleiro acima.</div>`;
  }

  panel.innerHTML = headerHtml + errorsHtml;

  if (moves.length && window.ChessReplay) {
    const replay = new window.ChessReplay(panel.querySelector(".replay-mount"), data, {
      onExpand: (instance) => openReplayModal(data, instance.plyIndex, instance.flipped, gameUrl),
    });
    panel._replay = replay;

    const fsBtn = panel.querySelector(".btn-open-fullscreen");
    if (fsBtn) {
      fsBtn.addEventListener("click", () => {
        replay.stopPlay();
        openReplayModal(data, replay.plyIndex, replay.flipped, gameUrl);
      });
    }

    panel.querySelectorAll("[data-jump-ply]").forEach((row) => {
      row.addEventListener("click", () => {
        replay.stopPlay();
        replay.goToPly(Number(row.dataset.jumpPly));
      });
    });
  }
};

function renderXrayTab(data) {
  const phases = data.phase_summary || [];
  const anatomy = data.blunder_anatomy || [];
  const ml = data.ml || {};

  destroyChart("phaseChart");
  if (phases.length) {
    charts.phaseChart = new Chart(document.getElementById("phaseChart"), {
      type: "bar",
      data: {
        labels: phases.map((p) => PHASE_PT[p.game_phase] || p.game_phase),
        datasets: [
          {
            label: "Taxa de Blunder (%)",
            data: phases.map((p) => p.blunder_rate_pct),
            backgroundColor: ["#e5a93c", "#ca3431", "#81b64c"],
            borderRadius: 3,
          },
        ],
      },
      options: {
        plugins: { legend: { display: false } },
        scales: {
          y: { ticks: { color: "#aba8a1" }, grid: { color: "#35322e" } },
          x: { ticks: { color: "#eeeed2" }, grid: { display: false } },
        },
      },
    });
  }

  destroyChart("anatomyChart");
  if (anatomy.length) {
    charts.anatomyChart = new Chart(document.getElementById("anatomyChart"), {
      type: "bar",
      data: {
        labels: anatomy.map((a) => a.blunder_category),
        datasets: [
          {
            label: "Blunders",
            data: anatomy.map((a) => a.count),
            backgroundColor: "#ca3431",
            borderRadius: 3,
          },
        ],
      },
      options: {
        plugins: { legend: { display: false } },
        scales: {
          y: { ticks: { color: "#aba8a1" }, grid: { color: "#35322e" } },
          x: { ticks: { color: "#eeeed2" }, grid: { display: false } },
        },
      },
    });
  }

  const aucBadge = document.getElementById("mlAucBadge");
  destroyChart("shapChart");
  if (ml.status === "ok" && ml.shap_importance.length) {
    aucBadge.textContent = `ROC-AUC: ${ml.roc_auc}`;
    const topShap = ml.shap_importance.slice(0, 7);
    charts.shapChart = new Chart(document.getElementById("shapChart"), {
      type: "bar",
      data: {
        labels: topShap.map((s) => s.label),
        datasets: [
          {
            label: "Impacto médio |SHAP|",
            data: topShap.map((s) => s.mean_abs_shap),
            backgroundColor: "#81b64c",
            borderRadius: 3,
          },
        ],
      },
      options: {
        indexAxis: "y",
        plugins: { legend: { display: false } },
        scales: {
          x: { ticks: { color: "#aba8a1" }, grid: { color: "#35322e" } },
          y: { ticks: { color: "#eeeed2" }, grid: { display: false } },
        },
      },
    });
  } else {
    aucBadge.textContent = "Aguardando dados";
  }

  const clEl = document.getElementById("clustersContainer");
  const clusters = data.error_clusters || [];
  clEl.innerHTML = clusters.length
    ? clusters
        .map(
          (c) => `
          <div class="stat-tile" style="margin-bottom:8px;">
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <strong style="color:var(--text-cream);">${c.archetype}</strong>
              <span class="tag tag-danger mono">${c.errors_count} erros</span>
            </div>
            <div style="color:var(--text-secondary);font-size:11px;margin-top:5px;">
              Lance médio <span class="mono">${Math.round(c.avg_ply / 2)}</span> &middot;
              Perda <span class="mono">${c.avg_cp_loss} cp</span> &middot;
              Relógio <span class="mono">${c.avg_clock_sec}s</span>
            </div>
          </div>`
        )
        .join("")
    : `<div style="color:var(--text-muted)">Avalie mais partidas com o Stockfish para gerar os clusters de erro.</div>`;

  const tbody = document.getElementById("worstBlundersBody");
  const worst = data.worst_blunders || [];
  tbody.innerHTML = worst
    .map(
      (w) => `
      <tr>
        <td>${w.opening_name}</td>
        <td><div style="display:inline-flex;align-items:center;gap:6px;">${pieceBadgeHtml(w.player_color, true)} ${w.player_color === "white" ? "Brancas" : "Pretas"}</div></td>
        <td class="mono">${w.move_number}</td>
        <td><code style="color:#f4a9a7;">${w.played_move}</code></td>
        <td><code style="color:#a9de72;">${w.stockfish_best || "--"}</code></td>
        <td class="mono"><strong>-${(w.cp_loss / 100).toFixed(1)}</strong></td>
        <td>${PHASE_PT[w.game_phase] || w.game_phase}</td>
        <td class="mono">${w.clock_sec != null ? w.clock_sec + "s" : "--"}</td>
        <td><a class="link-btn" href="${w.game_url}" target="_blank" rel="noopener">Abrir ${ICONS.external(11)}</a></td>
      </tr>`
    )
    .join("");
}

function renderOpeningsTab(data) {
  const tilt = data.tilt || [];
  destroyChart("tiltChart");
  if (tilt.length) {
    charts.tiltChart = new Chart(document.getElementById("tiltChart"), {
      type: "bar",
      data: {
        labels: tilt.map((t) => t.previous_state),
        datasets: [
          {
            label: "Winrate (%)",
            data: tilt.map((t) => t.winrate_pct),
            backgroundColor: tilt.map((t) =>
              t.previous_state.includes("Tilt") ? "#ca3431" : "#81b64c"
            ),
            borderRadius: 3,
          },
        ],
      },
      options: {
        plugins: { legend: { display: false } },
        scales: {
          y: { max: 100, ticks: { color: "#aba8a1" }, grid: { color: "#35322e" } },
          x: { ticks: { color: "#eeeed2" }, grid: { display: false } },
        },
      },
    });
  }

  const tt = data.time_stats || {};
  document.getElementById("timeStatsBox").innerHTML = `
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
      <div class="stat-tile">
        <div class="rank-sub">Tempo médio por lance</div>
        <div class="mono" style="font-size:20px;font-weight:700;margin-top:4px;color:var(--text-cream);">${tt.avg_seconds_per_move || 0}s</div>
      </div>
      <div class="stat-tile">
        <div class="rank-sub">Jogos com apuro (&lt;30s)</div>
        <div class="mono" style="font-size:20px;font-weight:700;margin-top:4px;color:var(--text-cream);">${tt.time_trouble_games || 0}</div>
      </div>
      <div class="stat-tile">
        <div class="rank-sub">Winrate em apuro</div>
        <div class="mono" style="font-size:19px;font-weight:700;color:var(--chess-amber);margin-top:4px;">${tt.winrate_in_time_trouble != null ? tt.winrate_in_time_trouble + "%" : "--"}</div>
      </div>
      <div class="stat-tile">
        <div class="rank-sub">Winrate sem apuro</div>
        <div class="mono" style="font-size:19px;font-weight:700;color:#a9de72;margin-top:4px;">${tt.winrate_without_time_trouble != null ? tt.winrate_without_time_trouble + "%" : "--"}</div>
      </div>
    </div>`;

  const tbody = document.getElementById("openingsTableBody");
  tbody.innerHTML = (data.openings || [])
    .map(
      (o) => `
      <tr>
        <td><div style="display:inline-flex;align-items:center;gap:6px;">${pieceBadgeHtml(o.player_color, true)} ${o.player_color === "white" ? "Brancas" : "Pretas"}</div></td>
        <td><code>${o.eco_code || "--"}</code></td>
        <td><strong>${o.opening_name}</strong></td>
        <td class="mono">${o.games}</td>
        <td class="mono">${o.wins}V / ${o.draws}E / ${o.losses}D</td>
        <td class="${wrClass(o.winrate_pct)}">${o.winrate_pct}%</td>
        <td class="mono">${o.avg_moves}</td>
      </tr>`
    )
    .join("");
}

// Mount static icons
document.getElementById("brandIcon").innerHTML = ICONS.knight(17);
document.getElementById("heroCrest").innerHTML = ICONS.knight(36);
document.getElementById("btnSync").innerHTML = `${ICONS.refresh(14)} Atualizar Partidas`;
document.getElementById("btnEval").innerHTML = `${ICONS.cpu(14)} Analisar Stockfish`;

// Event listeners
document.getElementById("searchForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const val = document.getElementById("searchInput").value.trim();
  if (val) loadPlayer(val);
});

document.querySelectorAll(".profile-tab, .subnav-item").forEach((el) => {
  el.addEventListener("click", () => setActiveTab(el.dataset.tab));
});

document.querySelectorAll("#queueFilters .filter-pill").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll("#queueFilters .filter-pill").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    activeFilter = btn.dataset.filter;
    renderMatchList();
  });
});

document.getElementById("openingFilterInput").addEventListener("input", renderMatchList);

document.getElementById("btnSync").addEventListener("click", async (e) => {
  const btn = e.currentTarget;
  btn.disabled = true;
  btn.innerHTML = `${ICONS.refresh(14)} Sincronizando...`;
  try {
    const resp = await fetch(`/api/player/${encodeURIComponent(currentUsername)}/sync`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ max_games: 100 }),
    });
    const data = await resp.json();
    if (!resp.ok) throw new Error(data.detail || "Falha no sync");
    showToast(`Sync concluído: +${data.summary.newly_synced_games} novas partidas.`);
    await loadPlayer(currentUsername);
  } catch (err) {
    showToast(`Erro: ${err.message}`);
  } finally {
    btn.disabled = false;
    btn.innerHTML = `${ICONS.refresh(14)} Atualizar Partidas`;
  }
});

document.getElementById("btnEval").addEventListener("click", async (e) => {
  const btn = e.currentTarget;
  btn.disabled = true;
  btn.innerHTML = `${ICONS.cpu(14)} Analisando...`;
  try {
    const resp = await fetch(`/api/player/${encodeURIComponent(currentUsername)}/evaluate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ max_games: 15, depth: 10 }),
    });
    const data = await resp.json();
    if (!resp.ok) throw new Error(data.detail || "Falha no Stockfish");
    showToast(`Stockfish avaliou ${data.evaluated_moves} lances.`);
    await loadPlayer(currentUsername);
  } catch (err) {
    showToast(`Erro: ${err.message}`);
  } finally {
    btn.disabled = false;
    btn.innerHTML = `${ICONS.cpu(14)} Analisar Stockfish`;
  }
});

// Boot
(async function init() {
  const cfg = await fetch("/api/config").then((r) => r.json());
  loadPlayer(cfg.default_username || "asafeareas");
})();
