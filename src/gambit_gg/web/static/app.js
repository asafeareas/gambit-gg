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

  document.getElementById("heroUsername").textContent = data.username;
  document.getElementById("heroRating").textContent = Math.round(s.avg_rating || 0);
  document.getElementById("heroMeta").textContent =
    `${s.total_games} partidas em cache · ${s.wins}V ${s.draws}E ${s.losses}D (${wr}%) · ${data.evaluated_moves_count} lances avaliados pelo Stockfish`;

  // Tags
  document.getElementById("heroTags").innerHTML = (data.tags || [])
    .map((t) => `<span class="pill ${t.tone === "good" ? "pill-good" : "pill-warn"}">${t.label}</span>`)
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
  const icons = { rapid: "⏱️", blitz: "⚡", bullet: "🚀", daily: "☀️" };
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
          <div class="rank-icon">${icons[r.time_class] || "♟️"}</div>
          <div>
            <div class="rank-title">${r.current_rating} <span style="font-size:11px;font-weight:600;color:var(--text-secondary);text-transform:capitalize;">${r.time_class}</span></div>
            <div class="rank-sub">Pico: ${r.peak_rating} · ${r.games} partidas</div>
          </div>
        </div>
        <div class="rank-right">
          <div class="${wrClass(r.winrate_pct)}">${r.winrate_pct}%</div>
          <div class="rank-sub">${r.wins}V ${r.losses}D</div>
        </div>
      </div>`
    )
    .join("");
}

function renderPhaseSidebar(phases) {
  const container = document.getElementById("phaseSidebar");
  if (!phases.length) {
    container.innerHTML = `<div style="color:var(--text-muted)">Clique em <strong>Analisar com Stockfish</strong> para ver sua solidez por fase.</div>`;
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
            <span style="color:${color};font-weight:700;">${p.blunder_rate_pct}% blunders (${p.blunders})</span>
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
        const bg = h.games === 0 ? "#22201d" : `rgba(129, 182, 76, ${intensity.toFixed(2)})`;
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
          <span class="piece-badge ${o.player_color === "white" ? "piece-white" : "piece-black"}" style="width:24px;height:24px;font-size:13px;">${o.player_color === "white" ? "♔" : "♚"}</span>
          <div style="min-width:0;">
            <div class="opening-name" title="${o.opening_name}">${o.opening_name}</div>
            <div class="opening-sub">${o.eco_code || "--"} · média ${o.avg_moves} lances</div>
          </div>
        </div>
        <div style="text-align:right; flex-shrink:0;">
          <div class="${wrClass(o.winrate_pct)}">${o.winrate_pct}%</div>
          <div class="opening-sub">${o.games} jogos</div>
        </div>
      </div>`
    )
    .join("");
}

function renderRecentSummary(data) {
  const s = data.summary;
  const wr = s.total_games ? Math.round((100 * s.wins) / s.total_games) : 0;
  document.getElementById("recentCountLabel").textContent = `${s.total_games} partidas`;
  document.getElementById("donutPct").textContent = `${wr}%`;
  document.getElementById("recentRecord").innerHTML =
    `<span style="color:#a9de72">${s.wins}V</span> · <span style="color:#b6b3ad">${s.draws}E</span> · <span style="color:#f58b88">${s.losses}D</span>`;
  document.getElementById("recentAvgRating").textContent = `Rating médio: ${s.avg_rating}`;
  document.getElementById("recentEvaluated").textContent =
    data.evaluated_moves_count > 0
      ? `⚡ ${data.evaluated_moves_count} lances analisados`
      : "Sem avaliação Stockfish ainda";

  destroyChart("winrateDonut");
  charts.winrateDonut = new Chart(document.getElementById("winrateDonut"), {
    type: "doughnut",
    data: {
      datasets: [
        {
          data: [s.wins, s.losses, s.draws],
          backgroundColor: ["#81b64c", "#ca3431", "#6b6862"],
          borderWidth: 0,
        },
      ],
    },
    options: {
      cutout: "72%",
      plugins: { legend: { display: false }, tooltip: { enabled: false } },
    },
  });

  // Top 3 recent openings
  const top3 = (data.openings || []).slice(0, 3);
  document.getElementById("recentTopOpenings").innerHTML =
    `<div style="font-size:11px;color:var(--text-muted);font-weight:700;margin-bottom:6px;">PRINCIPAIS ABERTURAS</div>` +
    top3
      .map(
        (o) => `
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:5px;gap:6px;">
          <span style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:155px;" title="${o.opening_name}">${o.opening_name}</span>
          <span class="${wrClass(o.winrate_pct)}" style="font-size:11px;flex-shrink:0;">${o.winrate_pct}% (${o.games})</span>
        </div>`
      )
      .join("");

  // Quick stats
  const tt = data.time_stats || {};
  const ml = data.ml || {};
  document.getElementById("recentQuickStats").innerHTML = `
    <div style="font-size:11px;color:var(--text-muted);font-weight:700;margin-bottom:6px;">DESTAQUES</div>
    <div style="margin-bottom:4px;">Tempo/lance: <strong>${tt.avg_seconds_per_move || 0}s</strong></div>
    <div style="margin-bottom:4px;">Apuro (&lt;30s): <strong>${tt.time_trouble_games || 0} jogos</strong></div>
    <div>Taxa Blunder: <strong style="color:#fda4af;">${ml.status === "ok" ? ml.blunder_rate_pct + "%" : "--"}</strong></div>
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
  const badges = [];
  if (m.evaluated_moves > 0) {
    if (m.blunders === 0) badges.push(`<span class="pill pill-good">0 Blunders</span>`);
    else if (m.blunders >= 3) badges.push(`<span class="pill pill-danger">${m.blunders} Blunders</span>`);
    else badges.push(`<span class="pill pill-warn">${m.blunders} Blunder${m.blunders > 1 ? "s" : ""}</span>`);

    if (m.avg_cp_loss !== null && m.avg_cp_loss <= 60) {
      badges.push(`<span class="pill pill-gold">Precisão Alta</span>`);
    }
  } else {
    badges.push(`<span class="pill pill-neutral">Aguardando Stockfish</span>`);
  }

  if (m.min_clock_sec !== null && m.min_clock_sec < 30) {
    badges.push(`<span class="pill pill-purple">Apuro de Tempo</span>`);
  }
  return badges.join(" ");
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
      const isWhite = m.player_color === "white";

      return `
        <article class="match-card ${m.result}" data-idx="${idx}">
          <div class="match-main">
            <div class="match-col">
              <div class="match-meta-title">${m.time_class || "chess"}</div>
              <div class="match-sub">${relativeTime(m.played_at)}</div>
              <div class="match-divider"></div>
              <div class="match-result">${resLabel}</div>
              <div class="match-sub">${termLabel} · ${movesCount} lances</div>
            </div>

            <div class="match-col match-center">
              <div class="match-opening-row">
                <div class="piece-badge ${isWhite ? "piece-white" : "piece-black"}" title="Jogou de ${isWhite ? "Brancas" : "Pretas"}">
                  ${isWhite ? "♔" : "♚"}
                </div>
                <div style="min-width:0;">
                  <div style="font-weight:700;font-size:13px;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:340px;" title="${m.opening_name}">
                    ${m.opening_name}
                  </div>
                  <div class="match-sub">
                    <strong>${m.player_rating}</strong> vs ${m.opponent_username} (${m.opponent_rating}) · ${m.eco_code || "--"}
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
                  ? `<div>Perda média: <strong>${m.avg_cp_loss} cp</strong></div>
                     <div class="match-sub" style="margin-top:3px;">
                       <span style="color:#fda4af;">${m.blunders}B</span> ·
                       <span style="color:#fcd34d;">${m.mistakes}E</span> ·
                       <span style="color:#93c5fd;">${m.inaccuracies}I</span>
                     </div>`
                  : `<div class="match-sub">Sem análise Stockfish</div>`
              }
              <div class="match-sub" style="margin-top:4px;">
                Média/lance: ${m.avg_move_sec != null ? m.avg_move_sec + "s" : "--"}
              </div>
            </div>

            <button class="match-rail" onclick="toggleMatchDetail(this, '${encodeURIComponent(m.game_url)}')" title="Ver erros da partida">▾</button>
          </div>
          <div class="match-expand hidden"></div>
        </article>`;
    })
    .join("");
}

window.toggleMatchDetail = async function (btn, encodedUrl) {
  const card = btn.closest(".match-card");
  const panel = card.querySelector(".match-expand");
  const gameUrl = decodeURIComponent(encodedUrl);

  if (!panel.classList.contains("hidden")) {
    panel.classList.add("hidden");
    btn.textContent = "▾";
    return;
  }

  panel.classList.remove("hidden");
  btn.textContent = "▴";
  panel.innerHTML = `<div style="color:var(--text-secondary);">Carregando análise dos lances...</div>`;

  const resp = await fetch(`/api/game/details?game_url=${encodedUrl}`);
  const data = await resp.json();
  const errors = data.errors || [];

  if (!errors.length) {
    panel.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
        <span style="color:var(--text-secondary);">Nenhum erro analisado em cache para esta partida (ou partida ainda não avaliada pelo Stockfish).</span>
        <a class="link-btn" href="${gameUrl}" target="_blank" rel="noopener">Abrir no Chess.com ↗</a>
      </div>`;
    return;
  }

  const rows = errors
    .map((e) => {
      const badgeCls =
        e.error_type === "blunder" ? "pill-danger" : e.error_type === "mistake" ? "pill-warn" : "pill-blue";
      const label =
        e.error_type === "blunder" ? "Blunder" : e.error_type === "mistake" ? "Erro" : "Imprecisão";
      const pawnsLost = (e.cp_loss / 100).toFixed(1);
      return `
        <tr>
          <td><span class="pill ${badgeCls}">${label}</span></td>
          <td><strong>Lance ${e.move_number}</strong></td>
          <td>${PHASE_PT[e.game_phase] || e.game_phase}</td>
          <td><code>${e.played_move}</code></td>
          <td><code style="color:#4ade80;">${e.stockfish_best || "--"}</code></td>
          <td>-${pawnsLost} peões (${e.cp_loss} cp)</td>
          <td>${e.clock_sec != null ? e.clock_sec + "s" : "--"}</td>
        </tr>`;
    })
    .join("");

  panel.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
      <strong>Lances críticos detectados pelo Stockfish</strong>
      <a class="link-btn" href="${gameUrl}" target="_blank" rel="noopener">Revisar tabuleiro no Chess.com ↗</a>
    </div>
    <table class="data-table">
      <thead>
        <tr>
          <th>Tipo</th><th>Lance</th><th>Fase</th><th>Você jogou</th><th>Melhor lance</th><th>Impacto</th><th>Relógio</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>`;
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
            borderRadius: 6,
          },
        ],
      },
      options: {
        plugins: { legend: { display: false } },
        scales: {
          y: { ticks: { color: "#b6b3ad" }, grid: { color: "#3b3834" } },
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
            borderRadius: 6,
          },
        ],
      },
      options: {
        plugins: { legend: { display: false } },
        scales: {
          y: { ticks: { color: "#b6b3ad" }, grid: { color: "#3b3834" } },
          x: { ticks: { color: "#eeeed2" }, grid: { display: false } },
        },
      },
    });
  }

  // SHAP chart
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
            borderRadius: 4,
          },
        ],
      },
      options: {
        indexAxis: "y",
        plugins: { legend: { display: false } },
        scales: {
          x: { ticks: { color: "#b6b3ad" }, grid: { color: "#3b3834" } },
          y: { ticks: { color: "#eeeed2" }, grid: { display: false } },
        },
      },
    });
  } else {
    aucBadge.textContent = "Aguardando mais dados";
  }

  // KMeans clusters
  const clEl = document.getElementById("clustersContainer");
  const clusters = data.error_clusters || [];
  clEl.innerHTML = clusters.length
    ? clusters
        .map(
          (c) => `
          <div style="background:var(--bg-inset);border:1px solid var(--border-subtle);border-radius:6px;padding:10px 12px;margin-bottom:8px;">
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <strong>${c.archetype}</strong>
              <span class="pill pill-danger">${c.errors_count} erros</span>
            </div>
            <div style="color:var(--text-secondary);font-size:11px;margin-top:4px;">
              Lance médio: ${Math.round(c.avg_ply / 2)} · Perda média: ${c.avg_cp_loss} cp · Relógio médio: ${c.avg_clock_sec}s
            </div>
          </div>`
        )
        .join("")
    : `<div style="color:var(--text-muted)">Avalie mais partidas com o Stockfish para gerar os clusters de erro.</div>`;

  // Worst blunders table
  const tbody = document.getElementById("worstBlundersBody");
  const worst = data.worst_blunders || [];
  tbody.innerHTML = worst
    .map(
      (w) => `
      <tr>
        <td>${w.opening_name}</td>
        <td>${w.player_color === "white" ? "♔ Brancas" : "♚ Pretas"}</td>
        <td>Lance ${w.move_number}</td>
        <td><code style="color:#fda4af;">${w.played_move}</code></td>
        <td><code style="color:#4ade80;">${w.stockfish_best || "--"}</code></td>
        <td><strong>-${(w.cp_loss / 100).toFixed(1)} peões</strong></td>
        <td>${PHASE_PT[w.game_phase] || w.game_phase}</td>
        <td>${w.clock_sec != null ? w.clock_sec + "s" : "--"}</td>
        <td><a class="link-btn" href="${w.game_url}" target="_blank" rel="noopener">Abrir ↗</a></td>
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
            borderRadius: 6,
          },
        ],
      },
      options: {
        plugins: { legend: { display: false } },
        scales: {
          y: { max: 100, ticks: { color: "#b6b3ad" }, grid: { color: "#3b3834" } },
          x: { ticks: { color: "#eeeed2" }, grid: { display: false } },
        },
      },
    });
  }

  const tt = data.time_stats || {};
  document.getElementById("timeStatsBox").innerHTML = `
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
      <div style="background:var(--bg-inset);padding:12px;border-radius:6px;border:1px solid var(--border-subtle);">
        <div class="rank-sub">Tempo médio por lance</div>
        <div style="font-size:22px;font-weight:800;margin-top:4px;">${tt.avg_seconds_per_move || 0}s</div>
      </div>
      <div style="background:var(--bg-inset);padding:12px;border-radius:6px;border:1px solid var(--border-subtle);">
        <div class="rank-sub">Jogos com apuro (&lt;30s)</div>
        <div style="font-size:22px;font-weight:800;margin-top:4px;">${tt.time_trouble_games || 0}</div>
      </div>
      <div style="background:var(--bg-inset);padding:12px;border-radius:6px;border:1px solid var(--border-subtle);">
        <div class="rank-sub">Winrate em apuro</div>
        <div style="font-size:20px;font-weight:800;color:#fcd34d;margin-top:4px;">${tt.winrate_in_time_trouble != null ? tt.winrate_in_time_trouble + "%" : "--"}</div>
      </div>
      <div style="background:var(--bg-inset);padding:12px;border-radius:6px;border:1px solid var(--border-subtle);">
        <div class="rank-sub">Winrate sem apuro</div>
        <div style="font-size:20px;font-weight:800;color:#4ade80;margin-top:4px;">${tt.winrate_without_time_trouble != null ? tt.winrate_without_time_trouble + "%" : "--"}</div>
      </div>
    </div>`;

  const tbody = document.getElementById("openingsTableBody");
  tbody.innerHTML = (data.openings || [])
    .map(
      (o) => `
      <tr>
        <td>${o.player_color === "white" ? "♔ Brancas" : "♚ Pretas"}</td>
        <td><code>${o.eco_code || "--"}</code></td>
        <td><strong>${o.opening_name}</strong></td>
        <td>${o.games}</td>
        <td>${o.wins}V / ${o.draws}E / ${o.losses}D</td>
        <td class="${wrClass(o.winrate_pct)}">${o.winrate_pct}%</td>
        <td>${o.avg_moves}</td>
      </tr>`
    )
    .join("");
}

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
  btn.textContent = "Sincronizando...";
  try {
    const resp = await fetch(`/api/player/${encodeURIComponent(currentUsername)}/sync`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ max_games: 100 }),
    });
    const data = await resp.json();
    if (!resp.ok) throw new Error(data.detail || "Falha no sync");
    showToast(`Sync concluído! +${data.summary.newly_synced_games} novas partidas.`);
    await loadPlayer(currentUsername);
  } catch (err) {
    showToast(`Erro: ${err.message}`);
  } finally {
    btn.disabled = false;
    btn.textContent = "↻ Atualizar Partidas";
  }
});

document.getElementById("btnEval").addEventListener("click", async (e) => {
  const btn = e.currentTarget;
  btn.disabled = true;
  btn.textContent = "Analisando...";
  try {
    const resp = await fetch(`/api/player/${encodeURIComponent(currentUsername)}/evaluate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ max_games: 15, depth: 10 }),
    });
    const data = await resp.json();
    if (!resp.ok) throw new Error(data.detail || "Falha no Stockfish");
    showToast(`Stockfish avaliou ${data.evaluated_moves} lances!`);
    await loadPlayer(currentUsername);
  } catch (err) {
    showToast(`Erro: ${err.message}`);
  } finally {
    btn.disabled = false;
    btn.textContent = "⚡ Analisar com Stockfish";
  }
});

// Boot
(async function init() {
  const cfg = await fetch("/api/config").then((r) => r.json());
  loadPlayer(cfg.default_username || "asafeareas");
})();
