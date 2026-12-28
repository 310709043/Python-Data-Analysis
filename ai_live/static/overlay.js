// 觀眾留言一律用 textContent 放進畫面，不會被當成 HTML 執行。
const $ = (s) => document.querySelector(s);
const muted = new URLSearchParams(location.search).has("mute");
let playing = null; // {id, start, seconds, parts, level()}
let audioCtx = null;

function clauses(text) {
  const raw = text.match(/[^，。！？!?；]+[，。！？!?；]*/g) || [text];
  const parts = [];
  for (const piece of raw) {
    const last = parts.length - 1;
    if (last >= 0 && !/[。！？!?]$/.test(parts[last]) && (parts[last] + piece).length <= 18) parts[last] += piece;
    else parts.push(piece);
  }
  return parts;
}

function stop() {
  if (playing?.audio) playing.audio.pause();
  $("#talk").classList.remove("on");
  playing = null;
}

function play(cur) {
  stop();
  const parts = clauses(cur.text);
  playing = { id: cur.id, start: performance.now() - cur.elapsed * 1000, seconds: cur.seconds, parts, level: null };
  if (cur.video) {
    const talk = $("#talk"), mine = playing;
    talk.muted = muted;
    talk.src = cur.video;
    if (cur.elapsed > 0.5) talk.currentTime = cur.elapsed;
    talk.onplaying = () => playing === mine && talk.classList.add("on");
    mine.audio = talk; // 停止時一起暫停
    talk.play().catch(() => {
      if (playing !== mine) return;
      talk.muted = true; // 一般瀏覽器先靜音播放，點一下才出聲
      talk.play().catch(() => {});
      document.addEventListener("click", () => { if (playing === mine) talk.muted = muted; }, { once: true });
    });
    return;
  }
  if (!cur.audio || muted) return;
  const me = playing;
  const audio = (me.audio = new Audio(cur.audio));
  if (cur.elapsed > 0.5) audio.currentTime = cur.elapsed;
  audio.play().then(() => {
    audioCtx ||= new AudioContext();
    const analyser = audioCtx.createAnalyser();
    analyser.fftSize = 512;
    audioCtx.createMediaElementSource(audio).connect(analyser).connect(audioCtx.destination);
    const buf = new Float32Array(analyser.fftSize);
    me.level = () => {
      analyser.getFloatTimeDomainData(buf);
      return Math.min(1, Math.sqrt(buf.reduce((s, v) => s + v * v, 0) / buf.length) * 6);
    };
  }).catch(() => {
    // 一般瀏覽器要先點一下頁面才准出聲；OBS 不受影響
    document.addEventListener("click", () => playing === me && me.audio.play(), { once: true });
  });
}

// 商品實拍影片：一律靜音，多支輪流播；播不出來的跳過，全部不行就退回照片
let films = { key: "", list: [], at: 0 };
function playFilm() {
  const film = $("#film");
  film.src = films.list[films.at];
  film.loop = films.list.length === 1;
  film.play().catch(() => {});
}
function showFilms(list) {
  const key = list.join();
  if (key !== films.key) {
    films = { key, list: [...list], at: 0 };
    if (list.length) playFilm();
    else { $("#film").removeAttribute("src"); $("#film").load(); }
  }
  const on = films.list.length > 0;
  $("#film").hidden = !on;
  $("#card").classList.toggle("film", on);
  return on;
}
$("#film").onended = () => { films.at = (films.at + 1) % films.list.length; playFilm(); };
$("#film").onerror = () => {
  if (!films.list.length) return;
  films.list.splice(films.at, 1);
  films.at %= films.list.length || 1;
  if (films.list.length) playFilm();
  else if (latest) render(latest);
};

let latest = null;
function setText(el, text) { if (el.textContent !== text) el.textContent = text; }

function render(s) {
  latest = s;
  document.body.className = s.mode === "assist" ? "assist" : s.product ? "" : "plain";
  document.body.classList.toggle("video", !!s.idle);
  document.body.classList.toggle("showing", !!s.current?.show);
  setText($("#badge"), `AI ${s.idle ? "虛擬" : ""}主播 ${s.host_name}｜${s.idle ? "影像與" : ""}語音由 AI 產生`);
  $("#live").hidden = !s.idle;
  if (s.idle) {
    const moving = /\.(mp4|webm)$/.test(s.idle), show = $(moving ? "#idle" : "#still");
    $("#idle").hidden = !moving;
    $("#still").hidden = moving;
    if (show.getAttribute("src") !== s.idle) {
      show.src = s.idle;
      if (moving) show.play().catch(() => {});
    }
  }

  for (const key of ["wall", "floor", "ink", "paper", "accent"]) {
    if (s.theme[key]) document.documentElement.style.setProperty("--" + key, s.theme[key]);
  }
  if (s.theme.background && !$("#set").style.backgroundImage) {
    $("#set").style.backgroundImage = `url("/images/${encodeURIComponent(s.theme.background)}")`;
  }

  $("#trial").hidden = !s.trial;

  const p = s.product;
  const filming = showFilms(p ? s.videos : []);
  $("#card").hidden = !p;
  if (p) {
    setText($("#card h1"), p.name);
    setText($("#code"), p.code ? `No. ${p.code}` : "");
    const src = p.image && !filming ? `/images/${encodeURIComponent(p.image)}` : "";
    $("#card").classList.toggle("photo", !!src);
    $("#photo").hidden = !src;
    if (src && $("#photo").getAttribute("src") !== src) $("#photo").src = src;
    const price = $("#price");
    price.textContent = p.price == null ? "" : `$${p.price.toLocaleString()}`;
    if (p.original_price > p.price) {
      const old = document.createElement("s");
      old.textContent = `$${p.original_price.toLocaleString()}`;
      price.append(old);
    }
    $("#specs").replaceChildren(...Object.entries(p.specs || {}).map(([k, v]) => {
      const spec = document.createElement("span");
      spec.textContent = `${k}：${v}`;
      return spec;
    }));
  }

  const q = s.shown || s.current?.question;
  $("#question").hidden = !q;
  if (q) { setText($("#question b"), q.author); setText($("#question span"), q.text); }

  if (!s.current) stop();
  else if (s.current.id !== playing?.id) play(s.current);
  liveCaption = s.mode === "assist" ? s.caption : "";
}

let liveCaption = "";
let nextBlink = 2000;
function frame(now) {
  let text = liveCaption, open = 0;
  if (playing) {
    const t = Math.min(1, (now - playing.start) / 1000 / playing.seconds);
    const total = playing.parts.reduce((n, c) => n + c.length, 0);
    let seen = 0;
    text = playing.parts.find((c) => (seen += c.length) / total >= t) || playing.parts.at(-1);
    open = t >= 1 ? 0 : playing.level ? playing.level() : 0.35 + 0.35 * Math.sin(now / 70);
  }
  text = text.replace(/[，；]$/, "");
  $("#caption").hidden = !text;
  setText($("#caption"), text);
  $("#mouth").setAttribute("ry", 3 + open * 20);
  $("#head").setAttribute("transform", `translate(0 ${Math.sin(now / 900) * 4}) rotate(${Math.sin(now / 1700) * 1.5} 200 340)`);
  if (now > nextBlink + 130) nextBlink = now + 2000 + Math.random() * 3000;
  const shut = now > nextBlink;
  $("#eyes").setAttribute("transform", shut ? "translate(0 209) scale(1 .1)" : "");
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
new EventSource("/events").onmessage = (e) => render(JSON.parse(e.data));
