/* Birthday Surprise - front-end logic (texts live in js/config.js) */
const $ = (s, r = document) => r.querySelector(s);

const cfg = window.CARD_CONFIG;
let current = 0;
const scenes = [...document.querySelectorAll(".scene")];
const dots = $("#dots");
scenes.forEach(() => dots.appendChild(document.createElement("i")));

function go(n) {
  if (booted && n !== current) sfx.whoosh();
  current = n;
  scenes.forEach((s, i) => s.classList.toggle("active", i === n));
  [...dots.children].forEach((d, i) => d.classList.toggle("on", i === n));
}

/* ---------- sound effects (synthesized with Web Audio - no audio files needed) ---------- */
let actx = null, master = null, noiseBuf = null, sfxOn = true, booted = false;

function ctx() {
  if (!actx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    actx = new AC();
    master = actx.createDynamicsCompressor();
    master.connect(actx.destination);
  }
  if (actx.state === "suspended") actx.resume();
  return actx;
}
function tone(freq, { dur = 0.2, type = "sine", vol = 0.18, delay = 0, slideTo = null, attack = 0.01 } = {}) {
  const c = sfxOn && ctx(); if (!c) return;
  const t0 = c.currentTime + delay, o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t0);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + attack + dur);
  o.connect(g); g.connect(master); o.start(t0); o.stop(t0 + attack + dur + 0.05);
}
function noise({ dur = 0.2, vol = 0.15, delay = 0, type = "bandpass", freq = 1000, freqTo = null, q = 1, attack = 0.01 } = {}) {
  const c = sfxOn && ctx(); if (!c) return;
  if (!noiseBuf) {
    noiseBuf = c.createBuffer(1, c.sampleRate, c.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const t0 = c.currentTime + delay, src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
  src.buffer = noiseBuf; src.loop = true;
  f.type = type; f.Q.value = q; f.frequency.setValueAtTime(freq, t0);
  if (freqTo) f.frequency.exponentialRampToValueAtTime(freqTo, t0 + attack + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + attack + dur);
  src.connect(f); f.connect(g); g.connect(master); src.start(t0); src.stop(t0 + attack + dur + 0.05);
}

const sfx = {
  click()   { tone(880, { dur: 0.06, type: "triangle", vol: 0.12 }); },
  whoosh()  { noise({ dur: 0.35, freq: 400, freqTo: 2500, q: 0.8, vol: 0.10, attack: 0.08 }); },
  swoosh()  { noise({ dur: 0.22, freq: 1800, freqTo: 500, q: 0.8, vol: 0.12 }); },
  sparkle() { [1046, 1318, 1568, 2093].forEach((f, i) => tone(f, { dur: 0.25, vol: 0.11, delay: i * 0.07 })); },
  open()    { sfx.sparkle(); noise({ dur: 0.3, freq: 600, freqTo: 3000, vol: 0.08, attack: 0.1 }); },
  unlock()  { tone(600, { dur: 0.05, type: "square", vol: 0.06 }); tone(950, { dur: 0.07, type: "square", vol: 0.06, delay: 0.09 }); },
  pop() {
    const f = 500 + Math.random() * 300;
    noise({ dur: 0.05, type: "highpass", freq: 1500, vol: 0.22 });
    tone(f, { dur: 0.1, slideTo: f * 2.5, vol: 0.16 });
  },
  slice() {
    noise({ dur: 0.28, type: "highpass", freq: 3000, freqTo: 6500, vol: 0.12 });
    tone(1400, { dur: 0.22, slideTo: 400, type: "sawtooth", vol: 0.04 });
  },
  cheer() {
    noise({ dur: 1.5, attack: 0.2, freq: 1400, freqTo: 2200, q: 0.6, vol: 0.12 });
    noise({ dur: 1.5, attack: 0.25, freq: 700, freqTo: 1000, q: 0.7, vol: 0.09 });
    for (let i = 0; i < 16; i++)
      noise({ dur: 0.04, freq: 2500, q: 1.2, vol: 0.16, delay: 0.25 + i * 0.07 + Math.random() * 0.05 });
    [523, 659, 784, 1047].forEach((f, i) => tone(f, { dur: 0.28, type: "triangle", vol: 0.13, delay: i * 0.1 }));
    [523, 659, 784].forEach(f => tone(f, { dur: 0.8, type: "triangle", vol: 0.09, delay: 0.45 }));
  },
  wish()    { sfx.sparkle(); tone(1568, { dur: 0.9, vol: 0.07, delay: 0.3 }); },
  fanfare() {
    [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, { dur: 0.3, type: "triangle", vol: 0.14, delay: i * 0.1 }));
    [523, 659, 784, 1047].forEach(f => tone(f, { dur: 1.1, type: "triangle", vol: 0.09, delay: 0.55 }));
    setTimeout(sfx.sparkle, 600);
  }
};

// click sound on every button + mute switch
document.addEventListener("pointerdown", e => { if (e.target.closest(".btn")) sfx.click(); }, true);
$("#sfxBtn").addEventListener("click", () => {
  sfxOn = !sfxOn;
  $("#sfxBtn .ico").textContent = sfxOn ? "🔊" : "🔇";
  $("#sfxBtn").classList.toggle("off", !sfxOn);
  if (sfxOn) sfx.click();
});

/* ---------- background hearts & confetti ---------- */
setInterval(() => {
  const h = document.createElement("span");
  h.className = "heart"; h.textContent = "♥";
  h.style.left = Math.random() * 100 + "vw";
  h.style.fontSize = 10 + Math.random() * 22 + "px";
  h.style.animationDuration = 6 + Math.random() * 6 + "s";
  $("#hearts").appendChild(h);
  setTimeout(() => h.remove(), 12500);
}, 450);

function confetti(n = 70) {
  const colors = ["#2f80ed", "#f5b81c", "#8cbfff", "#fff", "#a5b4fc", "#67c7f5"];
  for (let i = 0; i < n; i++) {
    const c = document.createElement("i");
    c.className = "confetti";
    c.style.left = Math.random() * 100 + "vw";
    c.style.background = colors[i % colors.length];
    c.style.animationDuration = 2 + Math.random() * 2.5 + "s";
    c.style.animationDelay = Math.random() * 0.6 + "s";
    document.body.appendChild(c);
    setTimeout(() => c.remove(), 5500);
  }
}

/* ---------- generic drag helper ---------- */
function drag(el, { start, move, end }) {
  el.addEventListener("pointerdown", e => {
    el.setPointerCapture(e.pointerId);
    const x0 = e.clientX, y0 = e.clientY;
    start && start(e);
    const mv = ev => move(ev.clientX - x0, ev.clientY - y0, ev);
    const up = ev => {
      el.removeEventListener("pointermove", mv);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
      end && end(ev.clientX - x0, ev.clientY - y0, ev);
    };
    el.addEventListener("pointermove", mv);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
  });
}
const onActivate = (el, fn) => {
  el.addEventListener("click", fn);
  el.addEventListener("keydown", e => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), fn()));
};

/* ---------- scene 1: envelope ---------- */
function initEnvelope() {
  const env = $("#envelope");
  onActivate(env, () => {
    if (env.classList.contains("open")) return;
    env.classList.add("open"); sfx.open();
    $("#envHint").textContent = "Open! Press the button to continue... ✨";
    setTimeout(() => $("#btnStart").classList.remove("hidden"), 1000);
  });
  $("#btnStart").onclick = () => go(1);
}

/* ---------- scene 2: diary ---------- */
function initDiary() {
  $("#diaryPage").innerHTML = cfg.diary.map(l => `<p style="transition-delay:${0.4}s">${l}</p>`).join("");
  const d = $("#diary");
  onActivate(d, () => {
    if (d.classList.contains("open")) return;
    $(".lock", d).textContent = "🔓"; sfx.unlock(); setTimeout(sfx.swoosh, 450);
    setTimeout(() => d.classList.add("open"), 350);
    [...d.querySelectorAll("p")].forEach((p, i) => p.style.transitionDelay = 0.9 + i * 0.35 + "s");
    setTimeout(() => $("#btnDiaryNext").classList.remove("hidden"), 2200);
  });
  $("#btnDiaryNext").onclick = () => go(2);
}

/* ---------- scene 3: polaroid stack ---------- */
function initStack() {
  const stack = $("#stack");
  const cards = cfg.photos.map((p, i) => {
    const el = document.createElement("div");
    el.className = "polaroid";
    el.innerHTML = `<img src="${p.src}" alt=""><p>${p.caption}</p>`;
    stack.appendChild(el);
    return el;
  });
  let order = [...cards]; // last = top
  const layout = () => order.forEach((el, i) => {
    const depth = order.length - 1 - i;
    el.style.zIndex = i;
    el.style.transform = `translate(${depth * 6}px,${depth * 4}px) rotate(${depth ? (depth % 2 ? 3 : -3) * depth : 0}deg)`;
  });
  layout();
  cards.forEach(el => drag(el, {
    start: () => { if (el !== order[order.length - 1]) return; el.classList.add("drag"); },
    move: (dx, dy) => { if (!el.classList.contains("drag")) return; el.style.transform = `translate(${dx}px,${dy}px) rotate(${dx / 12}deg)`; },
    end: (dx, dy) => {
      if (!el.classList.contains("drag")) return;
      el.classList.remove("drag");
      if (Math.hypot(dx, dy) > 90) { // throw to the back
        order.pop(); order.unshift(el); sfx.swoosh();
        el.style.transform = `translate(${dx * 2}px,${dy * 2}px) rotate(${dx / 6}deg)`;
        setTimeout(layout, 220);
      } else layout();
    }
  }));
  $("#btnMemNext").onclick = () => go(3);
}

/* ---------- cake helper: split a cake into two halves ---------- */
function splitCake(wrap, animate) {
  const cake = wrap.querySelector(".cake");
  if (!cake || wrap.querySelector(".half")) return;
  const mk = side => { const h = cake.cloneNode(true); h.classList.add("half", side); wrap.appendChild(h); return h; };
  const l = mk("l"), r = mk("r");
  cake.style.visibility = "hidden";
  const apart = () => { l.classList.add("apart"); r.classList.add("apart"); };
  if (animate) requestAnimationFrame(() => requestAnimationFrame(apart));
  else { l.style.transition = r.style.transition = "none"; apart(); }
}

/* ---------- scene 4: cut the cake ---------- */
function initCake() {
  const slider = $("#slider"), knob = $("#knob"), wrap = $("#cakeCut"), line = $("#cutLine");
  let done = false, p = 0;
  const setProgress = x => {
    const r = slider.getBoundingClientRect();
    const max = r.width - knob.offsetWidth - 6;
    const pos = Math.max(0, Math.min(max, x - r.left - knob.offsetWidth / 2));
    knob.style.left = 3 + pos + "px";
    p = max > 0 ? pos / max : 0;
    line.style.height = p * 100 + "%";
  };
  const finish = () => {
    done = true; setProgress(1e6);
    slider.classList.add("done"); wrap.classList.add("done");
    $("#sliderText").textContent = "The cake is cut! 🎉";
    sfx.slice();
    setTimeout(() => { splitCake(wrap, true); confetti(60); sfx.cheer(); }, 250);
    setTimeout(() => $("#btnCakeNext").classList.remove("hidden"), 1300);
  };
  drag(slider, {
    start: e => { if (done) return; knob.style.transition = "none"; setProgress(e.clientX); },
    move: (dx, dy, ev) => { if (!done) setProgress(ev.clientX); },
    end: () => {
      if (done) return;
      if (p >= 0.85) finish();
      else { knob.style.transition = ".3s"; knob.style.left = "3px"; line.style.height = "0"; p = 0; }
    }
  });
  $("#btnCakeNext").onclick = () => go(4);
}

/* ---------- scene 5: make a wish ---------- */
function initWish() {
  const cake = $("#wishCake") || $("[data-scene='4'] .cake");
  $("#btnWish").onclick = () => {
    const wish = $("#wishInput").value.trim();
    if (!wish) { $("#wishInput").focus(); $("#wishInput").placeholder = "Write your wish here..."; return; }
    confetti(60); sfx.wish();
    $("#wishTitle").textContent = "Your wish is saved in my heart!";
    $("#wishSub").textContent = "May all your wishes come true 💙";
    setTimeout(() => go(5), 1600);
  };
}

/* ---------- scene 6: floating wishes ---------- */
function initBubbles() {
  const box = $("#bubbleBox"), note = $("#noteText");
  $("#closing").textContent = cfg.closing + " ♥";
  cfg.bubbles.forEach((b, i) => {
    const el = document.createElement("div");
    el.className = "bubble"; el.textContent = b.label;
    el.style.left = 6 + (i % 3) * 32 + Math.random() * 6 + "%";
    el.style.top = 10 + Math.floor(i / 3) * 48 + Math.random() * 14 + "%";
    el.style.animationDelay = -Math.random() * 3 + "s";
    el.onclick = () => {
      el.classList.add("pop"); sfx.pop(); setTimeout(() => el.remove(), 380);
      note.textContent = b.message;
    };
    box.appendChild(el);
  });
  $("#btnBubbleNext").onclick = () => go(6);
}

/* ---------- scene 7: gift ---------- */
function initGift() {
  const g = $("#gift");
  $("#giftTitle").textContent = cfg.gift.title;
  $("#giftText").textContent = cfg.gift.message;
  onActivate(g, () => {
    if (g.classList.contains("open")) return;
    g.classList.add("open"); confetti(120); sfx.fanfare();
    setTimeout(() => { g.classList.add("hidden"); $("#reveal").classList.remove("hidden"); }, 900);
  });
  $("#btnReplay").onclick = () => location.reload();
}

/* ---------- boot ---------- */
(function () {
  $("#recipient").textContent = cfg.recipient;
  $("#letterText").textContent = cfg.letter;
  splitCake($("[data-scene='4'] .cake-wrap"), false);
  initEnvelope(); initDiary(); initStack(); initCake(); initWish(); initBubbles(); initGift();
  go(0);
  booted = true;
})();

/* ---------- looping background music ---------- */
const bgm = $("#bgm"), musicBtn = $("#musicBtn");
let wantMusic = true;
bgm.volume = 0.5;                                   // 0 to 1

document.addEventListener("pointerdown", () => {    // starts on the first tap
  if (wantMusic && bgm.paused) bgm.play().catch(() => {});
});
bgm.addEventListener("play",  () => { $("#musicBtn .ico").textContent = "🎵"; musicBtn.classList.remove("off"); });
bgm.addEventListener("pause", () => { $("#musicBtn .ico").textContent = "🔇"; musicBtn.classList.add("off"); });
musicBtn.addEventListener("click", () => {
  if (bgm.paused) { wantMusic = true;  bgm.play().catch(() => {}); }
  else            { wantMusic = false; bgm.pause(); }
});
