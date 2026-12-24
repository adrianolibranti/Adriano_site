// Telefoni e tablet: niente animazioni legate allo scroll
const isTouchOrSmall = window.matchMedia("(max-width: 860px), (pointer: coarse)").matches;

function initPreloader() {
  const preloader = document.getElementById("preloader");
  if (!preloader) return;

  document.body.classList.add("is-loading");

  // La barra dura almeno 1,4 s e aspetta la foto e i caratteri della prima schermata,
  // ma mai più di 4 s: con una connessione lenta si entra comunque.
  const duration = 1400;
  const MAX_WAIT = 4000;
  const start = performance.now();
  let ready = false;

  const waits = [];
  if (document.fonts) waits.push(document.fonts.ready);
  const figure = document.querySelector(".hero__figure");
  if (figure && !figure.complete) {
    waits.push(new Promise((r) => {
      figure.addEventListener("load", r, { once: true });
      figure.addEventListener("error", r, { once: true });
    }));
  }
  Promise.all(waits).then(() => { ready = true; });

  let shown = 0;
  function tick(now) {
    const elapsed = now - start;
    const timedOut = elapsed >= MAX_WAIT;
    // finché la prima schermata non è pronta la barra si ferma al 90%
    const target = Math.min(elapsed / duration, ready || timedOut ? 1 : 0.9);
    // la barra non torna mai indietro e, quando riparte, riparte morbida
    shown = Math.max(shown, Math.min(target, shown + 0.04));
    preloader.style.setProperty("--progress", shown);

    if (shown < 1) {
      requestAnimationFrame(tick);
    } else {
      preloader.classList.add("is-done");
      document.body.classList.remove("is-loading");
      setTimeout(() => preloader.remove(), 1500);
      document.dispatchEvent(new Event("preloader:done"));
    }
  }

  requestAnimationFrame(tick);
}

// Dopo l'ingresso il sito scarica in silenzio, poche alla volta, le immagini
// che si caricherebbero solo scorrendo: arrivando in fondo sono già pronte.
function initBackgroundPreload() {
  const conn = navigator.connection;
  if (conn && (conn.saveData || /(^|-)2g$/.test(conn.effectiveType || ""))) return;

  const queue = [...document.querySelectorAll('img[loading="lazy"]')];
  if (!queue.length) return;

  const PARALLEL = 3;
  function next() {
    const img = queue.shift();
    if (!img) return;
    if (img.complete && img.naturalWidth) { next(); return; }
    const done = () => {
      // decodificata ora, così non pesa mentre si scorre
      if (img.decode) img.decode().catch(() => {}).finally(next);
      else next();
    };
    img.addEventListener("load", done, { once: true });
    img.addEventListener("error", next, { once: true });
    img.loading = "eager";
  }
  function startQueue() {
    const go = () => { for (let i = 0; i < PARALLEL; i++) next(); };
    if ("requestIdleCallback" in window) requestIdleCallback(go, { timeout: 1500 });
    else setTimeout(go, 300);
  }

  // si parte quando la pagina ha finito di caricare e, in home, dopo la barra iniziale
  const afterLoad = new Promise((r) => {
    if (document.readyState === "complete") r();
    else window.addEventListener("load", r, { once: true });
  });
  const afterPreloader = document.getElementById("preloader")
    ? new Promise((r) => document.addEventListener("preloader:done", r, { once: true }))
    : Promise.resolve();
  Promise.all([afterLoad, afterPreloader]).then(startQueue);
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

  // STORIE e la foto scivolano verso la posizione del mouse invece di saltarci:
  // niente scatti quando il mouse entra da fuori finestra o scende dal menu
  let target = 0;
  let current = 0;
  let last = 0;
  let running = false;

  function glide(now) {
    const dt = last ? Math.min(now - last, 64) : 16;
    last = now;
    current += (target - current) * (1 - Math.exp(-dt / 180));
    if (Math.abs(target - current) < 0.001) current = target;
    stage.style.setProperty("--mx", current.toFixed(4));
    if (current !== target) {
      requestAnimationFrame(glide);
    } else {
      running = false;
    }
  }

  function moveTo(x) {
    target = x;
    if (running) return;
    running = true;
    last = 0;
    requestAnimationFrame(glide);
  }

  stage.addEventListener("mousemove", (e) => {
    moveTo((e.clientX / window.innerWidth - 0.5) * 2);
  });
  // mouse fuori dalla finestra: tornano dolcemente al centro
  document.documentElement.addEventListener("mouseleave", () => moveTo(0));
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
    caret.style.transform = `translate(${e.clientX}px, ${e.clientY}px)`;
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

  // Un solo controllo per tutte le scritte con cursore a I. Si rifà anche durante lo scroll,
  // perché il mouse fermo non manda eventi: così la I sparisce appena la scritta se ne va
  let currentEl = null;
  let textRange = null;
  let isActive = false;
  let lastX = -1;
  let lastY = -1;
  let queued = false;

  function check() {
    queued = false;
    const hit = lastX < 0 ? null : document.elementFromPoint(lastX, lastY);
    const el = hit ? hit.closest('[data-cursor="text"]') : null;

    if (el !== currentEl) {
      currentEl = el;
      textRange = el ? buildTextRange(el) : null;
    }

    const overText = !!el && isOverText(textRange, lastX, lastY);

    if (overText && !isActive) {
      isActive = true;
      cursor.classList.add("is-text-hovering");
      const fontSize = parseFloat(getComputedStyle(el).fontSize);
      if (fontSize) caret.style.setProperty("--caret-size", `${fontSize}px`);
    } else if (!overText && isActive) {
      isActive = false;
      cursor.classList.remove("is-text-hovering");
    }

    if (overText) caret.style.setProperty("--caret-color", getComputedStyle(hit).color);
  }

  function queue() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(check);
  }

  window.addEventListener("mousemove", (e) => {
    lastX = e.clientX;
    lastY = e.clientY;
    check(); // subito, così i quadratini sanno già se sei su una scritta
  });
  window.addEventListener("scroll", queue, { passive: true });
  document.documentElement.addEventListener("mouseleave", () => {
    lastX = -1;
    lastY = -1;
    queue();
  });

  initHeroCaret(cursor);
}

// STORIE: lo stesso cursore a I di "Parliamo del tuo prossimo progetto",
// ma dentro la scritta, così passa sotto la foto e non esce dalle lettere
function initHeroCaret(cursor) {
  const word = document.querySelector(".hero__word");
  const inner = document.querySelector(".hero__word-inner");
  const figure = document.querySelector(".hero__figure");
  const sizeRef = document.querySelector(".contact__title");
  if (!word || !inner) return;

  const heroCaret = document.createElement("span");
  heroCaret.className = "hero__caret";
  heroCaret.setAttribute("aria-hidden", "true");
  word.appendChild(heroCaret);

  function setSize() {
    const size = sizeRef ? parseFloat(getComputedStyle(sizeRef).fontSize) : 0;
    heroCaret.style.setProperty("--caret-size", `${size || 48}px`);
  }
  // Altezza vera delle lettere (dalla cima alla base), misurata sul font
  const range = document.createRange();
  range.selectNodeContents(inner);
  let glyph = null;
  function measure() {
    const cs = getComputedStyle(inner);
    const ctx = document.createElement("canvas").getContext("2d");
    ctx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    const m = ctx.measureText(inner.textContent.toUpperCase());
    if (!m.fontBoundingBoxAscent) { glyph = null; return; }
    glyph = { font: m.fontBoundingBoxAscent, top: m.actualBoundingBoxAscent, bottom: m.actualBoundingBoxDescent };
  }
  function lettersRect() {
    const box = inner.getBoundingClientRect();
    if (!glyph) return box;
    const scale = box.width / inner.offsetWidth || 1;
    const baseline = range.getBoundingClientRect().top + glyph.font * scale;
    return { left: box.left, right: box.right, top: baseline - glyph.top * scale, bottom: baseline + glyph.bottom * scale };
  }
  function setAll() { setSize(); measure(); }
  setAll();
  if (document.fonts) document.fonts.ready.then(setAll);
  window.addEventListener("resize", setAll);

  // Trasparenza della foto: sulle parti piene della foto si vede il cursore normale
  let alpha = null;
  function loadAlpha() {
    if (!figure || !figure.naturalWidth) return;
    try {
      const w = 240;
      const h = Math.round((figure.naturalHeight / figure.naturalWidth) * w);
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      ctx.drawImage(figure, 0, 0, w, h);
      alpha = { w, h, data: ctx.getImageData(0, 0, w, h).data };
    } catch (err) {
      alpha = null;
    }
  }
  if (figure) {
    if (figure.complete) loadAlpha();
    else figure.addEventListener("load", loadAlpha, { once: true });
  }
  function overFigure(x, y) {
    if (!alpha) return false;
    const r = figure.getBoundingClientRect();
    if (x < r.left || x > r.right || y < r.top || y > r.bottom) return false;
    const px = Math.floor(((x - r.left) / r.width) * alpha.w);
    const py = Math.floor(((y - r.top) / r.height) * alpha.h);
    return alpha.data[(py * alpha.w + px) * 4 + 3] > 40;
  }

  let x = -1;
  let y = -1;
  let queued = false;

  function update() {
    queued = false;
    const rect = lettersRect();
    const inside = x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom;
    const onPhoto = inside && overFigure(x, y);

    heroCaret.classList.toggle("is-on", inside);
    if (cursor) cursor.classList.toggle("is-on-hero-text", inside && !onPhoto);
    if (!inside) return;

    const box = word.getBoundingClientRect();
    const scale = box.width / word.offsetWidth || 1;
    heroCaret.style.transform = `translate3d(${(x - box.left) / scale}px, ${(y - box.top) / scale}px, 0)`;
  }

  function queue() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(update);
  }

  window.addEventListener("mousemove", (e) => {
    x = e.clientX;
    y = e.clientY;
    queue();
  });
  window.addEventListener("scroll", queue, { passive: true });
  document.documentElement.addEventListener("mouseleave", () => {
    x = -1;
    y = -1;
    queue();
  });
}

function initCursorTrail() {
  if (window.matchMedia("(pointer: coarse)").matches) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const cursor = document.getElementById("cursor");
  const GRID_SIZE = 42;
  const LIFETIME = 700;

  document.documentElement.style.setProperty("--grid-trail-size", `${GRID_SIZE}px`);

  let lastKey = null;

  window.addEventListener("mousemove", (e) => {
    if (cursor && (cursor.classList.contains("is-text-hovering") || cursor.classList.contains("is-on-hero-text"))) return;

    const cellX = Math.floor(e.clientX / GRID_SIZE) * GRID_SIZE;
    const cellY = Math.floor(e.clientY / GRID_SIZE) * GRID_SIZE;
    const key = cellX + "," + cellY;
    if (key === lastKey) return;
    lastKey = key;

    const cell = document.createElement("span");
    cell.className = "cursor-trail-cell";
    cell.style.transform = `translate(${cellX}px, ${cellY}px) scale(1)`;
    document.body.appendChild(cell);

    void cell.offsetWidth;

    cell.style.opacity = "0";
    cell.style.transform = `translate(${cellX}px, ${cellY}px) scale(0.7)`;

    setTimeout(() => cell.remove(), LIFETIME);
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
  // dopo una rotazione o un ridimensionamento le posizioni cambiano: si ricalcola subito
  window.addEventListener("resize", onScroll);
  update();
}

function initGalleryLightbox() {
  const thumbs = [...document.querySelectorAll(".gallery-strip__img")];
  const lightbox = document.getElementById("lightbox");
  const lightboxImg = document.getElementById("lightboxImg");
  const closeBtn = document.getElementById("lightboxClose");
  const prevBtn = document.getElementById("lightboxPrev");
  const nextBtn = document.getElementById("lightboxNext");
  if (!thumbs.length || !lightbox || !lightboxImg) return;

  const total = thumbs.length;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let current = 0;
  let lastFocus = null;
  let animating = false;

  const isOpen = () => lightbox.classList.contains("is-open");
  const wrap = (i) => (i + total) % total;

  function preload(i) {
    const img = new Image();
    img.src = thumbs[wrap(i)].src;
  }

  function render() {
    lightboxImg.src = thumbs[current].src;
    lightboxImg.alt = thumbs[current].alt || "";
    preload(current + 1);
    preload(current - 1);
  }

  function setImg(x, opacity, animated, y = 0) {
    lightboxImg.style.transition = animated ? "transform 0.26s var(--ease), opacity 0.26s ease" : "none";
    lightboxImg.style.transform = x || y ? `translate3d(${x}px, ${y}px, 0)` : "";
    lightboxImg.style.opacity = opacity;
  }

  // dir = +1 successiva, -1 precedente. La foto esce da un lato ed entra dall'altro
  function go(dir) {
    if (animating) return;
    if (reduceMotion || !isOpen()) {
      current = wrap(current + dir);
      render();
      return;
    }
    animating = true;
    const shift = Math.min(window.innerWidth * 0.35, 320);
    setImg(-dir * shift, 0, true);
    setTimeout(() => {
      current = wrap(current + dir);
      render();
      setImg(dir * shift, 0, false);
      void lightboxImg.offsetWidth;
      setImg(0, 1, true);
      setTimeout(() => { animating = false; }, 260);
    }, 200);
  }

  function open(index) {
    lastFocus = document.activeElement;
    current = wrap(index);
    render();
    setImg(0, 1, false);
    lightbox.classList.add("is-open");
    lightbox.setAttribute("aria-hidden", "false");
    document.body.classList.add("is-lightbox-open");
    if (closeBtn) closeBtn.focus({ preventScroll: true });
  }

  function close() {
    lightbox.classList.remove("is-open");
    lightbox.setAttribute("aria-hidden", "true");
    document.body.classList.remove("is-lightbox-open");
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }

  // le miniature si aprono anche da tastiera (Invio o Spazio)
  thumbs.forEach((img, i) => {
    img.setAttribute("tabindex", "0");
    img.setAttribute("role", "button");
    img.setAttribute("aria-label", `Apri la foto ${i + 1} di ${total}`);
    img.addEventListener("click", () => open(i));
    img.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        open(i);
      }
    });
  });

  if (closeBtn) closeBtn.addEventListener("click", close);
  if (prevBtn) prevBtn.addEventListener("click", () => go(-1));
  if (nextBtn) nextBtn.addEventListener("click", () => go(1));

  lightbox.addEventListener("click", (e) => {
    if (e.target === lightbox) close();
  });

  window.addEventListener("keydown", (e) => {
    if (!isOpen()) return;
    if (e.key === "Escape") close();
    else if (e.key === "ArrowRight") go(1);
    else if (e.key === "ArrowLeft") go(-1);
    else if (e.key === "Tab") {
      // il focus resta dentro la galleria finché è aperta
      const focusable = [prevBtn, nextBtn, closeBtn].filter((b) => b && b.offsetParent !== null);
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      else if (!focusable.includes(document.activeElement)) { e.preventDefault(); first.focus(); }
    }
  });

  // Swipe da touch: la foto segue il dito; destra/sinistra cambia foto, giù chiude
  let startX = 0;
  let startY = 0;
  let dx = 0;
  let dy = 0;
  let axis = null;
  let tracking = false;

  lightbox.addEventListener("touchstart", (e) => {
    if (e.touches.length !== 1 || animating) { tracking = false; return; }
    tracking = true;
    axis = null;
    dx = dy = 0;
    startX = e.touches[0].clientX;
    startY = e.touches[0].clientY;
  }, { passive: true });

  lightbox.addEventListener("touchmove", (e) => {
    if (!tracking) return;
    dx = e.touches[0].clientX - startX;
    dy = e.touches[0].clientY - startY;
    if (!axis && (Math.abs(dx) > 8 || Math.abs(dy) > 8)) axis = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
    if (!axis) return;
    e.preventDefault();
    if (axis === "x") {
      setImg(dx, 1 - Math.min(Math.abs(dx) / window.innerWidth, 0.6), false);
    } else if (dy > 0) {
      setImg(0, 1 - Math.min(dy / 400, 0.7), false, dy);
    }
  }, { passive: false });

  lightbox.addEventListener("touchend", () => {
    if (!tracking) return;
    tracking = false;
    if (axis === "x" && Math.abs(dx) > 60) {
      go(dx < 0 ? 1 : -1);
    } else if (axis === "y" && dy > 110) {
      close();
    } else {
      setImg(0, 1, true);
    }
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
  let scrolling = false;
  let duration = 0;

  function update() {
    lastWidth = carousel.clientWidth;

    if (reduceMotion) {
      carousel.classList.remove("logos-carousel--wrap");
      if (group.scrollWidth > carousel.clientWidth) carousel.classList.add("logos-carousel--wrap");
      return;
    }

    const width = group.scrollWidth;
    const needsScroll = width > carousel.clientWidth;
    const newDuration = width / SPEED;
    // se non cambia niente, non si tocca: riavviare l'animazione la farebbe saltare
    if (needsScroll === scrolling && (!needsScroll || Math.abs(newDuration - duration) < 0.5)) return;

    scrolling = needsScroll;
    duration = newDuration;
    if (clone) { clone.remove(); clone = null; }

    if (!needsScroll) {
      carousel.classList.add("logos-carousel--static");
      return;
    }

    clone = group.cloneNode(true);
    clone.setAttribute("aria-hidden", "true");
    track.appendChild(clone);
    track.style.animationDuration = `${newDuration.toFixed(1)}s`;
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

function initHeroInfoReveal() {
  const info = document.querySelector(".hero__info");
  // Solo telefoni in verticale: su tablet (verticale o orizzontale) e desktop il testo è già lì
  const phonePortrait = window.matchMedia("(max-width: 600px) and (orientation: portrait)");
  if (!info || !phonePortrait.matches) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  info.classList.add("is-waiting");

  function stop() {
    window.removeEventListener("scroll", check);
    phonePortrait.removeEventListener("change", onRotate);
  }
  function check() {
    if (window.scrollY > 30) {
      info.classList.add("is-shown");
      stop();
    }
  }
  // Se il telefono ruota in orizzontale prima dello scroll, il testo compare subito,
  // senza animazione, e non torna più nascosto
  function onRotate() {
    if (phonePortrait.matches) return;
    info.classList.remove("is-waiting");
    stop();
  }

  window.addEventListener("scroll", check, { passive: true });
  phonePortrait.addEventListener("change", onRotate);
  check();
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
  initHeroInfoReveal();
  initBackgroundPreload();
});
