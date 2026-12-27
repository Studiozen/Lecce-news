/* =========================================
   LECCE NEWS - SISTEMA DINAMICO
   Notizie: Google News RSS tramite GitHub Actions
   Calendario: API Ninjas
   Formazioni ufficiali: GOAL API
   Statistiche tattiche: PitchAPI
   Marcatori e cronaca: PitchAPI
========================================= */

document.addEventListener("DOMContentLoaded", () => {
  const $ = id => document.getElementById(id);

  const NEWS_URL = "data/news-drafts.json";
  const MATCHES_URL = "data/lecce-matches.json";
  const LINEUP_URL = "data/lecce-lineup.json";
  const STATS_URL = "data/lecce-statistiche.json";
  const EVENTS_URL = "data/lecce-eventi.json";

  let allNews = [];
  let matchesData = null;
  let lineupData = null;
  let eventsData = null;

  function safe(value = "") {
    return String(value).replace(/[&<>"']/g, char => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    }[char]));
  }

  async function getJSON(url) {
    const response = await fetch(url + "?t=" + Date.now(), {
      cache: "no-store"
    });

    if (!response.ok) {
      throw new Error("Errore HTTP " + response.status);
    }

    return response.json();
  }

  function formatDate(dateValue, timeValue = "") {
    if (!dateValue) return "Data da confermare";

    let date;

    if (/^\d{4}-\d{2}-\d{2}$/.test(dateValue)) {
      const [year, month, day] = dateValue.split("-").map(Number);
      date = new Date(year, month - 1, day);
    } else {
      date = new Date(dateValue);
    }

    if (Number.isNaN(date.getTime())) {
      return "Data da confermare";
    }

    const formatted = date.toLocaleDateString("it-IT", {
      day: "2-digit",
      month: "long",
      year: "numeric"
    });

    return timeValue
      ? `${formatted} alle ore ${timeValue}`
      : formatted;
  }

  function setText(id, value) {
    const element = $(id);
    if (element) element.textContent = value;
  }

  // DATA E ANNO

  setText("today", new Date().toLocaleDateString("it-IT", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric"
  }));

  setText("year", new Date().getFullYear());

  // MENU MOBILE

  const menuToggle = $("menuToggle");
  const mainNav = $("mainNav");

  if (menuToggle && mainNav) {
    menuToggle.addEventListener("click", () => {
      const open = mainNav.classList.toggle("open");
      menuToggle.setAttribute("aria-expanded", String(open));
    });

    mainNav.querySelectorAll("a").forEach(link => {
      link.addEventListener("click", () => {
        mainNav.classList.remove("open");
        menuToggle.setAttribute("aria-expanded", "false");
      });
    });
  }

  // NOTIZIE

  function getNewsCategory(item) {
    const text = (
      (item.title || "") + " " + (item.description || "")
    ).toLowerCase();

    if (/mercato|trasferimento|acquisto|cessione|trattativa/.test(text)) {
      return "mercato";
    }

    if (/società|presidente|dirigenti|club|dirigenza/.test(text)) {
      return "societa";
    }

    return "squadra";
  }

  function renderNews(filter = "all") {
    const grid = $("newsGrid");
    const empty = $("emptyNews");

    if (!grid) return;

    const filtered = allNews.filter(item =>
      filter === "all" || getNewsCategory(item) === filter
    );

    if (!filtered.length) {
      grid.innerHTML = "";
      if (empty) empty.hidden = false;
      return;
    }

    if (empty) empty.hidden = true;

    grid.innerHTML = filtered.slice(0, 12).map(item => {
      const title = item.title || "Notizia Lecce";
      const description = item.description || "";
      const source = item.source || "Fonte esterna";
      const link = item.link || "#";
      const date = item.date || "";

      return `
        <article class="news-card">
          <div class="news-image news-image-placeholder">
            <span class="image-category">ULTIME NEWS</span>
          </div>

          <div class="news-body">
            <span class="news-date">
              ${safe(formatDate(date))}
            </span>

            <h3>${safe(title)}</h3>
            <p>${safe(description)}</p>
            <span class="news-source">${safe(source)}</span>
            <br>

            <a class="read-more"
               href="${safe(link)}"
               target="_blank"
               rel="noopener noreferrer">
              LEGGI LA NOTIZIA →
            </a>
          </div>
        </article>
      `;
    }).join("");
  }

  async function loadNews() {
    const grid = $("newsGrid");
    if (!grid) return;

    try {
      const data = await getJSON(NEWS_URL);

      if (!Array.isArray(data.news)) {
        throw new Error("Formato notizie non valido");
      }

      allNews = data.news
        .filter(item => item && item.title && item.link)
        .sort((a, b) =>
          new Date(b.date || 0) - new Date(a.date || 0)
        );

      renderNews(
        document.querySelector(".filter-btn.active")?.dataset.filter || "all"
      );

      console.log("Notizie caricate:", allNews.length);

    } catch (error) {
      grid.innerHTML = `
        <p class="data-note">
          Notizie momentaneamente non disponibili.
          <a href="${NEWS_URL}" target="_blank">
            Apri il file delle notizie
          </a>.
        </p>
      `;

      console.error("Errore notizie:", error);
    }
  }

  document.querySelectorAll(".filter-btn").forEach(button => {
    button.addEventListener("click", () => {
      document.querySelectorAll(".filter-btn").forEach(item => {
        item.classList.remove("active");
      });

      button.classList.add("active");
      renderNews(button.dataset.filter || "all");
    });
  });


  // CALCIOMERCATO AUTOMATICO

  const MARKET_URL = "https://raw.githubusercontent.com/Studiozen/Lecce-news/main/data/lecce-mercato.json";

  async function loadMarket() {
    const table = $("marketTable");
    if (!table) return;

    try {
      const data = await getJSON(MARKET_URL);
      const transfers = Array.isArray(data.transfers)
        ? data.transfers
        : [];

      if (!transfers.length) {
        table.innerHTML = `
          <tr>
            <td colspan="5">
              Nessuna trattativa verificata al momento.
            </td>
          </tr>
        `;
        return;
      }

      table.innerHTML = transfers.map(item => {
        const status = item.status || "Da verificare";
        const statusClass =
          status.toLowerCase() === "ufficiale"
            ? "status-official"
            : status.toLowerCase() === "trattativa"
              ? "status-negotiation"
              : "status-rumor";

        return `
          <tr>
            <td>${safe(item.player || "Da verificare")}</td>
            <td>${safe(item.operation || "Da verificare")}</td>
            <td>${safe(item.from || "Da verificare")}</td>
            <td>${safe(item.to || "Da verificare")}</td>
            <td>
              <span class="market-status ${statusClass}">
                ${safe(status)}
              </span>
            </td>
          </tr>
        `;
      }).join("");

      console.log("Calciomercato caricato:", transfers.length);

    } catch (error) {
      table.innerHTML = `
        <tr>
          <td colspan="5">
            Aggiornamento del calciomercato in corso...
          </td>
        </tr>
      `;
      console.error("Errore calciomercato:", error);
    }
  }

   // MARCATORI PITCHAPI - GRAFICA ORIGINALE

  function getMatchScorers(match) {
  if (!eventsData || !Array.isArray(eventsData.matches)) {
    return "";
  }

  const eventMatch = eventsData.matches.find(item =>
    item.date === match.date
  );

  if (!eventMatch || !Array.isArray(eventMatch.events)) {
    return "";
  }

  const goals = eventMatch.events
    .filter(event =>
      event.event_type === "goal" &&
      event.player?.name
    )
    .sort((a, b) =>
      Number(a.minute || 0) - Number(b.minute || 0)
    );

  if (!goals.length) return "";

  function renderScorers(teamId, teamName, position) {
    const teamGoals = goals.filter(goal =>
      String(goal.team_id) === String(teamId)
    );

    return `
      <div class="scorers-column ${position}">
        <strong>${safe(teamName)}</strong>

        ${
          teamGoals.length
            ? teamGoals.map(goal => {
                const minute = goal.minute_added
                  ? `${goal.minute}+${goal.minute_added}'`
                  : `${goal.minute}'`;

                const extra =
                  (goal.is_own_goal ? " (autogol)" : "") +
                  (goal.is_penalty ? " (rigore)" : "");

                return `
                  <div class="scorer-item">
                    <span>${safe(goal.player.name)}</span>
                    <small>${safe(minute + extra)}</small>
                  </div>
                `;
              }).join("")
            : `<span class="no-scorer">Nessun marcatore</span>`
        }
      </div>
    `;
  }

  return `
    <div class="match-scorers">
      ${renderScorers(
        eventMatch.home_team_id,
        match.home,
        "scorers-home"
      )}

      ${renderScorers(
        eventMatch.away_team_id,
        match.away,
        "scorers-away"
      )}
    </div>
  `;
  }
  // CALENDARIO E RISULTATI API NINJAS

  function matchHTML(match, isNextMatch = false) {
    const score = Array.isArray(match.score) &&
      match.score.length >= 2
      ? `${safe(match.score[0])} - ${safe(match.score[1])}`
      : "VS";

    const home = match.home || "Squadra";
    const away = match.away || "Squadra";

    const status = match.status === "final"
      ? "FINE PARTITA"
      : match.status === "live"
        ? "IN DIRETTA"
        : "DA GIOCARE";

    return `
      <article class="match-entry">

        <div class="match-row">

          <div class="match-date">
            ${safe(formatDate(match.date, match.time || ""))}
          </div>

          <div class="match-team">
            <strong>${safe(home)}</strong>
          </div>

          <div class="match-score">
            ${score}
          </div>

          <div class="match-team">
            <strong>${safe(away)}</strong>
          </div>

          <div class="match-status">
            ${status}
          </div>

        </div>

        ${
          !isNextMatch && match.status === "final"
            ? getMatchScorers(match)
            : ""
        }

        ${
          isNextMatch
            ? `<button class="match-lineup-btn" type="button">
                 FORMAZIONI
               </button>`
            : ""
        }

      </article>
    `;
  }

  async function loadMatches() {
    const list = $("matchesList");
    if (!list) return;

    try {
      matchesData = await getJSON(MATCHES_URL);

      try {
        eventsData = await getJSON(EVENTS_URL);

        console.log(
          "Eventi caricati:",
          eventsData.matches?.length || 0
        );

      } catch (eventError) {
        eventsData = null;
        console.warn("Eventi non disponibili:", eventError);
      }

      const past = Array.isArray(matchesData.recentResults)
        ? matchesData.recentResults
        : [];

      const future = Array.isArray(matchesData.upcoming)
        ? matchesData.upcoming
        : [];

      let html = "";

      if (past.length) {
        html += `
          <h3 class="match-group-title">
            ULTIMI RISULTATI
          </h3>
        `;

        html += past.map(match => matchHTML(match)).join("");
      }

      if (future.length) {
        html += `
          <h3 class="match-group-title">
            PROSSIME PARTITE
          </h3>
        `;

        html += future.map(match => {
          const next = matchesData.nextMatch;

          const isNext = next &&
            next.date === match.date &&
            next.home === match.home &&
            next.away === match.away;

          return matchHTML(match, isNext);
        }).join("");
      }

      if (!html) {
        html = `
          <p class="data-note">
            Nessuna partita disponibile al momento.
          </p>
        `;
      }

      list.innerHTML = html;

      const note = $("matchesNote");

      if (note) {
        note.textContent = matchesData.updatedAt
          ? "Ultimo aggiornamento: " +
            formatDate(matchesData.updatedAt)
          : "Calendario aggiornato automaticamente.";
      }

      const lineupButton = list.querySelector(".match-lineup-btn");

      if (lineupButton) {
        lineupButton.addEventListener("click", () => {
          loadLineup(true);
        });
      }

      console.log(
        "Calendario caricato:",
        past.length + future.length
      );

    } catch (error) {
      list.innerHTML = `
        <p class="data-note">
          Calendario momentaneamente non disponibile.
          <a href="${MATCHES_URL}" target="_blank">
            Controlla i dati delle partite
          </a>.
        </p>
      `;

      console.error("Errore calendario:", error);
    }
  }

  // FORMAZIONI UFFICIALI GOAL API

  function renderTeamLineup(team) {
    const starters = Array.isArray(team.startXI)
      ? team.startXI
      : [];

    const substitutes = Array.isArray(team.substitutes)
      ? team.substitutes
      : [];

    return `
      <div class="lineup-team">

        <h4>${safe(team.name || "Squadra")}</h4>

        ${
          team.formation
            ? `<p>Modulo: ${safe(team.formation)}</p>`
            : ""
        }

        ${
          team.coach
            ? `<p>Allenatore: ${safe(team.coach)}</p>`
            : ""
        }

        <h5>TITOLARI</h5>

        ${
          starters.length
            ? `<ul>
                ${starters.map(player => `
                  <li>
                    <strong>${safe(player.number ?? "")}</strong>
                    ${safe(player.name || "Giocatore")}
                    <span>${safe(player.position || "")}</span>
                  </li>
                `).join("")}
              </ul>`
            : "<p>Titolari non ancora pubblicati.</p>"
        }

        ${
          substitutes.length
            ? `
              <h5>RISERVE</h5>
              <ul>
                ${substitutes.map(player => `
                  <li>
                    <strong>${safe(player.number ?? "")}</strong>
                    ${safe(player.name || "Giocatore")}
                    <span>${safe(player.position || "")}</span>
                  </li>
                `).join("")}
              </ul>
            `
            : ""
        }

      </div>
    `;
  }

  async function loadLineup(scrollToSection = false) {
    const title = $("formationTitle");
    const status = $("formationStatus");
    const pitch = $("formationPitch");
    const note = $("formationNote");

    if (title) title.textContent = "Formazioni ufficiali Lecce";
    if (status) status.textContent = "CARICAMENTO";

    if (pitch) {
      pitch.innerHTML = `
        <p class="formation-message">
          Controllo delle formazioni ufficiali...
        </p>
      `;
    }

    if (scrollToSection) {
      $("formazioni")?.scrollIntoView({
        behavior: "smooth",
        block: "start"
      });
    }

    try {
      lineupData = await getJSON(LINEUP_URL);

      if (lineupData.status !== "available") {
        throw new Error(
          lineupData.message || "Formazioni ufficiali non ancora disponibili"
        );
      }

      const teams = Array.isArray(lineupData.teams)
        ? lineupData.teams
        : [];

      const lecceTeam = teams.find(team =>
        String(team.name || "").toLowerCase().includes("lecce")
      );

      const totalPlayers = teams.reduce((total, team) => {
        return total +
          (Array.isArray(team.startXI) ? team.startXI.length : 0);
      }, 0);

      if (!teams.length || !lecceTeam || !totalPlayers) {
        throw new Error("Formazioni ufficiali non ancora disponibili");
      }

      if (pitch) {
        pitch.innerHTML = teams.map(renderTeamLineup).join("");
      }

      if (status) status.textContent = "UFFICIALI";

      if (title) {
        title.textContent = "Formazioni " +
          (lineupData.fixture?.home || "Lecce") +
          " - " +
          (lineupData.fixture?.away || "");
      }

      if (note) {
        note.textContent =
          "Fonte: GOAL API · Aggiornamento automatico.";
      }

      console.log("Formazioni ufficiali caricate.");

    } catch (error) {
      if (status) status.textContent = "IN ATTESA";

      if (pitch) {
        pitch.innerHTML = `
          <p class="formation-message">
            ${safe(lineupData?.message ||
              "Le formazioni ufficiali non sono ancora disponibili.")}
          </p>
        `;
      }

      if (note) {
        note.textContent =
          "Le formazioni saranno mostrate quando saranno pubblicate ufficialmente.";
      }

      console.log("Formazioni:", error.message);
    }
  }

  // ANALISI TATTICA - PITCHAPI

  function findStat(stats, key) {
    const periods = stats?.periods || [];
    const all = periods.find(period => period.period === "All");

    if (!all) return null;

    for (const group of all.groups || []) {
      const item = (group.items || []).find(
        item => item.key === key
      );

      if (item) return item;
    }

    return null;
  }

  function findAdvancedTeam(advanced, name) {
    return (advanced?.teams || []).find(
      item =>
        item.team?.name?.toLowerCase() === name.toLowerCase()
    );
  }

  async function loadTacticalAnalysis() {
    try {
      const data = await getJSON(STATS_URL);

      if (data.status !== "available") {
        throw new Error(
          data.message || "Statistiche non disponibili"
        );
      }

      const fixture = data.fixture;
      const stats = data.stats;
      const advanced = data.advanced;

      if (
        !fixture?.home_team?.name ||
        !fixture?.away_team?.name ||
        !stats?.periods
      ) {
        throw new Error("Formato statistiche non valido");
      }

      const homeName = fixture.home_team.name;
      const awayName = fixture.away_team.name;

      const lecceHome = homeName.toLowerCase() === "lecce";

      if (!lecceHome && awayName.toLowerCase() !== "lecce") {
        throw new Error("La partita trovata non riguarda il Lecce");
      }

      const lecceName = lecceHome ? homeName : awayName;
      const opponent = lecceHome ? awayName : homeName;
      const side = lecceHome ? "home" : "away";

      const lecceAdvanced = findAdvancedTeam(
        advanced,
        lecceName
      );

      const passing = lecceAdvanced?.passing;
      const defense = lecceAdvanced?.defending;
      const territory = lecceAdvanced?.territory;

      function value(key) {
        const item = findStat(stats, key);
        return item ? item[side] : "N/D";
      }

      const possession = value("BallPossesion");
      const shots = value("total_shots");
      const shotsOnTarget = value("ShotsOnTarget");
      const passes = value("accurate_passes");
      const corners = value("corners");
      const xg = value("expected_goals");

      setText(
        "analysisDefense",
        defense
          ? `Interventi difensivi: ${defense.defensive_actions ?? "N/D"}. Intercetti: ${defense.interceptions ?? "N/D"}. Contrasti: ${defense.tackles ?? "N/D"}. PPDA: ${defense.ppda ?? "N/D"}.`
          : `Intercetti: ${value("interceptions")}. Contrasti: ${value("matchstats.headers.tackles")}.`
      );

      setText(
        "analysisMidfield",
        passing && territory
          ? `Precisione passaggi: ${passing.pass_accuracy ?? "N/D"}%. Passaggi progressivi: ${passing.progressive_passes ?? "N/D"}. Possesso: ${possession}%. Ingressi nel terzo finale: ${territory.final_third_entries ?? "N/D"}.`
          : `Possesso palla: ${possession}%. Passaggi riusciti: ${passes}.`
      );

      setText(
        "analysisAttack",
        `Tiri totali: ${shots}. Tiri in porta: ${shotsOnTarget}. xG: ${xg}. Corner: ${corners}.`
      );

      setText(
        "analysisStatistics",
        `${lecceName} ${fixture.score_home ?? "?"} - ${fixture.score_away ?? "?"} ${opponent}. Possesso: ${possession}%. Tiri: ${shots}. xG: ${xg}.`
      );

      setText(
        "tacticalAnalysisNote",
        `Fonte: PitchAPI · ${formatDate(fixture.date)} · ${lecceName} contro ${opponent}. Dati della partita.`
      );

      console.log("Analisi tattica caricata:", fixture, data);

    } catch (error) {
      console.error("Errore analisi tattica:", error);

      setText(
        "tacticalAnalysisNote",
        "Statistiche momentaneamente non disponibili. Riproveremo al prossimo aggiornamento."
      );
    }
  }

  // AVVIO

  loadNews();
  loadMatches();
  loadLineup();
  loadTacticalAnalysis();
  loadMarket();
  // AGGIORNAMENTI PERIODICI

  setInterval(loadNews, 5 * 60 * 1000);
  setInterval(loadMatches, 10 * 60 * 1000);
  setInterval(loadLineup, 15 * 60 * 1000);
  setInterval(loadTacticalAnalysis, 30 * 60 * 1000);
  setInterval(loadMarket, 10 * 60 * 1000);
});
