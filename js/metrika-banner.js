(() => {
  const key = "metrika-consent";
  const counterId = 115825826;

  const readChoice = () => {
    try {
      return localStorage.getItem(key);
    } catch (error) {
      return null;
    }
  };

  const saveChoice = (value) => {
    try {
      localStorage.setItem(key, value);
    } catch (error) {}
  };

  const loadMetrika = () => {
    if (window.__metrikaLoaded) return;
    window.__metrikaLoaded = true;

    (function (m, e, t, r, i, k, a) {
      m[i] =
        m[i] ||
        function () {
          (m[i].a = m[i].a || []).push(arguments);
        };
      m[i].l = 1 * new Date();
      for (var j = 0; j < document.scripts.length; j++) {
        if (document.scripts[j].src === r) return;
      }
      k = e.createElement(t);
      a = e.getElementsByTagName(t)[0];
      k.async = 1;
      k.src = r;
      a.parentNode.insertBefore(k, a);
    })(window, document, "script", "https://mc.yandex.ru/metrika/tag.js?id=" + counterId, "ym");

    ym(counterId, "init", {
      ssr: true,
      webvisor: true,
      clickmap: true,
      ecommerce: "dataLayer",
      referrer: document.referrer,
      url: location.href,
      accurateTrackBounce: true,
      trackLinks: true,
    });
  };

  const choice = readChoice();
  if (choice === "accepted") {
    loadMetrika();
    return;
  }
  if (choice === "declined") return;

  const en = document.documentElement.lang === "en";
  const banner = document.createElement("div");
  banner.className = "metrika-banner";
  banner.setAttribute("role", "dialog");
  banner.setAttribute("aria-labelledby", "metrika-banner-text");
  banner.innerHTML = en
    ? '<p id="metrika-banner-text">This site uses Yandex Metrica to see how visitors use the portfolio. You can accept or decline.</p><div class="metrika-banner__actions"><button class="metrika-banner__btn metrika-banner__btn--decline" type="button" data-metrika="declined">Decline</button><button class="metrika-banner__btn" type="button" data-metrika="accepted">Accept</button></div>'
    : '<p id="metrika-banner-text">На&nbsp;сайте используется Яндекс&nbsp;Метрика, чтобы понимать, как посетители пользуются портфолио. Можно принять или отклонить.</p><div class="metrika-banner__actions"><button class="metrika-banner__btn metrika-banner__btn--decline" type="button" data-metrika="declined">Отклонить</button><button class="metrika-banner__btn" type="button" data-metrika="accepted">Принять</button></div>';

  const syncOffset = () => {
    const height = Math.ceil(banner.getBoundingClientRect().height);
    document.documentElement.style.setProperty("--metrika-banner-offset", `${height + 16}px`);
  };

  const close = (value) => {
    saveChoice(value);
    if (value === "accepted") loadMetrika();
    banner.remove();
    document.body.classList.remove("has-metrika-banner");
    document.documentElement.style.removeProperty("--metrika-banner-offset");
    window.removeEventListener("resize", syncOffset);
  };

  document.body.appendChild(banner);
  document.body.classList.add("has-metrika-banner");
  syncOffset();
  window.addEventListener("resize", syncOffset);
  banner.querySelectorAll("[data-metrika]").forEach((button) => {
    button.addEventListener("click", () => close(button.getAttribute("data-metrika")));
  });
})();
