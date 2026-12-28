(() => {
  "use strict";

  const PLATES = [
    {
      numeral: "Plate I",
      roman: "I",
      place: "Nazareth",
      title: "The Annunciation",
      text: "In a quiet stone courtyard as twilight settled over Nazareth, the angel Gabriel appeared to Mary beside white lilies and olive boughs with words that echoed across the ages: “Do not be afraid, for you have found favor with God.”",
      reference: "Luke 1:26–38",
      image: "images/01-annunciation.jpg",
      alt: "The angel Gabriel appearing to Mary beside white lilies and an olive tree in a twilight Nazareth courtyard",
      panX: "-1.2%",
      panY: "-0.8%",
    },
    {
      numeral: "Plate II",
      roman: "II",
      place: "Bethlehem",
      title: "No Room at the Inn",
      text: "After a long journey to the town of David, Mary and Joseph found Bethlehem overflowing with travelers beneath the rising night sky. From doorway to lantern-lit doorway, every warm room was already taken.",
      reference: "Luke 2:1–7",
      image: "images/02-no-room-at-the-inn.jpg",
      alt: "Joseph holding a lantern at a crowded Bethlehem inn doorway while Mary waits peacefully beside their donkey",
      panX: "-0.8%",
      panY: "-1.1%",
    },
    {
      numeral: "Plate III",
      roman: "III",
      place: "The Stable",
      title: "The Birth in the Manger",
      text: "Away from the clamor of the inns, beneath a bright star gleaming through the stone arch, Mary brought forth her firstborn son, wrapped him gently in linen, and laid him to rest in a humble manger.",
      reference: "Luke 2:7 · Matthew 2:2",
      image: "images/03-birth-in-the-manger.jpg",
      alt: "Mary and Joseph kneeling beside the newborn Christ child glowing softly in a wooden manger inside a warm stone stable",
      panX: "-0.6%",
      panY: "-0.9%",
    },
    {
      numeral: "Plate IV",
      roman: "IV",
      place: "The Fields",
      title: "Tidings to the Shepherds",
      text: "On the darkened hillside where shepherds watched their flocks, the sky parted in golden light and a heavenly host sang out: “Glory to God in the highest, and on earth peace, goodwill toward all.”",
      reference: "Luke 2:8–14",
      image: "images/04-tidings-to-the-shepherds.jpg",
      alt: "Startled shepherds and sleeping sheep looking up as a luminous choir of angels fills the parted night sky",
      panX: "1.1%",
      panY: "0.5%",
    },
    {
      numeral: "Plate V",
      roman: "V",
      place: "First Light",
      title: "Peace on Earth",
      text: "As morning brushed the ridges of Bethlehem in rose and pale gold, the lingering star kept watch above the olive trees and quiet stable—a timeless promise of hope, mercy, and light for every dawn to come.",
      reference: "John 1:5",
      image: "images/05-peace-on-earth.jpg",
      alt: "Soft rose-gold dawn breaking over Bethlehem and the hillside stable beneath the lingering Star of Bethlehem",
      panX: "0.8%",
      panY: "-0.6%",
    },
  ];

  const AUTO_PLAY_MS = 6800;

  // DOM References
  const sequenceTrack = document.getElementById("sequence");
  const platesLayer = document.getElementById("plates-layer");
  const captionBox = document.getElementById("story-caption");
  const captionNumeral = document.getElementById("caption-numeral");
  const captionPlace = document.getElementById("caption-place");
  const captionTitle = document.getElementById("caption-title");
  const captionText = document.getElementById("caption-text");
  const captionReference = document.getElementById("caption-reference");
  const markersContainer = document.getElementById("chapter-markers");
  const progressFill = document.getElementById("progress-fill");
  const counterCurrent = document.getElementById("counter-current");
  const counterTotal = document.getElementById("counter-total");

  const btnBegin = document.getElementById("btn-begin");
  const btnIntroPlay = document.getElementById("btn-intro-play");
  const btnPrev = document.getElementById("btn-prev");
  const btnPlay = document.getElementById("btn-play");
  const btnNext = document.getElementById("btn-next");
  const edgePrev = document.getElementById("edge-prev");
  const edgeNext = document.getElementById("edge-next");
  const btnClean = document.getElementById("btn-clean");
  const btnFullscreen = document.getElementById("btn-fullscreen");
  const btnReplay = document.getElementById("btn-replay");
  const btnGallery = document.getElementById("btn-gallery");
  const btnEpilogueGallery = document.getElementById("btn-epilogue-gallery");
  const btnGalleryClose = document.getElementById("btn-gallery-close");
  const galleryModal = document.getElementById("gallery-modal");
  const galleryGrid = document.getElementById("gallery-grid");

  let activeIndex = -1;
  let slideElements = [];
  let markerElements = [];
  let galleryCards = [];
  let isPlaying = false;
  let autoPlayTimer = null;
  let autoPlayStart = 0;
  let autoPlayRaf = null;
  let captionSwapTimer = null;
  let scrollRaf = null;

  // Set dynamic scroll track height so every plate gets generous breathing room
  sequenceTrack.style.height = `${PLATES.length * 100}vh`;
  counterTotal.textContent = String(PLATES.length).padStart(2, "0");

  // Build slides, bottom markers, and gallery cards
  function buildDom() {
    PLATES.forEach((plate, idx) => {
      // Slide element
      const fig = document.createElement("figure");
      fig.className = "plate-slide";
      fig.style.setProperty("--pan-x", plate.panX);
      fig.style.setProperty("--pan-y", plate.panY);
      fig.setAttribute("aria-label", `${plate.numeral}: ${plate.title}`);

      const img = document.createElement("img");
      img.src = plate.image;
      img.alt = plate.alt;
      img.decoding = "async";
      img.loading = "eager";
      img.addEventListener("error", () => {
        fig.classList.add("has-error");
        img.style.opacity = "0";
      });

      fig.appendChild(img);
      platesLayer.appendChild(fig);
      slideElements.push(fig);

      // Marker button
      const marker = document.createElement("button");
      marker.type = "button";
      marker.className = "marker-btn";
      marker.textContent = plate.roman;
      marker.setAttribute("role", "tab");
      marker.setAttribute("aria-selected", "false");
      marker.setAttribute("data-tooltip", plate.title);
      marker.setAttribute("aria-label", `Jump to ${plate.numeral}: ${plate.title}`);
      marker.addEventListener("click", () => {
        stopAutoPlay();
        scrollToPlate(idx);
      });
      markersContainer.appendChild(marker);
      markerElements.push(marker);

      // Gallery card
      const card = document.createElement("button");
      card.type = "button";
      card.className = "gallery-card";
      card.innerHTML = `
        <div class="gallery-thumb">
          <img src="${plate.image}" alt="${plate.alt}" loading="lazy" />
        </div>
        <div class="gallery-card-body">
          <span class="gallery-card-num">${plate.numeral} · ${plate.place}</span>
          <span class="gallery-card-title">${plate.title}</span>
        </div>
      `;
      card.addEventListener("click", () => {
        closeGallery();
        stopAutoPlay();
        scrollToPlate(idx);
      });
      galleryGrid.appendChild(card);
      galleryCards.push(card);
    });
  }

  function renderPlate(index, immediate = false) {
    const clamped = Math.max(0, Math.min(PLATES.length - 1, index));
    if (clamped === activeIndex) return;

    const prevIndex = activeIndex;
    activeIndex = clamped;
    const plate = PLATES[clamped];

    slideElements.forEach((el, i) => {
      el.classList.remove("is-under");
      if (i === clamped) {
        el.classList.add("is-active");
      } else if (i === prevIndex) {
        el.classList.remove("is-active");
        el.classList.add("is-under");
      } else {
        el.classList.remove("is-active");
      }
    });

    markerElements.forEach((el, i) => {
      const active = i === clamped;
      el.classList.toggle("is-active", active);
      el.setAttribute("aria-selected", active ? "true" : "false");
    });

    galleryCards.forEach((card, i) => {
      card.classList.toggle("is-current", i === clamped);
    });

    counterCurrent.textContent = String(clamped + 1).padStart(2, "0");

    if (!isPlaying) {
      progressFill.style.width = `${((clamped + 1) / PLATES.length) * 100}%`;
    }

    const applyCaption = () => {
      captionNumeral.textContent = plate.numeral;
      captionPlace.textContent = plate.place;
      captionTitle.textContent = plate.title;
      captionText.textContent = plate.text;
      captionReference.textContent = plate.reference;
      captionBox.classList.remove("is-swapping");
    };

    window.clearTimeout(captionSwapTimer);
    if (immediate || prevIndex === -1) {
      applyCaption();
    } else {
      captionBox.classList.add("is-swapping");
      captionSwapTimer = window.setTimeout(applyCaption, 220);
    }
  }

  function getTrackMetrics() {
    const rect = sequenceTrack.getBoundingClientRect();
    const trackTop = rect.top + window.scrollY;
    const scrollable = Math.max(1, sequenceTrack.offsetHeight - window.innerHeight);
    return { trackTop, scrollable };
  }

  function updateFromScroll() {
    if (isPlaying) return;
    const { trackTop, scrollable } = getTrackMetrics();
    const raw = (window.scrollY - trackTop) / scrollable;
    const progress = Math.max(0, Math.min(1, raw));
    const idx = Math.min(
      PLATES.length - 1,
      Math.max(0, Math.round(progress * (PLATES.length - 1)))
    );

    if (raw >= -0.05 && raw <= 1.05) {
      progressFill.style.width = `${Math.max(100 / PLATES.length, progress * 100)}%`;
    }

    renderPlate(Math.max(0, idx));
  }

  function scrollToPlate(index, instant = false) {
    const clamped = Math.max(0, Math.min(PLATES.length - 1, index));
    const { trackTop, scrollable } = getTrackMetrics();
    const segment = scrollable / Math.max(1, PLATES.length - 1);
    const targetY =
      PLATES.length === 1
        ? trackTop
        : trackTop + Math.round(clamped * segment);

    renderPlate(clamped, instant);
    window.scrollTo({
      top: targetY,
      behavior: instant ? "auto" : "smooth",
    });
  }

  function stepPlate(delta) {
    stopAutoPlay();
    const target = activeIndex + delta;
    if (target < 0) {
      document.getElementById("intro").scrollIntoView({ behavior: "smooth" });
      return;
    }
    if (target >= PLATES.length) {
      document.getElementById("epilogue").scrollIntoView({ behavior: "smooth" });
      return;
    }
    scrollToPlate(target);
  }

  // Smooth auto-play storybook mode
  function tickAutoPlayProgress() {
    if (!isPlaying) return;
    const elapsed = performance.now() - autoPlayStart;
    const localProgress = Math.min(1, elapsed / AUTO_PLAY_MS);
    const overall =
      ((Math.max(0, activeIndex) + localProgress) / PLATES.length) * 100;
    progressFill.style.width = `${overall}%`;
    autoPlayRaf = requestAnimationFrame(tickAutoPlayProgress);
  }

  function scheduleNextAutoPlate() {
    window.clearTimeout(autoPlayTimer);
    cancelAnimationFrame(autoPlayRaf);
    autoPlayStart = performance.now();
    autoPlayRaf = requestAnimationFrame(tickAutoPlayProgress);

    autoPlayTimer = window.setTimeout(() => {
      if (!isPlaying) return;
      if (activeIndex < PLATES.length - 1) {
        scrollToPlate(activeIndex + 1);
        scheduleNextAutoPlate();
      } else {
        stopAutoPlay();
        document.getElementById("epilogue").scrollIntoView({ behavior: "smooth" });
      }
    }, AUTO_PLAY_MS);
  }

  function startAutoPlay(fromBeginning = false) {
    isPlaying = true;
    btnPlay.classList.add("is-playing");
    btnPlay.setAttribute("aria-label", "Pause sequence");

    const startIdx = fromBeginning
      ? 0
      : activeIndex >= PLATES.length - 1
        ? 0
        : Math.max(0, activeIndex);

    scrollToPlate(startIdx);
    scheduleNextAutoPlate();
  }

  function stopAutoPlay() {
    if (!isPlaying) return;
    isPlaying = false;
    btnPlay.classList.remove("is-playing");
    btnPlay.setAttribute("aria-label", "Play sequence");
    window.clearTimeout(autoPlayTimer);
    cancelAnimationFrame(autoPlayRaf);
  }

  function toggleAutoPlay() {
    if (isPlaying) {
      stopAutoPlay();
    } else {
      startAutoPlay(false);
    }
  }

  // Focus / gallery controls
  function toggleFocusMode() {
    document.body.classList.toggle("focus-mode");
  }

  function toggleFullscreen() {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }

  function openGallery() {
    galleryModal.hidden = false;
    document.body.classList.add("modal-open");
    btnGalleryClose.focus();
  }

  function closeGallery() {
    galleryModal.hidden = true;
    document.body.classList.remove("modal-open");
  }

  // Ambient twinkling night sky & gentle warm golden motes
  function initSkyCanvas() {
    const canvas = document.getElementById("sky-canvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let width = 0;
    let height = 0;
    let stars = [];
    let motes = [];

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const starCount = Math.min(72, Math.floor((width * height) / 22000));
      stars = Array.from({ length: starCount }, () => ({
        x: Math.random() * width,
        y: Math.random() * height * 0.72,
        r: Math.random() * 1.15 + 0.3,
        phase: Math.random() * Math.PI * 2,
        speed: 0.4 + Math.random() * 1.1,
      }));

      const moteCount = Math.min(26, Math.floor(width / 55));
      motes = Array.from({ length: moteCount }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        r: Math.random() * 1.6 + 0.6,
        vy: 0.08 + Math.random() * 0.2,
        vx: (Math.random() - 0.5) * 0.14,
        alpha: 0.1 + Math.random() * 0.26,
      }));
    }

    function draw(time = 0) {
      ctx.clearRect(0, 0, width, height);
      const t = time * 0.001;

      for (const s of stars) {
        const twinkle = 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(t * s.speed + s.phase));
        ctx.fillStyle = `rgba(246, 238, 214, ${twinkle * 0.45})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      for (const m of motes) {
        if (!reduced) {
          m.y += m.vy;
          m.x += m.vx + Math.sin(t * 0.5 + m.y * 0.01) * 0.06;
          if (m.y > height + 8) {
            m.y = -8;
            m.x = Math.random() * width;
          }
          if (m.x < -8) m.x = width + 8;
          if (m.x > width + 8) m.x = -8;
        }
        ctx.fillStyle = `rgba(243, 220, 157, ${m.alpha})`;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
        ctx.fill();
      }

      if (!reduced) {
        requestAnimationFrame(draw);
      }
    }

    resize();
    draw(0);
    window.addEventListener("resize", resize);
  }

  // Event Wiring
  function bindEvents() {
    window.addEventListener(
      "scroll",
      () => {
        if (scrollRaf) return;
        scrollRaf = requestAnimationFrame(() => {
          updateFromScroll();
          scrollRaf = null;
        });
      },
      { passive: true }
    );

    // Stop auto-play if user manually scrolls via wheel or touch
    window.addEventListener("wheel", stopAutoPlay, { passive: true });
    window.addEventListener("touchmove", stopAutoPlay, { passive: true });

    btnBegin.addEventListener("click", () => {
      stopAutoPlay();
      scrollToPlate(0);
    });

    btnIntroPlay.addEventListener("click", () => {
      startAutoPlay(true);
    });

    btnPrev.addEventListener("click", () => stepPlate(-1));
    btnNext.addEventListener("click", () => stepPlate(1));
    edgePrev.addEventListener("click", () => stepPlate(-1));
    edgeNext.addEventListener("click", () => stepPlate(1));
    btnPlay.addEventListener("click", toggleAutoPlay);
    btnClean.addEventListener("click", toggleFocusMode);
    btnFullscreen.addEventListener("click", toggleFullscreen);

    btnReplay.addEventListener("click", () => {
      startAutoPlay(true);
    });

    btnGallery.addEventListener("click", openGallery);
    btnEpilogueGallery.addEventListener("click", openGallery);
    btnGalleryClose.addEventListener("click", closeGallery);

    galleryModal.addEventListener("click", (e) => {
      if (e.target.hasAttribute("data-close-gallery")) {
        closeGallery();
      }
    });

    document.addEventListener("fullscreenchange", () => {
      document.body.classList.toggle("is-fullscreen", Boolean(document.fullscreenElement));
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !galleryModal.hidden) {
        closeGallery();
        return;
      }

      if (["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement?.tagName)) {
        return;
      }

      switch (e.key) {
        case "ArrowRight":
          e.preventDefault();
          stepPlate(1);
          break;
        case "ArrowLeft":
          e.preventDefault();
          stepPlate(-1);
          break;
        case " ":
          if (galleryModal.hidden) {
            e.preventDefault();
            toggleAutoPlay();
          }
          break;
        case "g":
        case "G":
          if (galleryModal.hidden) openGallery();
          else closeGallery();
          break;
        case "h":
        case "H":
          toggleFocusMode();
          break;
        case "f":
        case "F":
          toggleFullscreen();
          break;
      }
    });
  }

  buildDom();
  renderPlate(0, true);
  bindEvents();
  initSkyCanvas();
})();
