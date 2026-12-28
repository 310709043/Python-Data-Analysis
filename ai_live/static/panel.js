const $ = (s) => document.querySelector(s);
const NAMES = { youtube: "YouTube", tiktok: "TikTok", facebook: "Facebook", instagram: "Instagram", shopee: "蝦皮", manual: "測試" };
let state = null;

function el(tag, props = {}, ...kids) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...kids);
  return node;
}
let hideTimer;
function message(text) {
  $("#message").textContent = text;
  $("#message").hidden = !text;
  clearTimeout(hideTimer);
  if (text) hideTimer = setTimeout(() => message(""), 12000);
}
async function post(path, body = {}) {
  try {
    const res = await fetch("/api/" + path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    if (!res.ok) throw new Error((await res.json()).error);
    message("");
    return true;
  } catch (e) {
    message(e instanceof TypeError ? "連不到控制台程式，請確認終端機還開著" : e.message);
    return false;
  }
}
const mode = () => $("[name=mode]:checked")?.value;
const platforms = () => [...document.querySelectorAll("#platforms input:checked")].map((i) => i.value);

function advice() {
  const m = mode(), p = platforms(), notes = [];
  if (p.includes("tiktok") && m !== "assist") notes.push("TikTok 賣家規範禁止直播使用 AI 語音，請改用「真人＋AI 助手」。");
  if (p.includes("shopee") && m !== "assist") notes.push("查不到蝦皮對 AI 主播的明確規定，開播前請先問蝦皮客服。");
  if (m === "auto") notes.push("範例內容只夠播幾分鐘，長時間播放前請放入足夠的原創文章。");
  $("#advice").textContent = notes.join("");
  $("#speech").hidden = $("#review").hidden = m === "assist";
  $("#helper").hidden = m !== "assist";
}

// 使用者正在改字時不重畫清單，免得打到一半被清掉
let pendingKey = "";
function drawPending(list) {
  const key = list.map((p) => p.id).join();
  if (key === pendingKey) return;
  const drafts = Object.fromEntries([...document.querySelectorAll("#pending textarea")].map((t) => [t.dataset.id, t.value]));
  const focus = document.activeElement?.dataset?.id;
  pendingKey = key;
  $("#pending").replaceChildren(...list.map((p) => {
    const box = el("textarea", { value: drafts[p.id] ?? p.text, ariaLabel: "回答內容" });
    box.dataset.id = p.id;
    return el("li", {}, el("p", { className: "soft", textContent: `${p.question.author}：${p.question.text}` }), box,
      el("div", { className: "row" },
        el("button", { className: "main", textContent: "說出去", onclick: () => post("review", { id: p.id, approve: true, text: box.value }) }),
        el("button", { textContent: "不要說", onclick: () => post("review", { id: p.id, approve: false }) })));
  }));
  if (focus) document.querySelector(`#pending [data-id="${focus}"]`)?.focus();
}

let chatKey = "";
function drawChat(s) {
  const key = JSON.stringify([s.chat, s.mode, s.running, s.shown?.id]);
  if (key === chatKey) return;
  chatKey = key;
  if (!s.chat.length) return $("#chat").replaceChildren(el("li", { className: "soft", textContent: "還沒有留言。可以用上面的「測試」輸入「咖啡多少錢？」試試看。" }));
  $("#chat").replaceChildren(...s.chat.toReversed().map((c) => {
    const li = el("li", {}, el("span", { className: "soft", textContent: `${NAMES[c.platform] || c.platform}｜${c.author}　` }), c.text);
    if (c.suggestion) li.append(el("p", { className: "suggest", textContent: c.suggestion }));
    const row = el("div", { className: "row" });
    if (c.status) row.append(el("span", { className: "soft", textContent: c.status }));
    if (s.running) row.append(el("button", { textContent: s.mode === "assist" ? "給我建議" : "回答這則", onclick: () => post("answer", { id: c.id }) }));
    if (s.mode === "assist") row.append(el("button", { textContent: s.shown?.id === c.id ? "收起" : "顯示在畫面", onclick: () => post("show", { id: s.shown?.id === c.id ? null : c.id }) }));
    li.append(row);
    return li;
  }));
}

function render(s) {
  if (!state || s.mode !== state.mode || String(s.platforms) !== String(state.platforms)) {
    $(`[name=mode][value=${s.mode}]`).checked = true;
    document.querySelectorAll("#platforms input").forEach((i) => (i.checked = s.platforms.includes(i.value)));
    state = s;
    advice();
  }
  state = s;
  $("#status").textContent = s.running ? "進行中" : "已停止";
  $("#engines").textContent = [s.trial && "試播中：目前是測試價，不能正式開播", s.notice, s.llm ? `AI：${s.llm}` : "AI 自由回答未開啟，只回答商品資料和常見問答", s.error].filter(Boolean).join("　");
  $("#stop").disabled = !s.running;
  $("#skip").disabled = !s.current;
  $("#start").textContent = s.running ? "套用並重新開始" : "開始";
  $("#now").textContent = s.current?.text || (s.running ? "準備下一段…" : "還沒開始");
  $("#approve").checked = s.approve;
  $("#yt").textContent = s.youtube;
  drawPending(s.pending);
  drawChat(s);
}

document.addEventListener("change", (e) => e.target.closest("fieldset") && advice());
$("#start").onclick = () => post("start", { mode: mode(), platforms: platforms() });
$("#stop").onclick = () => post("stop");
$("#skip").onclick = () => post("skip");
$("#reload").onclick = async () => { if (await post("reload")) loadScript(); };
$("#approve").onchange = (e) => post("approve", { value: e.target.checked });
$("#unshow").onclick = () => post("show", { id: null });
$("#ytoff").onclick = () => post("youtube");
$("#ytform").onsubmit = (e) => { e.preventDefault(); if ($("#yturl").value.trim()) post("youtube", { url: $("#yturl").value }); };
$("#sayform").onsubmit = async (e) => { e.preventDefault(); if (await post("say", { text: $("#say").value })) $("#say").value = ""; };
$("#chatform").onsubmit = async (e) => {
  e.preventDefault();
  if (await post("chat", { platform: $("#from").value, text: $("#text").value })) $("#text").value = "";
};

const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
let rec = null, captionTimer;
$("#mic").onclick = () => {
  if (!Recognition) return message("這個瀏覽器不支援語音辨識，請用 Chrome 開啟控制台");
  if (rec) { const r = rec; rec = null; r.stop(); post("caption", { text: "" }); $("#mic").textContent = "開始即時字幕"; return; }
  const me = (rec = new Recognition());
  Object.assign(me, { lang: "zh-TW", continuous: true, interimResults: true });
  me.onresult = (e) => {
    const text = [...e.results].slice(e.resultIndex).map((r) => r[0].transcript).join("");
    clearTimeout(captionTimer);
    captionTimer = setTimeout(() => post("caption", { text: text.slice(-36) }), 150);
  };
  me.onerror = (e) => {
    if (e.error === "no-speech") return;
    message(e.error === "not-allowed" ? "瀏覽器沒有麥克風權限" : `語音辨識中斷：${e.error}`);
    if (e.error === "not-allowed") { rec = null; $("#mic").textContent = "開始即時字幕"; }
  };
  me.onend = () => rec === me && setTimeout(() => rec === me && me.start(), 300); // Chrome 會自動斷線，要重接
  me.start();
  $("#mic").textContent = "停止即時字幕";
};

const loadScript = () => fetch("/api/script").then((r) => r.json()).then((d) => ($("#script").textContent = d.text)).catch(() => {});
loadScript();
new EventSource("/events").onmessage = (e) => render(JSON.parse(e.data));
