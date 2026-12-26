
/* =========================================
   LECCE NEWS - SISTEMA DINAMICO
   Notizie: Google News RSS tramite GitHub Actions
   Calendario: API Ninjas
   Formazioni ufficiali: GOAL API
   Statistiche tattiche: PitchAPI
   Marcatori e cronaca: PitchAPI
========================================== */

document.addEventListener("DOMContentLoaded", () => {
  const $ = id => document.getElementById(id);

  const NEWS_URL = "data/news-drafts.json";
  const MATCHES_URL = "data/lecce-matches.json";
  const LINEUP_URL = "data/lecce-lineup.json";
  const STATS_URL = "data/lecce-statistiche.json";
  const EVENTS_URL = "data/lecce-eventi.json";

  lascia tutte le notizie = [];
  lascia matchesData = null;
  lascia lineupData = null;
  lascia che eventsData = null;

  // FUNZIONI GENERALI

  funzione sicura(valore = "") {
    restituisci String(value).replace(/[&<>"']/g, char => ({
      "&": "&",
      "<": "<",
      ">": ">",
      '"': """,
      "'": "'"
    }[char]));
  }

  funzione asincrona getJSON(url) {
    const response = await fetch(url + "?t=" + Date.now(), {
      cache: "no-store"
    });

    se (!response.ok) {
      genera un nuovo errore("Errore HTTP " + response.status);
    }

    restituisce response.json();
  }

  funzione formatDate(dateValue, timeValue = "") {
    if (!dateValue) restituisce "Dati da confermare";

    Lascia la data;

    if (/^\d{4}-\d{2}-\d{2}$/.test(dateValue)) {
      const [anno, mese, giorno] = dateValue.split("-").map(Numero);
      data = nuovo Data(anno, mese - 1, giorno);
    } else {
      data = nuovo Data(valoredata);
    }

    if (Number.isNaN(date.getTime())) {
      restituisci "Data da confermare";
    }

    const formatted = date.toLocaleDateString("it-IT", {
      giorno: "2 cifre",
      mese: "lungo",
      anno: "numerico"
    });

    Valore di ritorno
      ? `${formattato} alle ore ${timeValue}`
      : formattato;
  }

  funzione impostaTesto(id, valore) {
    const element = $(id);
    se (elemento) elemento.testo = valore;
  }

  // DATA E ANNO

  setText("oggi", new Date().toLocaleDateString("it-IT", {
    giorno della settimana: "lungo",
    giorno: "numerico",
    mese: "lungo",
    anno: "numerico"
  }));

  setText("anno", new Date().getFullYear());

  // MENU MOBILE

  const menuToggle = $("menuToggle");
  const mainNav = $("mainNav");

  se (menuToggle && mainNav) {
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

  // NOTIFICA

  funzione getNewsCategory(item) {
    const testo = (
      (item.title || "") + " " + (item.description || "")
    ).toLowerCase();

    if (/mercato|trasferimento|acquisto|cessione|trattativa/.test(text)) {
      restituisci "mercato";
    }

    se (/società|presidente|dirigenti|club|dirigenza/.test(testo)) {
      restituisci "societa";
    }

    restituisci "quadra";
  }

  funzione renderNews(filter = "all") {
    const grid = $("newsGrid");
    const empty = $("emptyNews");

    se (!griglia) restituisci;

    const filtered = allNews.filter(item =>
      filtro === "tutto" || getNewsCategory(elemento) === filtro
    );

    se (!lunghezza filtrata) {
      grid.innerHTML = "";
      se (vuoto) vuoto.nascosto = falso;
      ritorno;
    }

    se (vuoto) vuoto.nascosto = vero;

    grid.innerHTML = filtered.slice(0, 12).map(item => {
      const titolo = oggetto.titolo || "NotiziaLecce";
      const description = item.description || "";
      const source = item.source || "Fonte esterna";
      const link = item.link || "#";
      const date = item.date || "";

      ritorno `
        <article class="news-card">
          <div class="news-image news-image-placeholder">
            <span class="image-category">ULTIME NOTIZIE</span>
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
        </articolo>
      `;
    }).join("");
  }

  funzione asincrona loadNews() {
    const grid = $("newsGrid");
    se (!griglia) restituisci;

    prova {
      const data = await getJSON(NEWS_URL);

      se (!Array.isArray(data.news)) {
        lanciare un nuovo Errore("Formato notizie non valido");
      }

      allNews = data.news
        .filter(item => item && item.title && item.link)
        .sort((a, b) =>
          nuovo Date(b.date || 0) - nuovo Date(a.date || 0)
        );

      renderNews(
        document.querySelector(".filter-btn.active")?.dataset.filter || "all"
      );

      console.log("Notizie caricate:", allNews.length);

    } catch (errore) {
      grid.innerHTML = `
        <p class="data-note">
          Notizie momentaneamente non disponibili.
          <a href="${NEWS_URL}" target="_blank">
            Apri il file delle notizie
          </a>
        </p>
      `;

      console.error("Notifica di errore:", errore);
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

  // =========================================
  // MARCATORI PITCHAPI - DIVISI PER SQUADRA
  // =========================================

  funzione getMatchScorers(match) {
    se (!eventsData || !Array.isArray(eventsData.matches)) {
      ritorno "";
    }

    const eventMatch = eventsData.matches.find(item =>
      item.date === match.date &&
      item.home?.toLowerCase() === match.home?.toLowerCase() &&
      item.away?.toLowerCase() === match.away?.toLowerCase()
    );

    se (!eventMatch || !Array.isArray(eventMatch.events)) {
      ritorno "";
    }

    const homeId = eventMatch.home_team_id;
    const awayId = eventMatch.away_team_id;

    se (!homeId || !awayId) {
      ritorno "";
    }

    const obiettivi = eventMatch.events.filter(evento =>
      event.event_type === "goal" && event.player?.name
    );

    se (!obiettivi.lunghezza) restituisci "";

    const homeGoals = obiettivi
      .filter(event => String(event.team_id) === String(homeId))
      .sort((a, b) => Number(a.minute || 0) - Number(b.minute || 0));

    const awayGoals = goals
      .filter(event => String(event.team_id) === String(awayId))
      .sort((a, b) => Number(a.minute || 0) - Number(b.minute || 0));

    funzione renderGoals(teamGoals) {
      if (!teamGoals.length) {
        restituisci `<span class="no-scorer">—</span>`;
      }

      restituisci teamGoals.map(obiettivo => {
        const minuto = obiettivo_minuto_aggiunto
          ? `${goal.minute}+${goal.minute_added}'`
          : `${goal.minute}'`;

        const extra = [
          goal.is_own_goal ? " (autogol)" : "",
          goal.is_penalty ? " (rigore)" : ""
        ].join("");

        ritorno `
          <span class="scorer-item">
            ${safe(goal.player.name)}
            <small>${safe(minute)}${safe(extra)}</small>
          </span>
        `;
      }).join("");
    }

    ritorno `
      <div class="match-scorers match-scorers-split">

        <div class="scorers-column scorers-home">
          <strong>${safe(eventMatch.home)}</strong>
          ${renderGoals(homeGoals)}
        </div>

        <div class="scorers-column scorers-away">
          <strong>${safe(eventMatch.away)}</strong>
          ${renderGoals(awayGoals)}
        </div>

      </div>
    `;
  }

  // CALENDARIO E RISULTATI API NINJAS

  funzione matchHTML(match, isNextMatch = false) {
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

    ritorno `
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
               </button>
            : ""
        }

      </articolo>
    `;
  }

  funzione asincrona loadMatches() {
    const list = $("matchesList");
    se (!lista) restituisci;

    prova {
      matchesData = attendi getJSON(URL_MATCHES);

      prova {
        eventsData = attendi getJSON(EVENTS_URL);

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

      lascia html = "";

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

          restituisce matchHTML(match, isNext);
        }).join("");
      }

      se (!html) {
        html = `
          <p class="data-note">
            Nessuna partita disponibile al momento.
          </p>
        `;
      }

      list.innerHTML = html;

      const note = $("matchesNote");

      se (nota) {
        note.textContent = matchesData.updatedAt
          ? "Ultimo aggiornamento: " +
            formatDate(matchesData.updatedAt)
          : "Calendario aggiornato automaticamente.";
      }

      const lineupButton = list.querySelector(".match-lineup-btn");

      se (lineupButton) {
        lineupButton.addEventListener("click", () => {
          loadLineup(true);
        });
      }

      console.log(
        "Calendario caricato:",
        lunghezza passata + lunghezza futura
      );

    } catch (errore) {
      list.innerHTML = `
        <p class="data-note">
          Calendario momentaneamente non disponibile.
          <a href="${MATCHES_URL}" target="_blank">
            Controlla i dati delle partite
          </a>
        </p>
      `;

      console.error("Errore calendario:", errore);
    }
  }

  // FORMAZIONI UFFICIALI GOAL API

  funzione renderTeamLineup(team) {
    const starters = Array.isArray(team.startXI)
      ? team.startXI
      : [];

    const sostituti = Array.isArray(squadra sostituti)
      ? team.substitutes
      : [];

    ritorno `
      <div class="lineup-team">

        <h4>${safe(team.name || "Squadra")}</h4>

        ${
          formazione del team
            ? `<p>Modulo: ${safe(team.formation)}</p>`
            : ""
        }

        ${
          team.coach
            ? `<p>Allenatore: ${safe(team.coach)}</p>`
            : ""
        }

        <h5>TITOLI</h5>

        ${
          starters.lunghezza
            ? `<ul>
                ${starters.map(player => `
                  <li>
                    <strong>${safe(player.number ?? "")}</strong>
                    ${safe(player.name || "Giocatore")}
                    <span>${safe(player.position || "")}</span>
                  </li>
                `).join("")}
              </ul>
            : "<p>Titolari non ancora pubblicati.</p>"
        }

        ${
          sostituisce la lunghezza
            ? `
              <h5>RISERVA</h5>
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

  funzione asincrona loadLineup(scrollToSection = false) {
    const titolo = $("TitoloFormazione");
    const status = $("formationStatus");
    const pitch = $("formationPitch");
    const note = $("Note formative");

    if (titolo) title.textContent = "Formazioni ufficiali Lecce";
    if (stato) status.textContent = "CARICAMENTO";

    se (tono) {
      pitch.innerHTML = `
        <p class="formation-message">
          Controllo delle formazioni ufficiali...
        </p>
      `;
    }

    se (scorri per la sezione) {
      $("formazioni")?.scrollIntoView({
        comportamento: "fluido",
        blocco: "inizio"
      });
    }

    prova {
      lineupData = attendi getJSON(LINEUP_URL);

      se (lineupData.status !== "available") {
        genera un nuovo errore(
          lineupData.messaggio || "Formazioni ufficiali non ancora disponibili"
        );
      }

      const teams = Array.isArray(lineupData.teams)
        ? lineupData.teams
        : [];

      const lecceTeam = teams.find(team =>
        String(team.name || "").toLowerCase().include("lecce")
      );

      const totalPlayers = teams.reduce((total, team) => {
        restituisci totale +
          (Array.isArray(team.startXI) ? team.startXI.length : 0);
      }, 0);

      se (!teams.length || !lecceTeam || !totalPlayers) {
        lanciare nuovo Errore("Formazioni ufficiali non ancora disponibili");
      }

      se (tono) {
        pitch.innerHTML = teams.map(renderTeamLineup).join("");
      }

      if (status) status.textContent = "UFFICIALI";

      se (titolo) {
        titolo.textContent = "Formazioni " +
          (lineupData.fixture?.home || "Lecce") +
          " - " +
          (lineupData.fixture?.away || "");
      }

      se (nota) {
        note.textContent =
          "Fonte: GOAL API · Aggiornamento automatico.";
      }

      console.log("Formazioni ufficiali caricate.");

    } catch (errore) {
      se (stato) stato.testoContenuto = "IN ATTESA";

      se (tono) {
        pitch.innerHTML = `
          <p class="formation-message">
            ${safe(lineupData?.message ||
              "Le formazioni ufficiali non sono ancora disponibili.")}
          </p>
        `;
      }

      se (nota) {
        note.textContent =
          "Le formazioni saranno mostrate quando saranno pubblicate ufficialmente.";
      }

      console.log("Formazioni:", messaggio di errore);
    }
  }

  // ANALISI TATTICA - PITCHAPI

  funzione findStat(stats, key) {
    const periodi = stats?.periods || [];
    const all = periods.find(period => period.period === "All");

    se (!tutti) restituiscono null;

    per (const gruppo di tutti i gruppi || []) {
      const item = (group.items || []).find(
        elemento => elemento.chiave === chiave
      );

      se (elemento) restituisci l'elemento;
    }

    restituisce null;
  }

  funzione trovaTeamAvanzato(avanzato, nome) {
    restituisci (avanzato?.teams || []).trova(
      elemento =>
        item.team?.name?.toLowerCase() === name.toLowerCase()
    );
  }

  funzione asincrona loadTacticalAnalysis() {
    prova {
      const data = await getJSON(STATS_URL);

      se (data.status !== "available") {
        genera un nuovo errore(
          dati.messaggio || "Statistiche non disponibili"
        );
      }

      const fixture = data.fixture;
      const stats = data.stats;
      const advanced = data.advanced;

      se (
        !fixture?.home_team?.name ||
        !fixture?.away_team?.name ||
        !stats?.periods
      ) {
        lancia un nuovo Errore("Formato statistiche non valido");
      }

      const homeName = fixture.home_team.name;
      const awayName = fixture.away_team.name;

      const lecceHome = homeName.toLowerCase() === "lecce";

      if (!lecceHome && awayName.toLowerCase() !== "lecce") {
        lanciare un nuovo Error("La partita trovata non riguarda il Lecce");
      }

      const lecceName = lecceHome ? homeName : awayName;
      const opponent = lecceHome ? awayName : homeName;
      const side = lecceHome ? "casa" : "fuori casa";

      const lecceAdvanced = findAdvancedTeam(
        avanzato,
        lecceName
      );

      const passing = lecceAdvanced?.passing;
      const defense = lecceAdvanced?.defending;
      const territory = lecceAdvanced?.territory;

      valore funzione(chiave) {
        const item = findStat(stats, key);
        restituisci l'elemento ? elemento[lato] : "N/D";
      }

      const possession = value("Possesso Palla");
      const shots = value("total_shots");
      const shotsOnTarget = value("ShotsOnTarget");
      const passes = value("passaggi_accurati");
      const angoli = valore("angoli");
      const xg = valore("obiettivi_previsti");

      setText(
        "analysisDefense",
        difesa
          ? `Interventi difensivi: ${defense.defensive_actions ?? "N/D"}. Intercetti: ${difesa.intercettazioni ?? "N/D"}. Contrasti: ${defense.tackles ?? "N/D"}. PPDA: ${difesa.ppda ?? "N/D"}.`
          : `Intercetti: ${value("interceptions")}. Contrasti: ${value("matchstats.headers.tackles")}.`
      );

      setText(
        "analysisMidfield",
        territorio di passaggio e
          ? `Precisione passaggi: ${passing.pass_accuracy ?? "N/D"}%. Passaggi progressivi: ${passing.progressive_passes ?? "N/D"}. Possesso: ${possesso}%. Ingressi nel terzo finale: ${territory.final_third_entries ?? "N/D"}.`
          : `Possesso palla: ${possesso}%. Passaggi riusciti: ${passes}.`
      );

      setText(
        "analysisAttack",
        `Tiri totali: ${shots}. Tiri in porta: ${shotsOnTarget}. xG: ${xg}. Corner: ${corners}.`
      );

      setText(
        "analisiStatistiche",
        `${lecceName} ${fixture.score_home ?? "?"} - ${fixture.score_away ?? "?"} ${opponent}. Possesso: ${possession}%. Tiri: ${shots}. xG: ${xg}.`
      );

      setText(
        "tacticalAnalysisNote",
        `Fonte: PitchAPI · ${formatDate(fixture.date)} · ${lecceName} contro ${opponent}. Dati della partita.`
      );

      console.log("Analisi tattica caricata:", fixture, data);

    } catch (errore) {
      console.error("Errore analisi tattica:", errore);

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

  // AGGIORNAMENTI PERIODICI

  setInterval(loadNews, 5 * 60 * 1000);
  setInterval(loadM
