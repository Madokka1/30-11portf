(() => {
  const root = document.querySelector("[data-case-scroll]");
  const links = Array.from(document.querySelectorAll(".case-nav__link"));
  if (!root || !links.length) return;

  const sections = links
    .map((link) => {
      const id = link.getAttribute("href")?.slice(1);
      const el = id ? document.getElementById(id) : null;
      return el ? { link, el } : null;
    })
    .filter(Boolean);

  const setActive = (id) => {
    links.forEach((link) => {
      const active = link.getAttribute("href") === `#${id}`;
      link.classList.toggle("is-active", active);
      if (active) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    });
  };

  const updateActive = () => {
    if (!sections.length) return;
    const rootTop = root.getBoundingClientRect().top;
    const marker = 120;
    let current = sections[0];

    sections.forEach((section) => {
      if (section.el.getBoundingClientRect().top - rootTop <= marker) {
        current = section;
      }
    });

    const canScroll = root.scrollHeight > root.clientHeight + 4;
    const atBottom = canScroll && root.scrollTop + root.clientHeight >= root.scrollHeight - 4;
    if (atBottom) current = sections[sections.length - 1];

    setActive(current.el.id);
  };

  root.addEventListener("scroll", updateActive, { passive: true });
  window.addEventListener("resize", updateActive);
  updateActive();

  links.forEach((link) => {
    link.addEventListener("click", (event) => {
      const id = link.getAttribute("href")?.slice(1);
      const target = id ? document.getElementById(id) : null;
      if (!target) return;
      event.preventDefault();
      const top = target.getBoundingClientRect().top - root.getBoundingClientRect().top + root.scrollTop;
      root.scrollTo({ top, behavior: "smooth" });
      setActive(id);
    });
  });
})();

(() => {
  const root = document.querySelector("[data-case-scroll]");
  if (!root || !document.body.classList.contains("case-page")) return;

  const button = document.createElement("button");
  button.type = "button";
  button.className = "case-to-top";
  button.setAttribute("aria-label", document.documentElement.lang === "en" ? "Back to top" : "Наверх");
  button.innerHTML = '<span class="case-to-top__arrow" aria-hidden="true">↑</span>';
  button.hidden = true;
  document.body.appendChild(button);

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  const bottomBlocks = [
    document.querySelector(".case-pager"),
    document.querySelector(".case-bottom-contacts"),
  ].filter(Boolean);

  const overlapsPager = () => {
    const buttonRect = button.getBoundingClientRect();
    return bottomBlocks.some((block) => {
      if (getComputedStyle(block).display === "none") return false;
      const rect = block.getBoundingClientRect();
      if (!rect.width || !rect.height) return false;
      return (
        buttonRect.left < rect.right &&
        buttonRect.right > rect.left &&
        buttonRect.top < rect.bottom &&
        buttonRect.bottom > rect.top
      );
    });
  };

  const update = () => {
    const scrolled = root.scrollTop > 280 || window.scrollY > 280;
    button.hidden = false;
    button.classList.remove("is-covered");
    const covered = scrolled && overlapsPager();
    const visible = scrolled && !covered;
    button.hidden = !scrolled;
    button.classList.toggle("is-covered", covered);
    button.classList.toggle("is-visible", visible);
    button.setAttribute("aria-hidden", visible ? "false" : "true");
    button.tabIndex = visible ? 0 : -1;
  };

  button.addEventListener("click", () => {
    const behavior = reduceMotion.matches ? "auto" : "smooth";
    root.scrollTo({ top: 0, behavior });
    window.scrollTo({ top: 0, behavior });
  });

  root.addEventListener("scroll", update, { passive: true });
  window.addEventListener("scroll", update, { passive: true });
  window.addEventListener("resize", update);
  update();
})();

(() => {
  const root = document.querySelector("[data-case-scroll]");
  if (!root || !document.body.classList.contains("case-page")) return;

  const canScrollVertically = (element, delta) => {
    if (!element || element.scrollHeight <= element.clientHeight + 1) return false;
    const style = getComputedStyle(element);
    if (!/(auto|scroll)/.test(style.overflowY)) return false;
    if (delta < 0) return element.scrollTop > 0;
    return element.scrollTop + element.clientHeight < element.scrollHeight - 1;
  };

  const wheelDelta = (event) => {
    let delta = event.deltaY;
    if (event.deltaMode === 1) delta *= 16;
    if (event.deltaMode === 2) delta *= root.clientHeight;
    return delta;
  };

  document.addEventListener(
    "wheel",
    (event) => {
      if (event.ctrlKey || event.defaultPrevented) return;
      if (!(event.target instanceof Node) || root.contains(event.target)) return;
      if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;

      const delta = wheelDelta(event);
      if (!delta) return;

      const nav = event.target instanceof Element ? event.target.closest(".case-nav") : null;
      if (nav && canScrollVertically(nav, delta)) return;

      event.preventDefault();
      root.scrollBy({ top: delta, behavior: "instant" });
    },
    { passive: false }
  );

  let touchY = null;
  let touchX = null;
  let touchTarget = null;

  document.addEventListener(
    "touchstart",
    (event) => {
      if (event.touches.length !== 1 || root.contains(event.target)) {
        touchY = null;
        return;
      }
      touchY = event.touches[0].clientY;
      touchX = event.touches[0].clientX;
      touchTarget = event.target;
    },
    { passive: true }
  );

  document.addEventListener(
    "touchmove",
    (event) => {
      if (touchY === null || event.touches.length !== 1) return;
      const y = event.touches[0].clientY;
      const x = event.touches[0].clientX;
      const delta = touchY - y;
      if (Math.abs(x - touchX) > Math.abs(delta)) {
        touchX = x;
        touchY = y;
        return;
      }

      const nav = touchTarget instanceof Element ? touchTarget.closest(".case-nav") : null;
      if (nav && canScrollVertically(nav, delta)) return;

      const horizontalNav = nav && nav.scrollWidth > nav.clientWidth + 1;
      if (horizontalNav && Math.abs(x - touchX) > Math.abs(delta)) return;

      event.preventDefault();
      root.scrollBy({ top: delta, behavior: "instant" });
      touchY = y;
      touchX = x;
    },
    { passive: false }
  );

  const endTouch = () => {
    touchY = null;
    touchX = null;
    touchTarget = null;
  };
  document.addEventListener("touchend", endTouch, { passive: true });
  document.addEventListener("touchcancel", endTouch, { passive: true });
})();

(() => {
  document.querySelectorAll("[data-lang-switch]").forEach((link) => {
    link.addEventListener("click", () => {
      if (!location.hash) return;
      const url = new URL(link.href, location.href);
      url.hash = location.hash;
      link.href = url.href;
    });
  });
})();
