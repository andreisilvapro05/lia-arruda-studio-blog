/* Lia Arruda Studio · main.js */
(function () {
  "use strict";

  /* ------------------------------------------------------------
     Configuração: preencha os IDs para ativar o rastreamento.
     Clarity: crie o projeto com o e-mail da cliente em clarity.microsoft.com.
     ------------------------------------------------------------ */
  var CONFIG = {
    whatsapp: "5511900000000",
    message: "Oi, Lia! Vim pela página e quero saber sobre o Ensaio Editorial.",
    ga4: "",        // ex.: "G-XXXXXXXXXX"
    metaPixel: "",  // ex.: "123456789012345"
    clarity: ""     // ex.: "abcd1234ef"
  };

  var doc = document.documentElement;
  doc.classList.add("js");
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Links de WhatsApp com mensagem pronta ---------- */
  var waUrl = "https://wa.me/" + CONFIG.whatsapp + "?text=" + encodeURIComponent(CONFIG.message);
  var waLinks = document.querySelectorAll(".js-wa");
  waLinks.forEach(function (a) {
    a.href = a.dataset.msg
      ? "https://wa.me/" + CONFIG.whatsapp + "?text=" + encodeURIComponent(a.dataset.msg)
      : waUrl;
    a.target = "_blank";
    a.rel = "noopener";
    a.addEventListener("click", function () {
      var where = a.getAttribute("data-cta") || "cta";
      if (window.gtag) window.gtag("event", "click_whatsapp", { cta_location: where });
      if (window.fbq) window.fbq("track", "Contact", { content_name: where });
      if (window.clarity) window.clarity("event", "click_whatsapp");
    });
  });

  /* ---------- Rastreamento (só carrega com ID preenchido) ---------- */
  function loadScript(src) {
    var s = document.createElement("script");
    s.async = true; s.src = src;
    document.head.appendChild(s);
  }
  if (CONFIG.ga4) {
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag("js", new Date());
    window.gtag("config", CONFIG.ga4);
    loadScript("https://www.googletagmanager.com/gtag/js?id=" + CONFIG.ga4);
  }
  if (CONFIG.metaPixel) {
    !function (f, b, e, v, n, t, s) { if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); }; if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = "2.0"; n.queue = []; t = b.createElement(e); t.async = !0; t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s); }(window, document, "script", "https://connect.facebook.net/en_US/fbevents.js");
    window.fbq("init", CONFIG.metaPixel);
    window.fbq("track", "PageView");
  }
  if (CONFIG.clarity) {
    (function (c, l, a, r, i, t, y) { c[a] = c[a] || function () { (c[a].q = c[a].q || []).push(arguments); }; t = l.createElement(r); t.async = 1; t.src = "https://www.clarity.ms/tag/" + i; y = l.getElementsByTagName(r)[0]; y.parentNode.insertBefore(t, y); })(window, document, "clarity", "script", CONFIG.clarity);
  }

  /* ---------- Sem palavras viúvas: prende as duas últimas palavras ---------- */
  var widowTargets = ".body, .hero__lede, .gallery__hint, .final__lede, .plans__terms, .qa p, .qa summary, .pull p, .quote blockquote p, .plan__list li, .facts dd, .proof__sub, .plan__who";
  document.querySelectorAll(widowTargets).forEach(function (el) {
    var walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    var last = null;
    while (walker.nextNode()) { if (walker.currentNode.nodeValue.trim()) last = walker.currentNode; }
    if (last) last.nodeValue = last.nodeValue.replace(/\s+(\S+\s*)$/, " $1");
  });

  /* ---------- Reveal: uma vez por elemento ---------- */
  /* Marca os elementos com o tipo de entrada */
  document.querySelectorAll(".ident__ph, .g, .strip__ph, .band__ph, .objection__photo, .about__main, .about__small, .faq__photo").forEach(function (el) {
    el.classList.remove("reveal"); el.setAttribute("data-anim", "img");
  });
  document.querySelectorAll(".display:not(.hero__title)").forEach(function (el) { el.setAttribute("data-anim", "rise"); });
  [".strip > .strip__ph", ".band__row > .band__ph", ".pillars > li", ".plans__grid > .plan", ".quotes .tcard", ".faq__list > .qa", ".facts > div"].forEach(function (sel) {
    document.querySelectorAll(sel).forEach(function (el, i) {
      el.classList.add("reveal"); el.style.transitionDelay = (i * 110) + "ms";
    });
  });

  var reveals = document.querySelectorAll(".reveal, [data-anim], .label, .reveal-mark");
  if (reduce || !("IntersectionObserver" in window)) {
    reveals.forEach(function (el) { el.classList.add("is-in"); });
  } else {
    var ro = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("is-in"); ro.unobserve(e.target); }
      });
    }, { rootMargin: "0px 0px -10% 0px", threshold: 0.08 });
    reveals.forEach(function (el) { ro.observe(el); });
  }

  /* Rede de segurança: tudo que já entrou ou passou pela tela aparece, mesmo com rolagem muito rápida */
  var pending = Array.prototype.slice.call(reveals);
  var sweepT = false;
  var sweep = function () {
    sweepT = false;
    pending = pending.filter(function (el) {
      if (el.classList.contains("is-in")) return false;
      if (el.getBoundingClientRect().top < window.innerHeight * 0.95) { el.classList.add("is-in"); return false; }
      return true;
    });
  };
  window.addEventListener("scroll", function () { if (!sweepT && pending.length) { sweepT = true; setTimeout(function () { requestAnimationFrame(sweep); }, 120); } }, { passive: true });
  window.addEventListener("load", sweep);

  /* ---------- Fotos ampliáveis: seta no hover + visualizador ---------- */
  var ARROW = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 8v10H8" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="square"/></svg>';
  var zoomImgs = Array.prototype.slice.call(document.querySelectorAll(".ident__ph img, .g img, .strip__ph img, .band__ph img"));
  var zoomItems = zoomImgs.map(function (img, i) {
    var set = (img.getAttribute("srcset") || "").split(",").map(function (s) { return s.trim().split(" ")[0]; }).filter(Boolean);
    var fig = img.closest("figure");
    var cap = fig && fig.querySelector("figcaption") ? fig.querySelector("figcaption").textContent.trim() : "";
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "zoom";
    btn.setAttribute("aria-label", "Ampliar foto" + (cap ? ": " + cap : ""));
    img.parentNode.insertBefore(btn, img);
    btn.appendChild(img);
    btn.insertAdjacentHTML("beforeend", '<span class="zoom__ic">' + ARROW + "</span>");
    btn.addEventListener("click", function () { openBox(i); });
    return { src: set.length ? set[set.length - 1] : img.currentSrc || img.src, thumb: set.length ? set[0] : img.src, alt: img.alt, cap: cap };
  });

  var box = document.createElement("dialog");
  box.className = "lightbox";
  box.setAttribute("aria-label", "Galeria de fotos");
  box.innerHTML =
    '<div class="lightbox__top"><span class="lightbox__count" aria-live="polite"></span>' +
    '<button type="button" class="lightbox__btn lightbox__play" aria-label="Pausar a passagem automática"></button>' +
    '<button type="button" class="lightbox__btn lightbox__close" aria-label="Fechar">×</button></div>' +
    '<figure class="lightbox__fig"><div class="lightbox__stage"><img class="lightbox__img" alt=""><span class="lightbox__bar"></span></div><figcaption class="lightbox__cap"></figcaption></figure>' +
    '<button type="button" class="lightbox__btn lightbox__prev" aria-label="Foto anterior">←</button>' +
    '<button type="button" class="lightbox__btn lightbox__next" aria-label="Próxima foto">→</button>' +
    '<div class="lightbox__thumbs" role="list"></div>';
  document.body.appendChild(box);
  var boxImg = box.querySelector(".lightbox__img"), boxCap = box.querySelector(".lightbox__cap"), boxIdx = 0;
  var boxCount = box.querySelector(".lightbox__count"), boxBar = box.querySelector(".lightbox__bar");
  var thumbsEl = box.querySelector(".lightbox__thumbs"), playBtn = box.querySelector(".lightbox__play");
  zoomItems.forEach(function (it, i) {
    var t = document.createElement("button");
    t.type = "button"; t.className = "lightbox__thumb"; t.setAttribute("role", "listitem");
    t.setAttribute("aria-label", "Ver foto " + (i + 1) + (it.cap ? ": " + it.cap : ""));
    t.innerHTML = '<img src="' + it.thumb + '" alt="" loading="lazy" decoding="async">';
    t.addEventListener("click", function () { showBox(i, i > boxIdx ? 1 : -1); restartAuto(); });
    thumbsEl.appendChild(t);
  });
  var thumbs = thumbsEl.children;
  var AUTO_MS = 4200, autoT = null, autoOn = !reduce;

  function showBox(i, dir) {
    boxIdx = (i + zoomItems.length) % zoomItems.length;
    var it = zoomItems[boxIdx];
    boxImg.style.setProperty("--dir", dir || 1);
    boxImg.classList.remove("is-swap"); void boxImg.offsetWidth;
    boxImg.src = it.src; boxImg.alt = it.alt; boxCap.textContent = it.cap;
    if (dir) boxImg.classList.add("is-swap");
    boxCount.textContent = (boxIdx + 1) + " / " + zoomItems.length;
    Array.prototype.forEach.call(thumbs, function (t, k) { t.classList.toggle("is-on", k === boxIdx); if (k === boxIdx) t.setAttribute("aria-current", "true"); else t.removeAttribute("aria-current"); });
    var cur = thumbs[boxIdx];
    if (cur) thumbsEl.scrollTo({ left: cur.offsetLeft - thumbsEl.clientWidth / 2 + cur.offsetWidth / 2, behavior: "smooth" });
    var nx = zoomItems[(boxIdx + 1) % zoomItems.length]; var pre = new Image(); pre.src = nx.src;
  }
  function restartAuto() {
    clearInterval(autoT);
    boxBar.classList.remove("is-run"); void boxBar.offsetWidth;
    if (!autoOn || !box.open) return;
    boxBar.style.animationDuration = AUTO_MS + "ms";
    boxBar.classList.add("is-run");
    autoT = setInterval(function () { showBox(boxIdx + 1, 1); boxBar.classList.remove("is-run"); void boxBar.offsetWidth; boxBar.classList.add("is-run"); }, AUTO_MS);
  }
  function setAuto(on) {
    autoOn = on;
    playBtn.innerHTML = on ? '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><rect x="3.5" y="2.5" width="3" height="11" rx="1" fill="currentColor"/><rect x="9.5" y="2.5" width="3" height="11" rx="1" fill="currentColor"/></svg>' : '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M4.5 2.8v10.4L13 8z" fill="currentColor"/></svg>';
    playBtn.setAttribute("aria-label", on ? "Pausar a passagem automática" : "Retomar a passagem automática");
    box.classList.toggle("is-paused", !on);
    restartAuto();
  }
  function openBox(i) {
    showBox(i, 0);
    if (typeof box.showModal === "function") box.showModal(); else box.setAttribute("open", "");
    doc.classList.add("is-locked");
    setAuto(!reduce);
  }
  var go = function (d) { showBox(boxIdx + d, d); restartAuto(); };
  box.addEventListener("close", function () { doc.classList.remove("is-locked"); clearInterval(autoT); });
  box.querySelector(".lightbox__close").addEventListener("click", function () { box.close(); });
  box.querySelector(".lightbox__prev").addEventListener("click", function () { go(-1); });
  box.querySelector(".lightbox__next").addEventListener("click", function () { go(1); });
  playBtn.addEventListener("click", function () { setAuto(!autoOn); });
  box.addEventListener("click", function (e) { if (e.target === box) box.close(); });
  box.addEventListener("keydown", function (e) {
    if (e.key === "ArrowLeft") go(-1);
    if (e.key === "ArrowRight") go(1);
    if (e.key === " " && e.target === box) { e.preventDefault(); setAuto(!autoOn); }
  });
  var sx = null;
  var stage = box.querySelector(".lightbox__stage");
  stage.addEventListener("pointerdown", function (e) { sx = e.clientX; }, { passive: true });
  stage.addEventListener("pointerup", function (e) { if (sx === null) return; var dx = e.clientX - sx; sx = null; if (Math.abs(dx) > 45) go(dx < 0 ? 1 : -1); }, { passive: true });

  /* ---------- Vídeo de bastidor no CTA final (carrega só perto da seção) ---------- */
  var fv = document.querySelector(".final__vid video");
  var saveData = navigator.connection && navigator.connection.saveData;
  if (fv && !reduce && !saveData && "IntersectionObserver" in window) {
    var fvBox = fv.parentNode, fvLoaded = false;
    var fvSrc = function () { return window.matchMedia("(max-width: 699px)").matches ? fv.dataset.mob : fv.dataset.desk; };
    fv.addEventListener("playing", function () { fvBox.classList.add("is-playing"); });
    new IntersectionObserver(function (es) {
      var e = es[0];
      if (e.isIntersecting) {
        if (!fvLoaded) { fv.src = fvSrc(); fvLoaded = true; }
        var pr = fv.play(); if (pr && pr.catch) pr.catch(function () {});
      } else if (fvLoaded) { fv.pause(); }
    }, { rootMargin: "300px 0px" }).observe(fvBox.parentNode);
  }

  /* ---------- Ciclo do método: gira com a rolagem + destaca a etapa do cartão ---------- */
  var cyc = document.querySelector(".cycle");
  if (cyc) {
    var NS = "http://www.w3.org/2000/svg";
    var disc = document.createElementNS(NS, "circle");
    disc.setAttribute("cx", "150"); disc.setAttribute("cy", "150"); disc.setAttribute("r", "149");
    disc.setAttribute("class", "cycle__disc");
    var ring = document.createElementNS(NS, "g");
    ring.setAttribute("class", "cycle__ring");
    var kids = Array.prototype.slice.call(cyc.childNodes).filter(function (n) {
      return n.nodeType === 1 && n.tagName.toLowerCase() !== "defs" && n.tagName.toLowerCase() !== "use" && n.getAttribute("class") !== "cycle__star" && !(n.tagName.toLowerCase() === "circle" && n.getAttribute("r") === "44");
    });
    kids.forEach(function (n) { ring.appendChild(n); });
    var defs = cyc.querySelector("defs");
    cyc.insertBefore(disc, defs ? defs.nextSibling : cyc.firstChild);
    cyc.insertBefore(ring, disc.nextSibling);
    if (!reduce) {
      var cycTick = false;
      var spin = function () {
        cycTick = false;
        var r = cyc.getBoundingClientRect();
        var p = (window.innerHeight - r.top) / (window.innerHeight + r.height);
        p = Math.max(0, Math.min(1, p));
        ring.style.transform = "rotate(" + (-70 + p * 140).toFixed(1) + "deg)";
      };
      window.addEventListener("scroll", function () { if (!cycTick) { cycTick = true; requestAnimationFrame(spin); } }, { passive: true });
      spin();
    }
    document.querySelectorAll(".pillars > li").forEach(function (li, i) {
      li.addEventListener("pointerenter", function () { cyc.setAttribute("data-focus", i); });
      li.addEventListener("pointerleave", function () { cyc.removeAttribute("data-focus"); });
      li.addEventListener("focusin", function () { cyc.setAttribute("data-focus", i); });
      li.addEventListener("focusout", function () { cyc.removeAttribute("data-focus"); });
    });
  }

  /* ---------- Câmera flutuante (contato) ---------- */
  var snap = document.getElementById("snap");
  if (snap) {
    var sBtn = snap.querySelector(".snap__btn"), sCard = snap.querySelector(".snap__card");
    var sCta = snap.querySelector(".snap__cta"), sClose = snap.querySelector(".snap__close");
    var flash = function () { snap.classList.remove("is-flash"); void snap.offsetWidth; snap.classList.add("is-flash"); };
    var setOpen = function (open) {
      snap.classList.toggle("is-open", open);
      snap.classList.add("is-seen");
      sBtn.setAttribute("aria-expanded", open ? "true" : "false");
      sCard.setAttribute("aria-hidden", open ? "false" : "true");
      sCta.tabIndex = open ? 0 : -1; sClose.tabIndex = open ? 0 : -1;
      if (open) { flash(); if (window.gtag) window.gtag("event", "open_widget_camera"); setTimeout(function () { sCta.focus({ preventScroll: true }); }, 250); }
    };
    sClose.tabIndex = -1;
    sBtn.addEventListener("click", function () { setOpen(!snap.classList.contains("is-open")); });
    sClose.addEventListener("click", function () { setOpen(false); sBtn.focus(); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && snap.classList.contains("is-open")) { setOpen(false); sBtn.focus(); } });
    document.addEventListener("click", function (e) { if (snap.classList.contains("is-open") && !snap.contains(e.target)) setOpen(false); });
    setTimeout(function () { snap.classList.add("is-in"); }, 1200);
    if ("IntersectionObserver" in window) {
      var hideFor = new Set();
      var hio = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) hideFor.add(e.target); else hideFor.delete(e.target); });
        snap.classList.toggle("is-away", hideFor.size > 0 && !snap.classList.contains("is-open"));
      }, { threshold: 0.25 });
      document.querySelectorAll(".faq__cta, .final").forEach(function (el) { hio.observe(el); });
    }
    setTimeout(function () { if (!snap.classList.contains("is-seen")) snap.classList.add("is-teasing"); }, 6000);
    setTimeout(function () { snap.classList.remove("is-teasing"); }, 16000);
    if (!reduce) setInterval(function () { if (!snap.classList.contains("is-open") && !document.hidden) { snap.classList.remove("is-click"); void snap.offsetWidth; snap.classList.add("is-click"); flash(); } }, 7000);
  }

  /* ---------- Botões magnéticos: zoom leve + brilho que segue o mouse ---------- */
  if (window.matchMedia("(hover: hover) and (pointer: fine)").matches && !reduce) {
    document.querySelectorAll(".btn").forEach(function (btn) {
      btn.addEventListener("pointermove", function (e) {
        var r = btn.getBoundingClientRect();
        var x = e.clientX - r.left, y = e.clientY - r.top;
        btn.style.setProperty("--mx", x + "px");
        btn.style.setProperty("--my", y + "px");
        var dx = (x / r.width) - 0.5, dy = (y / r.height) - 0.5;
        btn.style.transform = "translate(" + (dx * 10).toFixed(1) + "px," + (dy * 8).toFixed(1) + "px) scale(1.04)";
        var ic = btn.querySelector(".btn__ic");
        if (ic) ic.style.transform = "translate(" + (dx * 6).toFixed(1) + "px," + (dy * 6).toFixed(1) + "px)";
      });
      btn.addEventListener("pointerleave", function () {
        btn.style.transform = "";
        var ic = btn.querySelector(".btn__ic"); if (ic) ic.style.transform = "";
      });
    });
  }

  /* ---------- Hero: rastro de fotos seguindo o mouse ---------- */
  var heroEl = document.querySelector(".hero");
  var canTrail = window.matchMedia("(hover: hover) and (pointer: fine)").matches && !reduce;
  if (heroEl && canTrail) {
    var trailSrcs = [];
    [1,2,3,4,5,6,7,8,9,10,11,12,13,15].forEach(function (t) { trailSrcs.push("assets/img/tr2-" + (t < 10 ? "0" : "") + t + ".webp"); });
    var trailLayer = document.createElement("div");
    trailLayer.className = "trail";
    trailLayer.setAttribute("aria-hidden", "true");
    heroEl.insertBefore(trailLayer, heroEl.firstChild);
    var trailLoaded = false, trailIdx = 0, trailLast = null, trailZ = 1;

    heroEl.addEventListener("pointerenter", function () {
      if (trailLoaded) return;
      trailSrcs.forEach(function (s) { var im = new Image(); im.src = s; });
      trailLoaded = true;
    });
    heroEl.addEventListener("pointermove", function (e) {
      var r = heroEl.getBoundingClientRect();
      var x = e.clientX - r.left, y = e.clientY - r.top;
      if (trailLast && Math.hypot(x - trailLast.x, y - trailLast.y) < 90) return;
      trailLast = { x: x, y: y };
      var img = document.createElement("img");
      img.src = trailSrcs[trailIdx++ % trailSrcs.length];
      img.alt = "";
      img.decoding = "async";
      img.style.left = x + "px";
      img.style.top = y + "px";
      img.style.zIndex = ++trailZ;
      img.addEventListener("animationend", function (ev) { if (ev.animationName === "trailOut") img.remove(); });
      trailLayer.appendChild(img);
      if (trailLayer.children.length > 14) trailLayer.firstElementChild.remove();
    });
    heroEl.addEventListener("pointerleave", function () { trailLast = null; });
  }

  /* ---------- Galeria com scroll horizontal no desktop ---------- */
  var gallery = document.querySelector(".gallery");
  var track = gallery && gallery.querySelector(".gallery__track");
  var desk = window.matchMedia("(min-width: 960px)");
  var dist = 0, ticking = false;

  function measure() {
    if (!gallery) return;
    var on = desk.matches && !reduce;
    gallery.classList.toggle("is-h", on);
    if (!on) { gallery.style.height = ""; track.style.transform = ""; return; }
    dist = Math.max(0, track.scrollWidth - window.innerWidth);
    gallery.style.height = (dist + window.innerHeight) + "px";
    update();
  }
  function update() {
    ticking = false;
    if (!gallery.classList.contains("is-h")) return;
    var top = gallery.getBoundingClientRect().top;
    var p = Math.min(1, Math.max(0, -top / (dist || 1)));
    track.style.transform = "translate3d(" + (-p * dist).toFixed(1) + "px,0,0)";
  }
  if (gallery) {
    measure();
    window.addEventListener("scroll", function () {
      if (!ticking) { ticking = true; requestAnimationFrame(update); }
    }, { passive: true });
    window.addEventListener("resize", measure);
    if (desk.addEventListener) desk.addEventListener("change", measure);
    document.fonts && document.fonts.ready.then(measure);
    window.addEventListener("load", measure);
  }

  var mob = window.matchMedia("(max-width: 959px)");

  /* ---------- Carrosséis do celular (galeria, método, depoimentos): fluxo contínuo e infinito ---------- */
  /* Rodam sempre no celular; ao tocar, param e a pessoa arrasta; voltam a correr sozinhos depois */
  var autoReel = function (reel, speed) {
    if (!reel) return;
    var originals = Array.prototype.slice.call(reel.children);
    originals.forEach(function (el) {
      var c = el.cloneNode(true);
      c.classList.add("is-clone", "is-in");
      c.setAttribute("aria-hidden", "true");
      c.removeAttribute("id");
      c.querySelectorAll(".reveal, [data-anim], .label").forEach(function (n) { n.classList.add("is-in"); });
      c.querySelectorAll("a, button, [tabindex]").forEach(function (n) { n.tabIndex = -1; });
      var b = c.querySelector(".zoom"), ob = el.querySelector(".zoom");
      if (b && ob) b.addEventListener("click", function () { ob.click(); });
      reel.appendChild(c);
    });
    var pos = 0, paused = false, resumeT, inView = false;
    var half = function () { var c = reel.querySelector(".is-clone"); return c ? c.offsetLeft - originals[0].offsetLeft : 0; };
    var tick = function () {
      if (mob.matches && inView && !paused && !document.hidden) {
        var h = half();
        pos += speed;
        if (h && pos >= h) pos -= h;
        reel.scrollLeft = pos;
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    var pause = function () {
      paused = true; clearTimeout(resumeT);
      resumeT = setTimeout(function () {
        var h = half(); pos = reel.scrollLeft;
        if (h && pos >= h) { pos -= h; reel.scrollLeft = pos; }
        paused = false;
      }, 2500);
    };
    ["touchstart", "pointerdown", "wheel"].forEach(function (ev) { reel.addEventListener(ev, pause, { passive: true }); });
    /* Arrastar com o mouse (com o dedo já é nativo) */
    var drag = null, moved = false;
    reel.addEventListener("pointerdown", function (e) {
      if (e.pointerType !== "mouse" || e.button !== 0) return;
      drag = { x: e.clientX, left: reel.scrollLeft }; moved = false;
    });
    window.addEventListener("pointermove", function (e) {
      if (!drag) return;
      var dx = e.clientX - drag.x;
      if (Math.abs(dx) > 5) { moved = true; reel.classList.add("is-dragging"); }
      if (moved) {
        var h = half(), l = drag.left - dx;
        if (h) { if (l < 0) { l += h; drag.left += h; } else if (l >= h) { l -= h; drag.left -= h; } }
        reel.scrollLeft = l; pause();
      }
    });
    window.addEventListener("pointerup", function () {
      if (!drag) return; drag = null;
      setTimeout(function () { reel.classList.remove("is-dragging"); moved = false; }, 0);
    });
    reel.addEventListener("click", function (e) { if (moved) { e.preventDefault(); e.stopPropagation(); } }, true);
    reel.addEventListener("dragstart", function (e) { e.preventDefault(); });
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (e) { inView = e[0].isIntersecting; }, { threshold: 0.15 }).observe(reel);
    } else { inView = true; }
  };
  autoReel(document.querySelector(".gallery__reel"), 0.5);
  autoReel(document.querySelector(".pillars"), 0.4);
  autoReel(document.querySelector(".quotes__reel"), 0.35);

  /* ---------- Sobreposição no celular: cada seção fica por baixo e a próxima sobe por cima ---------- */
  var stacks = Array.prototype.slice.call(document.querySelectorAll(".ident, .gallery, .method, .objection, .quotes, .about, .faq"));
  /* Altura estável da tela: não muda quando a barra do navegador aparece/some (evita a página "dançar") */
  var vhProbe = document.createElement("div");
  vhProbe.style.cssText = "position:fixed;top:0;left:0;width:0;height:100vh;height:100svh;visibility:hidden;pointer-events:none";
  document.body.appendChild(vhProbe);
  var stableH = function () { return vhProbe.offsetHeight || window.innerHeight; };
  var lastW = window.innerWidth, topsQueued = false;
  var setTops = function () {
    topsQueued = false;
    var dockEl = document.querySelector(".dock");
    var dockH = dockEl && getComputedStyle(dockEl).display !== "none" ? dockEl.offsetHeight : 0;
    var vh = stableH();
    stacks.forEach(function (el) {
      if (mob.matches) {
        el.classList.add("stack");
        var t = Math.min(0, vh - dockH - el.offsetHeight) + "px";
        if (el.style.top !== t) el.style.top = t;
      } else {
        el.classList.remove("stack");
        el.style.top = "";
      }
    });
  };
  var queueTops = function () { if (!topsQueued) { topsQueued = true; requestAnimationFrame(setTops); } };
  setTops();
  window.addEventListener("resize", function () {
    if (window.innerWidth !== lastW) { lastW = window.innerWidth; queueTops(); }
  });
  window.addEventListener("orientationchange", queueTops);
  window.addEventListener("load", queueTops);
  if (document.fonts) document.fonts.ready.then(queueTops);
  if ("ResizeObserver" in window) {
    var lastHs = new WeakMap();
    var ro2 = new ResizeObserver(function (entries) {
      var changed = entries.some(function (e) {
        var h = Math.round(e.contentRect.height), prev = lastHs.get(e.target);
        lastHs.set(e.target, h);
        return prev === undefined || Math.abs(prev - h) > 2;
      });
      if (changed) queueTops();
    });
    stacks.forEach(function (el) { ro2.observe(el); });
  }
  if (mob.addEventListener) mob.addEventListener("change", queueTops);

  /* ---------- CTA fixo no mobile (por posição, porque o hero fica preso por baixo) ---------- */
  var dock = document.querySelector(".dock");
  var ticker = document.querySelector(".ticker");
  var final = document.querySelector(".final");
  if (dock && ticker && final) {
    var dockBtn = dock.querySelector("a"), dTick = false;
    var heroBtn = document.querySelector(".hero__actions a, .hero__actions .btn");
    var setDock = function () {
      dTick = false;
      /* a barra só entra quando o botão do topo sai da tela (os dois juntos se cobriam) */
      var hb = heroBtn ? heroBtn.getBoundingClientRect() : null;
      var pastHero = !hb || hb.bottom < 0 || hb.bottom > window.innerHeight;
      doc.classList.toggle("at-hero", !pastHero && mob.matches);
      var fr = final.getBoundingClientRect();
      var finalIn = fr.top < window.innerHeight && fr.bottom > 0;
      var on = pastHero && !finalIn;
      dock.classList.toggle("is-on", on);
      dock.setAttribute("aria-hidden", on ? "false" : "true");
      dockBtn.tabIndex = on ? 0 : -1;
    };
    window.addEventListener("scroll", function () { if (!dTick) { dTick = true; requestAnimationFrame(setDock); } }, { passive: true });
    window.addEventListener("resize", setDock);
    setDock();
  }
})();
