(() => {
  const tabs = Array.from(document.querySelectorAll(".nav [data-tab]"));
  const workspace = document.getElementById("workspace");
  const panes = Array.from(document.querySelectorAll(".view-pane"));

  const activateTab = (key) => {
    if (!workspace || !tabs.length) return;

    tabs.forEach((tab) => {
      const active = tab.dataset.tab === key;
      tab.classList.toggle("is-active", active);
      tab.setAttribute("aria-selected", String(active));
      tab.tabIndex = active ? 0 : -1;
    });

    workspace.dataset.view = key;
    workspace.scrollTop = 0;
    window.scrollTo(0, 0);

    panes.forEach((pane) => {
      const active = pane.dataset.for === key;
      pane.classList.toggle("is-active", active);
      pane.setAttribute("aria-hidden", String(!active));
    });

    if (history.replaceState) {
      history.replaceState(null, "", key === "cases" ? location.pathname + location.search : `#${key}`);
    }
  };

  if (tabs.length && workspace) {
    tabs.forEach((tab) => {
      tab.addEventListener("click", () => activateTab(tab.dataset.tab));
    });

    document.querySelectorAll("[data-tab-link]").forEach((link) => {
      link.addEventListener("click", (event) => {
        const key = link.getAttribute("data-tab-link");
        if (!key) return;
        event.preventDefault();
        activateTab(key);
      });
    });

    document.querySelector(".nav")?.addEventListener("keydown", (event) => {
      const keys = ["ArrowLeft", "ArrowRight", "Home", "End"];
      if (!keys.includes(event.key)) return;

      event.preventDefault();
      const index = tabs.indexOf(document.activeElement);
      if (index < 0) return;

      let next = index;
      if (event.key === "ArrowRight") next = (index + 1) % tabs.length;
      if (event.key === "ArrowLeft") next = (index - 1 + tabs.length) % tabs.length;
      if (event.key === "Home") next = 0;
      if (event.key === "End") next = tabs.length - 1;

      tabs[next].focus();
      activateTab(tabs[next].dataset.tab);
    });

    const hash = location.hash.replace("#", "");
    if (hash === "exp" || hash === "about" || hash === "contact") {
      activateTab(hash === "contact" ? "about" : hash);
    } else {
      activateTab("cases");
    }
  }

  const casesView = document.querySelector(".cases-view");
  const viewButtons = Array.from(document.querySelectorAll("[data-cases-view]"));
  const casesScroll = document.querySelector("[data-cases-scroll]");

  const setCasesLayout = (layout) => {
    if (!casesView) return;
    casesView.dataset.casesLayout = layout;
    viewButtons.forEach((button) => {
      const active = button.dataset.casesView === layout;
      button.classList.toggle("is-active", active);
      button.setAttribute("aria-pressed", String(active));
    });
    if (casesScroll) {
      casesScroll.scrollTop = 0;
      casesScroll.classList.remove("is-dragging");
    }
    document.querySelectorAll(".case-tile").forEach((card) => {
      ["top", "left", "width", "height", "opacity", "zIndex", "transition"].forEach((prop) => {
        card.style[prop] = "";
      });
    });
    document.querySelectorAll(".case-tile").forEach((card) => {
      if (layout === "grid") {
        card.removeAttribute("aria-hidden");
        if (card.tagName === "A") card.removeAttribute("tabindex");
      }
    });
    if (layout === "stack" && typeof renderStack === "function") renderStack();
  };

  viewButtons.forEach((button) => {
    button.addEventListener("click", () => setCasesLayout(button.dataset.casesView));
  });

  const stack = document.querySelector(".case-stack");
  const cards = stack ? Array.from(stack.querySelectorAll(".case-tile")) : [];
  let active = 0;
  let locked = false;
  let wheelSum = 0;
  let wheelTimer = 0;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const isSlider = () => casesView && casesView.dataset.casesLayout === "stack";
  const mobileSliderQuery = window.matchMedia("(max-width: 900px)");
  const isHorizontalSlider = () => isSlider() && mobileSliderQuery.matches;

  const renderStack = (direction = 1, outgoing = -1) => {
    const total = cards.length;
    cards.forEach((card, index) => {
      let depth = (index - active + total) % total;
      if (direction > 0 && index === outgoing) {
        depth = -1;
      }
      card.dataset.depth = String(depth);
      card.style.setProperty("--depth", String(depth));
      if (mobileSliderQuery.matches) {
        card.removeAttribute("aria-hidden");
        card.removeAttribute("tabindex");
        return;
      }
      card.setAttribute("aria-hidden", String(depth !== 0 && depth !== 1 && depth !== 2));

      if (depth === 0) {
        card.removeAttribute("tabindex");
        if (card.tagName === "A") card.removeAttribute("aria-disabled");
      } else if (card.tagName === "A") {
        card.tabIndex = -1;
      }
    });
  };

  const goTo = (nextIndex, direction) => {
    if (!cards.length || !isSlider() || locked) return;
    const total = cards.length;
    const target = ((nextIndex % total) + total) % total;
    if (target === active) return;

    const outgoing = active;
    active = target;
    locked = true;

    if (direction < 0) {
      const incoming = cards[active];
      incoming.style.transition = "none";
      incoming.dataset.depth = "-1";
      void incoming.offsetWidth;
      incoming.style.transition = "";
    }

    renderStack(direction, direction > 0 ? outgoing : -1);

    window.setTimeout(() => {
      if (direction > 0) {
        const left = cards[outgoing];
        const totalCards = cards.length;
        const depth = (outgoing - active + totalCards) % totalCards;
        left.style.transition = "none";
        left.dataset.depth = String(depth);
        left.style.setProperty("--depth", String(depth));
        void left.offsetWidth;
        left.style.transition = "";
      }
      locked = false;
    }, reduceMotion ? 0 : 580);
  };

  const step = (direction) => goTo(active + direction, direction);

  if (casesScroll && cards.length) {
    renderStack();

    casesScroll.addEventListener(
      "wheel",
      (event) => {
        if (!isSlider() || mobileSliderQuery.matches) return;
        event.preventDefault();
        wheelSum += event.deltaY;
        window.clearTimeout(wheelTimer);
        wheelTimer = window.setTimeout(() => {
          wheelSum = 0;
        }, 180);
        if (locked || Math.abs(wheelSum) < 24) return;
        const direction = wheelSum > 0 ? 1 : -1;
        wheelSum = 0;
        step(direction);
      },
      { passive: false }
    );

    casesScroll.addEventListener("keydown", (event) => {
      if (!isSlider() || isHorizontalSlider()) return;
      if (event.key === "ArrowDown" || event.key === "ArrowRight" || event.key === "PageDown") {
        event.preventDefault();
        step(1);
      }
      if (event.key === "ArrowUp" || event.key === "ArrowLeft" || event.key === "PageUp") {
        event.preventDefault();
        step(-1);
      }
    });

    let dragged = false;
    let drag = null;
    const dragProps = ["top", "left", "width", "height", "opacity", "zIndex", "transition"];

    const depthGeometry = (depth) => {
      if (depth <= -1) {
        return { top: -280, left: 0, width: 100, height: 240, opacity: 0, z: 9 };
      }
      if (depth <= 0) {
        const t = depth + 1;
        return {
          top: -280 + (64 - -280) * t,
          left: 0,
          width: 100,
          height: 240 + (300 - 240) * t,
          opacity: t,
          z: 9 - t,
        };
      }
      if (depth <= 1) {
        return {
          top: 64 + (342 - 64) * depth,
          left: 1.855 * depth,
          width: 100 + (96.289 - 100) * depth,
          height: 300 + (231.095 - 300) * depth,
          opacity: 1,
          z: 8 - depth,
        };
      }
      if (depth <= 2) {
        const t = depth - 1;
        return {
          top: 342 + (551.095 - 342) * t,
          left: 1.855 + (5.566 - 1.855) * t,
          width: 96.289 + (88.868 - 96.289) * t,
          height: 231.095 + (213.284 - 231.095) * t,
          opacity: 1,
          z: 7 - t,
        };
      }
      if (depth <= 3) {
        const t = depth - 2;
        return {
          top: 551.095 + (742.378 - 551.095) * t,
          left: 5.566 + (0 - 5.566) * t,
          width: 88.868 + (100 - 88.868) * t,
          height: 213.284 + (240 - 213.284) * t,
          opacity: 1,
          z: 6 - t,
        };
      }
      return {
        top: 742.378 + (depth - 3) * 218,
        left: 0,
        width: 100,
        height: 240,
        opacity: Math.max(0, 1 - (depth - 3)),
        z: 8 - depth,
      };
    };

    const clearDragStyles = () => {
      cards.forEach((card) => {
        dragProps.forEach((prop) => {
          card.style[prop] = "";
        });
      });
      casesScroll.classList.remove("is-dragging");
    };

    const paintDrag = (progress) => {
      const total = cards.length;
      cards.forEach((card, index) => {
        let depth = (index - active + total) % total;
        if (depth === total - 1) depth = -1;

        const visualDepth = depth - progress;
        const shape = depthGeometry(visualDepth);
        card.style.transition = "none";
        card.style.top = `${shape.top}px`;
        card.style.left = `${shape.left}%`;
        card.style.width = `${shape.width}%`;
        card.style.height = `${shape.height}px`;
        card.style.opacity = String(shape.opacity);
        card.style.zIndex = String(Math.round(shape.z));
      });
    };

    const dragProgress = () => {
      if (!drag) return 0;
      const distance = drag.axis === "x" ? drag.x - drag.startX : drag.y - drag.startY;
      const span = drag.axis === "x" ? 220 : 260;
      return Math.max(-1, Math.min(1, -distance / span));
    };

    casesScroll.addEventListener("dragstart", (event) => {
      if (!isSlider()) return;
      event.preventDefault();
    });

    casesScroll.addEventListener("pointerdown", (event) => {
      if (!isSlider() || locked || isHorizontalSlider()) return;
      if (event.pointerType === "mouse" && event.button !== 0) return;
      dragged = false;
      drag = {
        id: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
        x: event.clientX,
        y: event.clientY,
        axis: null,
        moved: false,
        time: performance.now(),
        velocity: 0,
      };
    });

    casesScroll.addEventListener("pointermove", (event) => {
      if (!drag || event.pointerId !== drag.id || !isSlider()) return;
      const dx = event.clientX - drag.startX;
      const dy = event.clientY - drag.startY;

      if (!drag.moved) {
        const dragThreshold = event.pointerType === "touch" ? 14 : 12;
        if (Math.hypot(dx, dy) < dragThreshold) return;
        drag.moved = true;
        dragged = true;
        drag.axis = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
        casesScroll.classList.add("is-dragging");
        try {
          casesScroll.setPointerCapture(event.pointerId);
        } catch (_) {
          /* pointer capture is optional */
        }
      }

      const now = performance.now();
      const elapsed = Math.max(1, now - drag.time);
      const previous = drag.axis === "x" ? drag.x : drag.y;
      const current = drag.axis === "x" ? event.clientX : event.clientY;
      drag.velocity = (current - previous) / elapsed;
      drag.time = now;
      drag.x = event.clientX;
      drag.y = event.clientY;

      if (event.cancelable) event.preventDefault();
      paintDrag(dragProgress());
    });

    const finishDrag = (event, cancelled) => {
      if (!drag || (event && event.pointerId !== drag.id)) return;
      const current = drag;
      const progress = dragProgress();
      const moved = current.moved;
      drag = null;

      if (casesScroll.hasPointerCapture?.(current.id)) {
        casesScroll.releasePointerCapture(current.id);
      }

      if (!moved) return;

      const distance = current.axis === "x" ? current.x - current.startX : current.y - current.startY;
      const flickDirectionMatches = current.velocity === 0 || Math.sign(current.velocity) === Math.sign(distance);
      const flick =
        !cancelled &&
        Math.abs(distance) >= 48 &&
        Math.abs(current.velocity) > 0.55 &&
        flickDirectionMatches;
      const commit = !cancelled && isSlider() && (Math.abs(progress) >= 0.28 || flick);

      casesScroll.classList.remove("is-dragging");

      if (commit) {
        const direction = progress > 0 ? 1 : -1;
        step(direction);
      }

      requestAnimationFrame(() => {
        clearDragStyles();
      });

      window.setTimeout(() => {
        dragged = false;
      }, 350);
    };

    casesScroll.addEventListener("pointerup", (event) => finishDrag(event, false));
    casesScroll.addEventListener("pointercancel", (event) => finishDrag(event, true));
    window.addEventListener("pointerup", (event) => finishDrag(event, false));
    window.addEventListener("pointercancel", (event) => finishDrag(event, true));
    window.addEventListener("blur", () => {
      if (drag) finishDrag(null, true);
    });

    casesScroll.addEventListener(
      "click",
      (event) => {
        if (!isSlider() || !dragged) return;
        event.preventDefault();
        event.stopPropagation();
        dragged = false;
      },
      true
    );

    const syncHorizontalActive = () => {
      if (!isHorizontalSlider()) return;
      const left = casesScroll.scrollLeft;
      let closest = 0;
      let distance = Infinity;
      cards.forEach((card, index) => {
        const offset = Math.abs(card.offsetLeft - cards[0].offsetLeft - left);
        if (offset < distance) {
          distance = offset;
          closest = index;
        }
      });
      active = closest;
    };

    casesScroll.addEventListener("scroll", syncHorizontalActive, { passive: true });

    const onMobileSliderChange = () => {
      clearDragStyles();
      if (casesScroll) casesScroll.scrollLeft = 0;
      active = 0;
      renderStack();
    };
    if (mobileSliderQuery.addEventListener) {
      mobileSliderQuery.addEventListener("change", onMobileSliderChange);
    }

    casesScroll.addEventListener("keydown", (event) => {
      if (!isHorizontalSlider()) return;
      if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
      event.preventDefault();
      const direction = event.key === "ArrowRight" ? 1 : -1;
      const next = Math.max(0, Math.min(cards.length - 1, active + direction));
      const target = cards[next];
      casesScroll.scrollTo({
        left: target.offsetLeft - cards[0].offsetLeft,
        behavior: reduceMotion ? "auto" : "smooth",
      });
    });

    cards.forEach((card, index) => {
      card.draggable = false;
      card.addEventListener("click", (event) => {
        if (!isSlider() || isHorizontalSlider()) return;
        if (dragged) {
          event.preventDefault();
          dragged = false;
          return;
        }
        if (index === active) return;
        event.preventDefault();
        const total = cards.length;
        const forward = (index - active + total) % total;
        const backward = (active - index + total) % total;
        goTo(index, forward <= backward ? 1 : -1);
      });
    });
  }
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
