// Telefoni e tablet: niente animazioni legate allo scroll
const isTouchOrSmall = window.matchMedia("(max-width: 860px), (pointer: coarse)").matches;

function initPreloader() {
  const preloader = document.getElementById("preloader");
  if (!preloader) return;

  document.body.classList.add("is-loading");

  const duration = 1400;
  const start = performance.now();

  function tick(now) {
    const progress = Math.min((now - start) / duration, 1);
    preloader.style.setProperty("--progress", progress);

    if (progress < 1) {
      requestAnimationFrame(tick);
    } else {
      preloader.classList.add("is-done");
      document.body.classList.remove("is-loading");
      setTimeout(() => preloader.remove(), 1500);
    }
  }

  requestAnimationFrame(tick);
}

function initHeroDepth() {
  const stage = document.querySelector(".hero__stage");
  if (!stage || isTouchOrSmall) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  let ticking = false;

  function update() {
    const progress = Math.min(1, Math.max(0, window.scrollY / stage.offsetHeight));
    stage.style.setProperty("--p", progress.toFixed(4));
    ticking = false;
  }

  window.addEventListener("scroll", () => {
    if (!ticking) {
      requestAnimationFrame(update);
      ticking = true;
    }
  }, { passive: true });
  update();

  if (window.matchMedia("(pointer: coarse)").matches) return;

  // al massimo un aggiornamento per fotogramma
  let mx = 0;
  let mxQueued = false;
  stage.addEventListener("mousemove", (e) => {
    mx = (e.clientX / window.innerWidth - 0.5) * 2;
    if (mxQueued) return;
    mxQueued = true;
    requestAnimationFrame(() => {
      stage.style.setProperty("--mx", mx.toFixed(3));
      mxQueued = false;
    });
  });
}

function initQuoteParallax() {
  const img = document.getElementById("quoteBg");
  if (!img || isTouchOrSmall) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const section = img.closest(".quote");
  let ticking = false;

  function update() {
    const rect = section.getBoundingClientRect();
    const vh = window.innerHeight;
    if (rect.bottom > 0 && rect.top < vh) {
      const progress = (vh - rect.top) / (vh + rect.height);
      img.style.transform = `translate3d(0, ${((progress - 0.5) * 18).toFixed(2)}%, 0)`;
    }
    ticking = false;
  }

  window.addEventListener("scroll", () => {
    if (!ticking) {
      requestAnimationFrame(update);
      ticking = true;
    }
  }, { passive: true });
  update();
}

function initCustomCursor() {
  const cursor = document.getElementById("cursor");
  const caret = document.getElementById("cursorCaret");
  if (!cursor || !caret) return;

  if (window.matchMedia("(pointer: coarse)").matches) return;

  window.addEventListener("mousemove", (e) => {
    caret.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0)`;
  });

  function isOverText(range, x, y) {
    if (!range) return false;
    const rects = range.getClientRects();
    for (let i = 0; i < rects.length; i++) {
      const r = rects[i];
      if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) return true;
    }
    return false;
  }

  function buildTextRange(el) {
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    let first = null;
    let last = null;
    let node;
    while ((node = walker.nextNode())) {
      if (!node.textContent.trim()) continue;
      if (!first) first = node;
      last = node;
    }
    if (!first) return null;

    const range = document.createRange();
    range.setStart(first, 0);
    range.setEnd(last, last.length);
    return range;
  }

  document.querySelectorAll('[data-cursor="text"]').forEach((el) => {
    let textRange = null;
    let isActive = false;

    el.addEventListener("mouseenter", () => {
      textRange = buildTextRange(el);
    });

    el.addEventListener("mousemove", (e) => {
      const overText = isOverText(textRange, e.clientX, e.clientY);

      if (overText && !isActive) {
        isActive = true;
        cursor.classList.add("is-text-hovering");
        const fontSize = parseFloat(getComputedStyle(el).fontSize);
        if (fontSize) caret.style.setProperty("--caret-size", `${fontSize}px`);
      } else if (!overText && isActive) {
        isActive = false;
        cursor.classList.remove("is-text-hovering");
      }

      if (overText) {
        const target = document.elementFromPoint(e.clientX, e.clientY) || el;
        caret.style.setProperty("--caret-color", getComputedStyle(target).color);
      }
    });

    el.addEventListener("mouseleave", () => {
      isActive = false;
      cursor.classList.remove("is-text-hovering");
    });
  });
}

function initCursorTrail() {
  if (window.matchMedia("(pointer: coarse)").matches) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const cursor = document.getElementById("cursor");
  const GRID_SIZE = 42;

  document.documentElement.style.setProperty("--grid-trail-size", `${GRID_SIZE}px`);

  let lastKey = null;

  // Quadratini creati una volta sola e riusati a giro, invece di crearli e cancellarli a ogni passo
  const pool = [];
  for (let i = 0; i < 32; i++) {
    const cell = document.createElement("span");
    cell.className = "cursor-trail-cell";
    cell.setAttribute("aria-hidden", "true");
    cell.style.opacity = "0";
    document.body.appendChild(cell);
    pool.push(cell);
  }
  let next = 0;

  window.addEventListener("mousemove", (e) => {
    if (cursor && cursor.classList.contains("is-text-hovering")) return;

    const cellX = Math.floor(e.clientX / GRID_SIZE) * GRID_SIZE;
    const cellY = Math.floor(e.clientY / GRID_SIZE) * GRID_SIZE;
    const key = cellX + "," + cellY;
    if (key === lastKey) return;
    lastKey = key;

    const cell = pool[next];
    next = (next + 1) % pool.length;
    cell.style.transition = "none";
    cell.style.opacity = "1";
    cell.style.transform = `translate3d(${cellX}px, ${cellY}px, 0) scale(1)`;

    void cell.offsetWidth;

    cell.style.transition = "";
    cell.style.opacity = "0";
    cell.style.transform = `translate3d(${cellX}px, ${cellY}px, 0) scale(0.7)`;
  });
}

function initScrollReveal() {
  const items = document.querySelectorAll(".reveal");
  if (!items.length) return;

  if (isTouchOrSmall || !("IntersectionObserver" in window)) {
    items.forEach((el) => el.classList.add("is-visible"));
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.15 }
  );

  items.forEach((el) => observer.observe(el));
}

function initFooterYear() {
  const yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = new Date().getFullYear();
}

function initHeaderScrollState() {
  const THRESHOLD = 40;

  function updateState() {
    document.body.classList.toggle("is-scrolled", window.scrollY > THRESHOLD);
  }

  window.addEventListener("scroll", updateState, { passive: true });
  updateState();
}

function initScrollText() {
  const container = document.getElementById("scrollText");
  if (!container) return;
  if (window.matchMedia("(max-width: 860px)").matches) return;

  const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT);
  const textNodes = [];
  let node;
  while ((node = walker.nextNode())) textNodes.push(node);

  const chars = [];

  textNodes.forEach((textNode) => {
    const fragment = document.createDocumentFragment();
    [...textNode.textContent].forEach((char) => {
      if (char === " ") {
        fragment.appendChild(document.createTextNode(" "));
      } else {
        const span = document.createElement("span");
        span.className = "scroll-text__char";
        span.textContent = char;
        fragment.appendChild(span);
        chars.push(span);
      }
    });
    textNode.parentNode.replaceChild(fragment, textNode);
  });

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    chars.forEach((c) => c.classList.add("is-typed"));
    return;
  }

  const START_VH = 1;
  const END_VH = 0.4;

  let ticking = false;

  function update() {
    const vh = window.innerHeight;
    const top = container.getBoundingClientRect().top;
    // Se il testo è già in vista al caricamento, la scrittura parte dal primo scroll.
    const start = Math.min(vh * START_VH, top + window.scrollY);
    const end = Math.min(vh * END_VH, start - 1);
    let progress = (start - top) / (start - end);
    progress = Math.min(1, Math.max(0, progress));

    const visibleCount = Math.round(progress * chars.length);
    chars.forEach((span, i) => {
      span.classList.toggle("is-typed", i < visibleCount);
    });
    ticking = false;
  }

  function onScroll() {
    if (!ticking) {
      requestAnimationFrame(update);
      ticking = true;
    }
  }

  window.addEventListener("scroll", onScroll, { passive: true });
  update();
}

function initGalleryLightbox() {
  const thumbs = document.querySelectorAll(".gallery-strip__img");
  const lightbox = document.getElementById("lightbox");
  const lightboxImg = document.getElementById("lightboxImg");
  const closeBtn = document.getElementById("lightboxClose");
  const prevBtn = document.getElementById("lightboxPrev");
  const nextBtn = document.getElementById("lightboxNext");
  if (!thumbs.length || !lightbox || !lightboxImg) return;

  let current = 0;

  function show(index) {
    current = (index + thumbs.length) % thumbs.length;
    lightboxImg.src = thumbs[current].src;
  }

  function open(index) {
    show(index);
    lightbox.classList.add("is-open");
    lightbox.setAttribute("aria-hidden", "false");
    document.body.classList.add("is-lightbox-open");
  }

  function close() {
    lightbox.classList.remove("is-open");
    lightbox.setAttribute("aria-hidden", "true");
    document.body.classList.remove("is-lightbox-open");
  }

  thumbs.forEach((img, i) => img.addEventListener("click", () => open(i)));
  if (closeBtn) closeBtn.addEventListener("click", close);
  if (prevBtn) prevBtn.addEventListener("click", () => show(current - 1));
  if (nextBtn) nextBtn.addEventListener("click", () => show(current + 1));

  lightbox.addEventListener("click", (e) => {
    if (e.target === lightbox) close();
  });

  window.addEventListener("keydown", (e) => {
    if (!lightbox.classList.contains("is-open")) return;
    if (e.key === "Escape") close();
    if (e.key === "ArrowRight") show(current + 1);
    if (e.key === "ArrowLeft") show(current - 1);
  });
}

// Carosello loghi: scorre da solo solo quando i loghi non entrano nella larghezza
function initLogosCarousel() {
  const carousel = document.querySelector(".logos-carousel");
  if (!carousel) return;
  const track = carousel.querySelector(".logos-carousel__track");
  const group = track && track.querySelector(".logos-carousel__group");
  if (!group) return;

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const SPEED = 40; // pixel al secondo
  let clone = null;
  let lastWidth = 0;

  function update() {
    lastWidth = carousel.clientWidth;
    carousel.classList.add("logos-carousel--static");
    carousel.classList.remove("logos-carousel--wrap");
    if (clone) { clone.remove(); clone = null; }

    if (group.scrollWidth <= carousel.clientWidth) return;
    if (reduceMotion) { carousel.classList.add("logos-carousel--wrap"); return; }

    clone = group.cloneNode(true);
    clone.setAttribute("aria-hidden", "true");
    track.appendChild(clone);
    track.style.animationDuration = `${(group.scrollWidth / SPEED).toFixed(1)}s`;
    carousel.classList.remove("logos-carousel--static");
  }

  let timer = null;
  window.addEventListener("resize", () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (carousel.clientWidth !== lastWidth) update();
    }, 150);
  });

  update();
  // ricalcola quando i loghi hanno finito di caricare
  group.querySelectorAll("img").forEach((img) => {
    if (!img.complete) img.addEventListener("load", update, { once: true });
  });
}

// Video YouTube: si carica (da youtube-nocookie.com) solo quando il visitatore clicca play
function initVideoFacades() {
  document.querySelectorAll(".project-video--facade[data-youtube-id]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const iframe = document.createElement("iframe");
      iframe.className = "project-video reveal is-visible";
      iframe.src = "https://www.youtube-nocookie.com/embed/" + encodeURIComponent(btn.dataset.youtubeId) + "?autoplay=1&rel=0";
      iframe.title = btn.dataset.title || "Video";
      iframe.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
      iframe.referrerPolicy = "strict-origin-when-cross-origin";
      iframe.allowFullscreen = true;
      btn.replaceWith(iframe);
      iframe.focus();
    });
  });
}

document.addEventListener("DOMContentLoaded", () => {
  initPreloader();
  initCustomCursor();
  initCursorTrail();
  initScrollReveal();
  initFooterYear();
  initHeaderScrollState();
  initScrollText();
  initGalleryLightbox();
  initHeroDepth();
  initQuoteParallax();
  initLogosCarousel();
  initVideoFacades();
});
