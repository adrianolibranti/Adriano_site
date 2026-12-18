// Telefoni e tablet: niente animazioni legate allo scroll
const isTouchOrSmall = window.matchMedia("(max-width: 860px), (pointer: coarse)").matches;

// Misura del cursore su STORIE: la stessa del cursore su "Adriano Libranti" in Chi sono
function heroCaretSize() {
  const name = document.querySelector(".about__name");
  return name ? parseFloat(getComputedStyle(name).fontSize) : 0.086 * window.innerWidth;
}

// Apertura della home: "STORIE" viene battuta lettera per lettera, con il cursore che lampeggia
function initHeroTyping() {
  const root = document.documentElement;
  const word = document.querySelector(".hero__word");
  const inner = word && word.querySelector(".hero__word-inner");
  if (!inner || !root.classList.contains("js-typing")) return;

  function done() {
    inner.style.clipPath = "";
    root.classList.remove("js-typing");
  }
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return done();

  const caret = document.createElement("span");
  caret.className = "hero__type-caret is-blink";
  caret.setAttribute("aria-hidden", "true");
  word.appendChild(caret);
  // misura del cursore presa dal titolo, come quella del cursore che segue il mouse
  word.style.setProperty("--caret-size", `${heroCaretSize()}px`);

  const text = inner.firstChild;
  const letters = text.textContent.length;
  const START = 450; // il cursore lampeggia prima di iniziare
  const STEP = 110; // una lettera ogni 110 ms

  // Mostra le prime n lettere: misura ogni volta, così regge anche se la finestra cambia misura
  function show(n) {
    const wordLeft = word.getBoundingClientRect().left;
    const box = inner.getBoundingClientRect();
    let end = box.left;
    if (n > 0) {
      const range = document.createRange();
      range.setStart(text, 0);
      range.setEnd(text, n);
      end = range.getBoundingClientRect().right;
    }
    inner.style.clipPath = `inset(-20% ${box.width - (end - box.left)}px -20% 0)`;
    caret.style.left = end - wordLeft + caret.offsetWidth * 0.6 + "px";
  }

  function start() {
    show(0);
    for (let i = 1; i <= letters; i++) {
      setTimeout(() => {
        caret.classList.remove("is-blink");
        show(i);
      }, START + STEP * (i - 1));
    }
    const typed = START + STEP * letters;
    setTimeout(() => {
      caret.classList.add("is-blink");
      done();
    }, typed);
    setTimeout(() => caret.remove(), typed + 500);
  }

  // misura solo quando il font è pronto, altrimenti le lettere cadrebbero nel punto sbagliato
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(start);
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
  }, { passive: true });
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

  let lastX = -1;
  let lastY = -1;
  window.addEventListener("mousemove", (e) => {
    lastX = e.clientX;
    lastY = e.clientY;
    caret.style.transform = `translate3d(${lastX}px, ${lastY}px, 0)`;
  }, { passive: true });

  // Su STORIE il cursore vive dentro la scritta, così passa dietro la foto;
  // sopra la foto resta solo il cursore normale del sito
  const heroWord = document.querySelector(".hero__word");
  const heroInner = heroWord && heroWord.querySelector(".hero__word-inner");
  const figure = document.querySelector(".hero__figure");
  let heroCaret = null;
  if (heroInner) {
    heroCaret = document.createElement("span");
    heroCaret.className = "hero__type-caret hero__hover-caret";
    heroCaret.setAttribute("aria-hidden", "true");
    heroWord.appendChild(heroCaret);
    const setSize = () => heroWord.style.setProperty("--caret-size", `${heroCaretSize()}px`);
    setSize();
    window.addEventListener("resize", setSize, { passive: true });
  }

  // Trasparenza della foto, in piccolo, per sapere se il mouse è sopra la figura o sullo sfondo
  let alpha = null;
  function loadAlpha() {
    if (!figure || !figure.naturalWidth) return;
    const w = 240;
    const h = Math.round((w * figure.naturalHeight) / figure.naturalWidth);
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    ctx.drawImage(figure, 0, 0, w, h);
    try {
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
    const px = Math.min(alpha.w - 1, Math.floor(((x - r.left) / r.width) * alpha.w));
    const py = Math.min(alpha.h - 1, Math.floor(((y - r.top) / r.height) * alpha.h));
    return alpha.data[(py * alpha.w + px) * 4 + 3] > 128;
  }

  // true se il puntatore è sulla scritta STORIE (in quel caso il cursore normale a I si nasconde)
  function trackHero(x, y) {
    if (!heroCaret) return false;
    const typing = document.documentElement.classList.contains("js-typing");
    // la I grande solo sulle lettere di STORIE, tranne sopra la foto; intorno il cursore normale
    const r = heroInner.getBoundingClientRect();
    const inside = x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
    const onPhoto = inside && overFigure(x, y);
    const on = inside && !typing && !onPhoto;
    // anche il cursore del browser: a I solo sulle lettere, normale intorno e sopra la foto
    heroInner.style.cursor = inside && !onPhoto ? "text" : "default";
    cursor.classList.toggle("is-on-hero", x >= 0);
    heroCaret.classList.toggle("is-on", on);
    cursor.classList.toggle("is-hero-caret", on);
    if (on) {
      const box = heroWord.getBoundingClientRect();
      const scale = box.width / heroWord.offsetWidth || 1;
      heroCaret.style.transform = `translate3d(${(x - box.left) / scale}px, ${(y - box.top) / scale}px, 0)`;
    }
    return x >= 0;
  }

  // Scorrendo la pagina la scritta si sposta sotto il mouse fermo: ricontrolla dove si trova
  window.addEventListener("scroll", () => {
    if (!heroCaret || !cursor.classList.contains("is-on-hero")) return;
    const title = heroWord.closest('[data-cursor="text"]');
    if (title) title.dispatchEvent(new MouseEvent("mousemove", { clientX: lastX, clientY: lastY }));
  }, { passive: true });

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

      const onHero = el.contains(heroWord) && trackHero(overText ? e.clientX : -1, e.clientY);
      if (overText && !onHero) {
        const target = document.elementFromPoint(e.clientX, e.clientY) || el;
        caret.style.setProperty("--caret-color", getComputedStyle(target).color);
      }
    });

    el.addEventListener("mouseleave", () => {
      isActive = false;
      cursor.classList.remove("is-text-hovering");
      if (el.contains(heroWord)) trackHero(-1, -1);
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

  // Quadratini creati una volta sola e riusati a giro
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
    // niente quadratini quando si vede un cursore a I; intorno a STORIE e sulla foto sì
    if (cursor) {
      const smallCaret = cursor.classList.contains("is-text-hovering") && !cursor.classList.contains("is-on-hero");
      if (smallCaret || cursor.classList.contains("is-hero-caret")) return;
    }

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
  container.classList.add("is-split");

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
  initHeroTyping();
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
