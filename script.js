
/* =========================================
   LECCE NEWS - CONTENUTI DINAMICI
   Notizie, risultati, calendario e formazioni
========================================= */

document.addEventListener("DOMContentLoaded", () => {
  const $ = (id) => document.getElementById(id);

  // DATA E ANNO
  if ($("today")) {
    $("today").textContent = new Date().toLocaleDateString("it-IT", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric"
    });
  }

  if ($("year")) {
    $("year").textContent = new Date().getFullYear();
  }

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

  // CONFIGURAZIONE FONTI
  const NEWS_RSS =
    "https://news.google.com/rss/search?q=Lecce+calcio&hl=it&gl=IT&ceid=IT:it";

  const MATCHES_API =
    "https://site.api.espn.com/apis/site/v2/sports/soccer/ita.1/teams/113/schedule";

  const SUMMARY_API =
    "https://site.api.espn.com/apis/site/v2/sports/soccer/ita.1/summary?event=";

  // PROTEZIONE TESTI HTML
  function safe(value = "") {
    return String(value).replace(/[&<>"']/g, char => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    }[char]));
  }

  function formatDate(value) {
    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      return "Data da confermare";
    }

    return date.toLocaleString("it-IT", {
      day: "2-digit",
      month: "long",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    });
  }

  async function getData(url) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12000);

    try {
      const response = await fetch(url, {
        signal: controller.signal,
        cache: "no-store"
      });

      if (!response.ok) {
        throw new Error("Errore HTTP " + response.status);
      }

      return response;
    } finally {
      clearTimeout(timeout);
    }
  }

  // =========================================
  // NOTIZIE
  // =========================================

  async function loadNews() {
    const grid = $("newsGrid");
    if (!grid) return;

    try {
      const url =
        "https://api.allorigins.win/raw?url=" +
        encodeURIComponent(NEWS_RSS);

      const response = await getData(url);
      const xml = new DOMParser().parseFromString(
        await response.text(),
        "text/xml"
      );

      const items = [...xml.querySelectorAll("item")]
        .filter(item =>
          /lecce/i.test(item.querySelector("title")?.textContent || "")
        )
        .slice(0, 9);

      if (!items.length) {
        throw new Error("Nessuna notizia disponibile");
      }

      grid.innerHTML = items.map(item => {
        const title =
          item.querySelector("title")?.textContent || "Notizia Lecce";

        const link =
          item.querySelector("link")?.textContent || "";

        const date =
          item.querySelector("pubDate")?.textContent || "";

        const source =
          item.querySelector("source")?.textContent || "Fonte esterna";

        return `
          <article class="news-card">
            <div class="news-image news-image-placeholder">
              <span class="image-category">ULTIME NEWS</span>
            </div>

            <div class="news-body">
              <span class="news-date">
                ${safe(date ? formatDate(date) : "Aggiornamento recente")}
              </span>

              <h3>${safe(title)}</h3>

              <p>
                Leggi la notizia completa sulla testata che l'ha pubblicata.
              </p>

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

    } catch (error) {
      grid.innerHTML = `
        <p class="data-note">
          Notizie momentaneamente non disponibili.
          Consulta anche
          <a href="https://www.uslecce.it/"
             target="_blank"
             rel="noopener">
             il sito ufficiale del Lecce
          </a>.
        </p>
      `;

      console.warn("Errore notizie:", error);
    }
  }

  // =========================================
  // PARTITE E RISULTATI
  // =========================================

  function getEvents(data) {
    return Array.isArray(data.events) ? data.events : [];
  }

  function getMatch(event) {
    const competition = event.competitions?.[0] || {};
    const teams = competition.competitors || [];

    const home = teams.find(t => t.homeAway === "home") || {};
    const away = teams.find(t => t.homeAway === "away") || {};

    const status =
      competition.status?.type ||
      event.status?.type ||
      {};

    return {
      id: event.id,
      date: event.date || competition.date,
      home: home.team?.displayName || "Squadra",
      away: away.team?.displayName || "Squadra",
      homeScore: home.score,
      awayScore: away.score,
      status:
        status.shortDetail ||
        status.detail ||
        "Da giocare",
      completed: status.completed === true ||
        status.state === "post"
    };
  }

  function matchHTML(match) {
    const score =
      match.homeScore != null && match.awayScore != null
        ? `${safe(match.homeScore)} - ${safe(match.awayScore)}`
        : "VS";

    return `
      <article class="match-row match-entry">

        <div class="match-date">
          ${safe(formatDate(match.date))}
        </div>

        <div class="match-team">
          <strong>${safe(match.home)}</strong>
        </div>

        <div class="match-score">${score}</div>

        <div class="match-team">
          <strong>${safe(match.away)}</strong>
        </div>

        <div class="match-status">
          ${safe(match.status)}
        </div>

        <button class="match-lineup-btn"
                data-event="${safe(match.id)}">
          FORMAZIONI
        </button>

      </article>
    `;
  }

  async function loadMatches() {
    const list = $("matchesList");
    if (!list) return;

    try {
      const response = await getData(MATCHES_API);
      const data = await response.json();

      const matches = getEvents(data)
        .map(getMatch)
        .filter(match => match.id && match.date);

      if (!matches.length) {
        throw new Error("Calendario non disponibile");
      }

      matches.sort((a, b) =>
        new Date(a.date) - new Date(b.date)
      );

      const now = Date.now();

      const past = matches
        .filter(match => new Date(match.date).getTime() <= now)
        .slice(-5)
        .reverse();

      const future = matches
        .filter(match => new Date(match.date).getTime() > now)
        .slice(0, 5);

      let html = "";

      if (past.length) {
        html += `
          <h3 class="match-group-title">
            ULTIMI RISULTATI
          </h3>
        `;

        html += past.map(matchHTML).join("");
      }

      if (future.length) {
        html += `
          <h3 class="match-group-title">
            PROSSIME PARTITE
          </h3>
        `;

        html += future.map(matchHTML).join("");
      }

      list.innerHTML = html ||
        "<p class='data-note'>Calendario non disponibile.</p>";

      list.querySelectorAll(".match-lineup-btn")
        .forEach(button => {
          button.addEventListener("click", () => {
            loadLineup(button.dataset.event);
          });
        });

    } catch (error) {
      list.innerHTML = `
        <p class="data-note">
          Calendario non raggiungibile.
          Consulta
          <a href="https://www.espn.com/soccer/team/fixtures/_/id/113/lecce"
             target="_blank"
             rel="noopener">
             il calendario del Lecce
          </a>.
        </p>
      `;

      console.warn("Errore calendario:", error);
    }
  }

  // =========================================
  // FORMAZIONI
  // =========================================

  async function loadLineup(eventId) {
    const title = $("formationTitle");
    const status = $("formationStatus");
    const pitch = $("formationPitch");
    const note = $("formationNote");

    if (title) title.textContent = "Formazioni della partita";
    if (status) status.textContent = "CARICAMENTO";

    if (pitch) {
      pitch.innerHTML =
        "<p class='formation-message'>Caricamento formazioni...</p>";
    }

    try {
      const response = await getData(
        SUMMARY_API + encodeURIComponent(eventId)
      );

      const data = await response.json();
      const teams = data.boxscore?.players || [];

      const html = teams.map(team => {
        const players = (team.statistics || [])
          .flatMap(stat => stat.athletes || [])
          .filter(player => player.starter);

        if (!players.length) return "";

        return `
          <div class="lineup-team">
            <h4>${safe(team.team?.displayName || "Squadra")}</h4>

            <ul>
              ${players.map(player => `
                <li>
                  <strong>
                    ${safe(player.athlete?.displayName || "Giocatore")}
                  </strong>

                  <span>
                    ${safe(player.position?.abbreviation || "")}
                  </span>
                </li>
              `).join("")}
            </ul>
          </div>
        `;
      }).join("");

      if (!html) {
        throw new Error("Formazioni non pubblicate");
      }

      if (pitch) pitch.innerHTML = html;
      if (status) status.textContent = "DISPONIBILI";

      if (note) {
        note.textContent =
          "Formazioni mostrate in base ai dati pubblicati dalla fonte.";
      }

    } catch (error) {
      if (status) status.textContent = "NON DISPONIBILI";

      if (pitch) {
        pitch.innerHTML = `
          <p class="formation-message">
            Le formazioni ufficiali non sono ancora disponibili
            per questa partita.
          </p>
        `;
      }

      if (note) {
        note.textContent =
          "Riprova quando saranno pubblicati i titolari.";
      }
    }

    $("formazioni")?.scrollIntoView({
      behavior: "smooth",
      block: "start"
    });
  }

  // AVVIO
  loadNews();
  loadMatches();

  // AGGIORNAMENTO AUTOMATICO
  setInterval(loadNews, 10 * 60 * 1000);
  setInterval(loadMatches, 5 * 60 * 1000);

});
