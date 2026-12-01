(() => {
  "use strict";

  /* =========================================================
     VERIFIED LUNAR NEW YEAR DATES (2026–2031)
     Edit or add future years in YYYY-MM-DD format.
     ========================================================= */
  const DATES = {
    2026: "2026-02-17",
    2027: "2027-02-06",
    2028: "2028-01-26",
    2029: "2029-02-13",
    2030: "2030-02-03",
    2031: "2031-01-23"
  };

  /* Matching Zodiac Animal, Element & Hanzi Character */
  const ZODIAC = {
    2026: { animal: "Horse", element: "Fire", char: "馬" },
    2027: { animal: "Goat", element: "Fire", char: "羊" },
    2028: { animal: "Monkey", element: "Earth", char: "猴" },
    2029: { animal: "Rooster", element: "Earth", char: "雞" },
    2030: { animal: "Dog", element: "Metal", char: "狗" },
    2031: { animal: "Pig", element: "Metal", char: "豬" }
  };

  const FUN_FACTS = [
    "Lunar New Year begins on the second new moon after the winter solstice, kicking off 15 days of Spring Festival.",
    "Vibrant lion dances performed to rhythmic drums and cymbals are believed to chase away negativity and invite good luck.",
    "Red envelopes (hongbao / lai see) symbolize warm wishes, vitality, and shared blessings for the year ahead.",
    "Each Lunar New Year pairs one of 12 zodiac animals with one of five classical elements in a 60-year cycle.",
    "Plum and cherry blossoms blooming in late winter represent resilience, renewal, and fresh beginnings.",
    "The celebration culminates on the 15th night with the glowing Lantern Festival beneath the first full moon.",
    "Tap anywhere to burst golden fireworks and swirling pink cherry blossoms."
  ];

  const canvas = document.getElementById("bg-canvas");
  const ctx = canvas.getContext("2d");
  const zodiacChar = document.getElementById("zodiac-char");
  const zodiacText = document.getElementById("zodiac-text");
  const targetDateLabel = document.getElementById("target-date-label");
  const milestoneBadge = document.getElementById("milestone-badge");
  const finalPulseEl = document.getElementById("final-pulse");
  const progressFill = document.getElementById("progress-fill");
  const progressPercent = document.getElementById("progress-percent");
  const progressLabel = document.getElementById("progress-label");
  const factEl = document.getElementById("fact-text");
  const celebrationEl = document.getElementById("celebration");
  const celebrationTitle = document.getElementById("celebration-title");
  const stageEl = document.getElementById("stage");
  const soundBtn = document.getElementById("sound-btn");
  const shareBtn = document.getElementById("share-btn");
  const fullscreenBtn = document.getElementById("fullscreen-btn");
  const toastEl = document.getElementById("toast");

  const digitContainers = {
    days: document.getElementById("days-digits"),
    hours: document.getElementById("hours-digits"),
    minutes: document.getElementById("minutes-digits"),
    seconds: document.getElementById("seconds-digits")
  };

  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const params = new URLSearchParams(window.location.search);
  const testSeconds = parseInt(params.get("test"), 10);
  const isTestMode = Number.isFinite(testSeconds) && testSeconds > 0;
  const testTargetMs = isTestMode ? Date.now() + testSeconds * 1000 : null;
  const testStartMs = isTestMode ? Date.now() : null;
  let celebrationTriggered = false;

  function parseLocalDate(str) {
    const [y, m, d] = str.split("-").map(Number);
    return new Date(y, m - 1, d, 0, 0, 0, 0);
  }
  function formatFriendlyDate(date) {
    return date.toLocaleDateString(undefined, { month: "long", day: "numeric", year: "numeric" });
  }

  function getTargetInfo(now) {
    const entries = Object.keys(DATES).map(Number).sort((a, b) => a - b).map((y) => ({ year: y, date: parseLocalDate(DATES[y]) }));
    if (isTestMode) {
      const nextReal = entries.find((e) => e.date > now) || entries[entries.length - 1];
      return {
        isCelebration: testTargetMs - now.getTime() <= 0,
        target: new Date(testTargetMs),
        prev: new Date(testStartMs),
        year: nextReal.year
      };
    }
    for (let i = 0; i < entries.length; i++) {
      const start = entries[i].date;
      const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 1);
      const prev = i > 0 ? entries[i - 1].date : new Date(start.getFullYear() - 1, 0, 29);
      if (now >= start && now < end) return { isCelebration: true, target: start, prev, year: entries[i].year };
      if (now < start) return { isCelebration: false, target: start, prev, year: entries[i].year };
    }
    const last = entries[entries.length - 1].date;
    const next = new Date(last.getTime() + 354 * 86400000);
    return { isCelebration: false, target: next, prev: last, year: next.getFullYear() };
  }

  const prevStrings = { days: "", hours: "", minutes: "", seconds: "" };
  function renderDigits(unit, valueStr) {
    const container = digitContainers[unit];
    const prev = prevStrings[unit];
    if (prev === valueStr) return;

    if (container.children.length !== valueStr.length) {
      container.innerHTML = "";
      for (let i = 0; i < valueStr.length; i++) {
        const slot = document.createElement("span");
        slot.className = "digit-slot";
        const ch = document.createElement("span");
        ch.className = "digit-char active";
        ch.textContent = valueStr[i];
        slot.appendChild(ch);
        container.appendChild(slot);
      }
      prevStrings[unit] = valueStr;
      return;
    }

    for (let i = 0; i < valueStr.length; i++) {
      if (prev[i] === valueStr[i]) continue;
      const slot = container.children[i];
      if (prefersReducedMotion) { slot.firstChild.textContent = valueStr[i]; continue; }
      slot.querySelectorAll(".digit-char").forEach((el) => {
        el.classList.remove("active", "enter");
        el.classList.add("exit");
        setTimeout(() => el.remove(), 360);
      });
      const nextEl = document.createElement("span");
      nextEl.className = "digit-char enter";
      nextEl.textContent = valueStr[i];
      slot.appendChild(nextEl);
      void nextEl.offsetHeight;
      nextEl.classList.remove("enter");
      nextEl.classList.add("active");
    }
    prevStrings[unit] = valueStr;
  }

  /* Web Audio: Pentatonic Guzheng / Gong Chime */
  let audioCtx = null;
  let soundEnabled = false;
  function ensureAudio() {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) audioCtx = new AC();
    }
    if (audioCtx && audioCtx.state === "suspended") audioCtx.resume();
  }

  function playPentatonic(freq, delay = 0, vol = 0.055) {
    if (!soundEnabled || !audioCtx) return;
    const t = audioCtx.currentTime + delay;
    const osc = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.85);
    osc.connect(g);
    g.connect(audioCtx.destination);
    osc.start(t);
    osc.stop(t + 0.9);
  }

  function playLunarChime() {
    const scale = [523.25, 587.33, 659.25, 783.99, 880, 1046.5];
    const f = scale[Math.floor(Math.random() * scale.length)];
    playPentatonic(f, 0, 0.055);
    playPentatonic(f * 1.5, 0.07, 0.032);
  }

  /* Cherry Blossoms + Gold Fireworks Canvas */
  let w = 0, h = 0, dpr = 1;
  const mouse = { x: -9999, y: -9999, active: false };
  const petals = [];
  const sparks = [];

  function resize() {
    w = window.innerWidth;
    h = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function createBlossom(randomY = false) {
    return {
      x: Math.random() * w,
      y: randomY ? Math.random() * h : -14,
      r: 3.5 + Math.random() * 5,
      vy: 0.45 + Math.random() * 1.0,
      vx: 0.25 + Math.random() * 0.4,
      rot: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 0.04,
      phase: Math.random() * Math.PI * 2,
      color: Math.random() < 0.72 ? "#ffb7cf" : "#ffe69b",
      alpha: 0.35 + Math.random() * 0.45
    };
  }

  function initBlossoms() {
    petals.length = 0;
    const count = prefersReducedMotion ? 16 : 56;
    for (let i = 0; i < count; i++) petals.push(createBlossom(true));
  }

  function launchLunarFirework(x, y, count = 40) {
    const palette = ["#ffe699", "#f7cf6a", "#ff4757", "#ffb7cf", "#ffffff"];
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.25;
      const spd = 1.8 + Math.random() * 5.2;
      sparks.push({
        x, y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        life: 1,
        decay: 0.015 + Math.random() * 0.014,
        size: 1.8 + Math.random() * 2.5,
        color: palette[Math.floor(Math.random() * palette.length)]
      });
    }
  }

  let frame = 0;
  function animate() {
    frame++;
    ctx.clearRect(0, 0, w, h);

    for (let i = 0; i < petals.length; i++) {
      const p = petals[i];
      if (!prefersReducedMotion) {
        p.y += p.vy;
        p.x += p.vx + Math.sin(frame * 0.018 + p.phase) * 0.7;
        p.rot += p.vRot;
        if (mouse.active) {
          const dx = p.x - mouse.x;
          const dy = p.y - mouse.y;
          const d = Math.hypot(dx, dy);
          if (d < 130 && d > 1) {
            p.x += (dx / d) * (1 - d / 130) * 2.4;
            p.y += (dy / d) * (1 - d / 130) * 2.4;
          }
        }
        if (p.y > h + 18) petals[i] = createBlossom(false);
        if (p.x > w + 18) p.x = -12;
      }
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.globalAlpha = p.alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.ellipse(0, 0, p.r, p.r * 0.62, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i];
      s.x += s.vx;
      s.y += s.vy;
      s.vy += 0.05;
      s.vx *= 0.975;
      s.life -= s.decay;
      if (s.life <= 0) { sparks.splice(i, 1); continue; }
      ctx.globalAlpha = s.life;
      ctx.fillStyle = s.color;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    if (!prefersReducedMotion) {
      const rate = celebrationTriggered ? 28 : 130;
      if (frame % rate === 0) {
        launchLunarFirework(w * (0.16 + Math.random() * 0.68), h * (0.14 + Math.random() * 0.36), celebrationTriggered ? 50 : 30);
      }
    }
    requestAnimationFrame(animate);
  }

  let factIdx = 0;
  factEl.textContent = FUN_FACTS[0];
  setInterval(() => {
    factIdx = (factIdx + 1) % FUN_FACTS.length;
    factEl.classList.add("fading");
    setTimeout(() => {
      factEl.textContent = FUN_FACTS[factIdx];
      factEl.classList.remove("fading");
    }, prefersReducedMotion ? 0 : 300);
  }, 6000);

  let lastFinalSec = null;
  function tick() {
    const now = new Date();
    const info = getTargetInfo(now);
    const z = ZODIAC[info.year] || { animal: "Dragon", element: "Golden", char: "龍" };
    zodiacChar.textContent = z.char;
    zodiacText.textContent = `${info.year} · Year of the ${z.element} ${z.animal}`;

    if (info.isCelebration) {
      if (!celebrationTriggered) {
        celebrationTriggered = true;
        document.body.classList.remove("final-ten");
        celebrationTitle.textContent = `Happy Year of the ${z.animal}!`;
        celebrationEl.hidden = false;
        stageEl.style.opacity = "0.14";
        progressFill.style.width = "100%";
        progressPercent.textContent = "100%";
        [523.25, 659.25, 783.99, 880, 1046.5].forEach((f, i) => playPentatonic(f, i * 0.12, 0.07));
        if (!prefersReducedMotion) {
          launchLunarFirework(w * 0.3, h * 0.3, 56);
          launchLunarFirework(w * 0.7, h * 0.3, 56);
        }
      }
      return;
    }

    if (celebrationTriggered) {
      celebrationTriggered = false;
      celebrationEl.hidden = true;
      stageEl.style.opacity = "1";
    }

    targetDateLabel.textContent = isTestMode
      ? `Test Mode (${testSeconds}s Preview)`
      : formatFriendlyDate(info.target);

    const diffMs = Math.max(0, info.target.getTime() - now.getTime());
    const totalSec = Math.ceil(diffMs / 1000);
    const days = Math.floor(diffMs / 86400000);
    const hours = Math.floor((diffMs / 3600000) % 24);
    const minutes = Math.floor((diffMs / 60000) % 60);
    const seconds = Math.floor((diffMs / 1000) % 60);

    const p2 = (n) => String(n).padStart(2, "0");
    renderDigits("days", days >= 100 ? String(days) : p2(days));
    renderDigits("hours", p2(hours));
    renderDigits("minutes", p2(minutes));
    renderDigits("seconds", p2(seconds));

    const span = Math.max(1, info.target.getTime() - info.prev.getTime());
    const pct = Math.min(100, Math.max(0, ((now.getTime() - info.prev.getTime()) / span) * 100));
    progressFill.style.width = `${pct.toFixed(2)}%`;
    progressPercent.textContent = `${pct.toFixed(1)}%`;
    progressLabel.textContent = isTestMode ? "Spring Festival preview" : `Approaching Year of the ${z.animal}`;

    if (totalSec <= 10 && totalSec > 0) {
      milestoneBadge.textContent = "Final 10 Seconds — Ring the Gong!";
      milestoneBadge.hidden = false;
      document.body.classList.add("final-ten");
      if (lastFinalSec !== totalSec) {
        lastFinalSec = totalSec;
        finalPulseEl.textContent = String(totalSec);
        finalPulseEl.classList.remove("pop");
        void finalPulseEl.offsetWidth;
        finalPulseEl.classList.add("pop");
        playPentatonic(523.25 + (10 - totalSec) * 35, 0, 0.06);
      }
    } else {
      document.body.classList.remove("final-ten");
      lastFinalSec = null;
      if ([100, 50, 10, 1].includes(days)) {
        milestoneBadge.textContent = days === 1 ? "Lunar New Year Is Tomorrow!" : `${days} Days Until Lunar New Year`;
        milestoneBadge.hidden = false;
      } else {
        milestoneBadge.hidden = true;
      }
    }
  }

  let toastTimer = null;
  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("show"), 2200);
  }

  soundBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    soundEnabled = !soundEnabled;
    soundBtn.setAttribute("aria-pressed", String(soundEnabled));
    soundBtn.title = soundEnabled ? "Sound: On" : "Sound: Off";
    if (soundEnabled) { ensureAudio(); playLunarChime(); showToast("Pentatonic chimes enabled"); }
    else showToast("Sound muted");
  });

  shareBtn.addEventListener("click", async (e) => {
    e.stopPropagation();
    try { await navigator.clipboard.writeText(window.location.href); showToast("Lunar New Year link copied!"); }
    catch { showToast("Copy URL from address bar"); }
  });

  fullscreenBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
    else document.exitFullscreen?.().catch(() => {});
  });
  document.addEventListener("fullscreenchange", () => document.body.classList.toggle("is-fullscreen", Boolean(document.fullscreenElement)));

  window.addEventListener("pointermove", (e) => { mouse.x = e.clientX; mouse.y = e.clientY; mouse.active = true; });
  window.addEventListener("pointerleave", () => { mouse.active = false; });
  window.addEventListener("pointerdown", (e) => {
    if (e.target.closest(".controls")) return;
    launchLunarFirework(e.clientX, e.clientY, 40);
    if (soundEnabled) { ensureAudio(); playLunarChime(); }
  });
  window.addEventListener("resize", () => { resize(); initBlossoms(); });

  resize();
  initBlossoms();
  animate();
  tick();
  setInterval(tick, 200);
})();
