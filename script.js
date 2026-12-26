/* =================================
   LECCE NEWS - JAVASCRIPT
================================= */

document.addEventListener("DOMContentLoaded", () => {

  // DATA ITALIANA
  const todayElement = document.getElementById("today");

  if (todayElement) {
    todayElement.textContent = new Date().toLocaleDateString(
      "it-IT",
      {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric"
      }
    );
  }

  // ANNO AUTOMATICO
  const yearElement = document.getElementById("year");

  if (yearElement) {
    yearElement.textContent = new Date().getFullYear();
  }

  // MENU MOBILE
  const menuToggle = document.getElementById("menuToggle");
  const mainNav = document.getElementById("mainNav");

  if (menuToggle && mainNav) {

    menuToggle.addEventListener("click", () => {
      const isOpen = mainNav.classList.toggle("open");

      menuToggle.setAttribute("aria-expanded", String(isOpen));
      menuToggle.setAttribute(
        "aria-label",
        isOpen ? "Chiudi menu" : "Apri menu"
      );
    });

    mainNav.querySelectorAll("a").forEach(link => {
      link.addEventListener("click", () => {
        mainNav.classList.remove("open");
        menuToggle.setAttribute("aria-expanded", "false");
        menuToggle.setAttribute("aria-label", "Apri menu");
      });
    });

    document.addEventListener("click", event => {
      if (
        !mainNav.contains(event.target) &&
        !menuToggle.contains(event.target)
      ) {
        mainNav.classList.remove("open");
        menuToggle.setAttribute("aria-expanded", "false");
      }
    });
  }

  // FILTRO NOTIZIE
  const filterButtons = document.querySelectorAll(".filter-btn");
  const newsCards = document.querySelectorAll(".news-card");
  const emptyNews = document.getElementById("emptyNews");

  function filterNews(category) {

    let visibleCount = 0;

    const now = new Date();
    const today = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate()
    );

    const fiveDaysAgo = new Date(today);
    fiveDaysAgo.setDate(today.getDate() - 4);

    newsCards.forEach(card => {

      const cardCategory = card.dataset.category;
      const dateValue = card.dataset.date;

      const cardDate = new Date(dateValue + "T00:00:00");

      const validDate =
        dateValue &&
        !Number.isNaN(cardDate.getTime()) &&
        cardDate >= fiveDaysAgo &&
        cardDate <= today;

      const validCategory =
        category === "all" ||
        cardCategory === category;

      const visible = validDate && validCategory;

      card.hidden = !visible;

      if (visible) {
        visibleCount++;
      }
    });

    if (emptyNews) {
      emptyNews.hidden = visibleCount !== 0;
    }
  }

  filterButtons.forEach(button => {

    button.addEventListener("click", () => {

      filterButtons.forEach(item => {
        item.classList.remove("active");
      });

      button.classList.add("active");

      filterNews(button.dataset.filter);
    });

  });

  // VISUALIZZA LE NOTIZIE RECENTI ALL'APERTURA
  filterNews("all");

});
