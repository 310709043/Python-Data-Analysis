let shop = null, editing = null; // editing：正在編輯的商品 key，"" 是新增

const media = (p) => (p.image ? "/images/" + encodeURIComponent(p.image) : "");
const number = (input) => {
  if (input.validity.badInput) throw new Error("請填數字");
  return input.value.trim() === "" ? null : Number(input.value);
};
const find = (key) => shop.products.find((p) => p.key === key);

let savedTimer;
function saved(text = "已儲存") {
  $("#saved").textContent = text;
  clearTimeout(savedTimer);
  savedTimer = setTimeout(() => ($("#saved").textContent = ""), 4000);
}
async function load() {
  try {
    const res = await fetch("/api/products");
    if (!res.ok) throw new Error((await res.json()).error);
    shop = await res.json();
    draw();
  } catch (e) {
    message(e instanceof TypeError ? "連不到控制台程式，請確認終端機還開著" : e.message);
  }
}
async function change(path, body, note) {
  const ok = await post(path, body);
  await load();
  if (ok) saved(note);
  return ok;
}

// 下架、刪除後，常見問答的文字不會自己改，提醒一聲
function remindFaq(p) {
  const name = p.name.replace(/[（(].*?[)）]/g, "").trim();
  if (shop.faq.some((f) => f.answer.includes(name))) message(`常見問答裡還提到「${name}」，請記得一起修改。`);
}

function draw() {
  $("#trial").hidden = false;
  $("#trial").classList.toggle("on", shop.trial);
  $("#trial").replaceChildren(
    el("div", {}, el("strong", { textContent: shop.trial ? "試播中" : "正式售價" }),
      el("p", { className: "soft", textContent: shop.trial ? "主播會說「測試價」，畫面也會標明不是實際售價。" : "主播會直接報出下面的售價。" })),
    el("button", {
      textContent: shop.trial ? "改成正式售價" : "改回試播", disabled: !shop.editable,
      onclick: () => {
        const prices = shop.products.filter((p) => !p.hidden).map((p) => `${p.name}　${p.price ?? "還沒填"} 元`).join("\n");
        if (shop.trial && !confirm(`這些都是正式售價嗎？\n\n${prices}`)) return;
        change("trial", { value: !shop.trial }, shop.trial ? "已改成正式售價" : "已改回試播");
      },
    }));
  $("#count").textContent = `商品（上架 ${shop.products.filter((p) => !p.hidden).length}／共 ${shop.products.length}）`;
  $("#add").disabled = $("#saveqa").disabled = !shop.editable;
  if (!shop.editable) message("目前用的是範例資料，不能修改。請先把 data 資料夾複製成 my_shop，再重新啟動。");
  $("#list").replaceChildren(...shop.products.map(row));
  if (!shop.products.length) $("#list").append(el("li", { className: "soft", textContent: "還沒有商品，按「新增商品」開始。" }));
  drawFaq();
}

function row(p, i) {
  const quick = (name, label, low) => {
    const input = el("input", { type: "number", min: low, step: 1, value: p[name] ?? "", placeholder: "未填", disabled: !shop.editable });
    input.onchange = async () => {
      let value;
      try { value = number(input); } catch (e) { return message(`${label}${e.message}`); }
      if (!(await change("products/save", { key: p.key, fields: { [name]: value } }, `${p.name}：${label}已更新`))) return;
    };
    return el("label", {}, label, input);
  };
  const missing = [p.stock == null && "庫存", !Object.keys(p.specs || {}).some((k) => k.includes("尺")) && "尺寸", !p.shipping && "運送方式"].filter(Boolean);
  const facts = [p.hidden ? "已下架" : p.stock === 0 ? "賣完，直播會跳過" : "上架中", p.videos.length ? `實拍影片 ${p.videos.length} 支` : "還沒有實拍影片", p.show_ready && "有起身展示"].filter(Boolean);
  const button = (textContent, onclick, extra = {}) => el("button", { textContent, onclick, disabled: !shop.editable, ...extra });
  return el("li", { className: "item" + (p.hidden ? " off" : "") },
    p.image ? el("img", { className: "thumb", src: media(p), alt: "" }) : el("div", { className: "thumb soft", textContent: "沒有照片" }),
    el("div", {},
      el("h3", {}, p.name + " ", el("small", { textContent: p.code ? `No. ${p.code}` : "" })),
      el("p", { className: "soft", textContent: facts.join("・") }),
      p.price == null && !p.hidden ? el("p", { className: "bad", textContent: "還沒填售價，不能開播" }) : "",
      missing.length ? el("p", { className: "soft", textContent: `觀眾問到會沒有答案：${missing.join("、")}` }) : "",
      el("div", { className: "nums" }, quick("price", "售價", 1), quick("stock", "庫存", 0))),
    el("div", { className: "acts" },
      button("編輯", () => open(p.key), { className: "main" }),
      button(p.hidden ? "上架" : "下架", async () => {
        if (await change("products/save", { key: p.key, fields: { hidden: !p.hidden } }, p.hidden ? "已上架" : "已下架") && !p.hidden) remindFaq(p);
      }),
      button("上移", () => change("products/move", { key: p.key, by: -1 }, "順序已更新"), i === 0 ? { disabled: true } : {}),
      button("下移", () => change("products/move", { key: p.key, by: 1 }, "順序已更新"), i === shop.products.length - 1 ? { disabled: true } : {})));
}

// ---- 編輯視窗 ----

const form = $("#form");
let before = "";
const snapshot = () => JSON.stringify([...new FormData(form)]);
function formError(text) {
  $("#formerror").textContent = text;
  $("#formerror").hidden = !text;
  if (text) $("#formerror").scrollIntoView({ block: "nearest" });
}

function open(key) {
  editing = key;
  const p = key ? find(key) : { unit: "件", specs: {}, selling_points: [], aliases: [], videos: [] };
  $("#title").textContent = key ? `編輯：${p.name}` : "新增商品";
  for (const name of ["code", "name", "price", "original_price", "stock", "unit", "shipping"]) form[name].value = p[name] ?? "";
  form.code.readOnly = !!p.code;
  $("#codehelp").textContent = p.code ? "建立後不能改" : "例如 03，建立後不能改";
  form.specs.value = Object.entries(p.specs || {}).map(([k, v]) => `${k}：${v}`).join("\n");
  form.selling_points.value = (p.selling_points || []).join("\n");
  form.aliases.value = (p.aliases || []).join("、");
  $("#remove").hidden = !key;
  drawFiles();
  formError("");
  before = snapshot();
  if (!$("#dialog").open) $("#dialog").showModal();
}

function drawFiles() {
  const p = editing && find(editing);
  $("#files").hidden = !p;
  if (!p) return;
  const kids = p.image ? [el("figure", {}, el("img", { src: media(p), alt: "商品照片" }), el("span", { className: "soft", textContent: "照片" }))] : [];
  for (const name of p.videos) {
    const note = el("span", { className: "soft", textContent: name });
    const video = el("video", { src: "/videos/" + name, muted: true, controls: true, preload: "metadata", playsInline: true });
    video.onerror = () => { note.textContent = `${name}：這個瀏覽器播不出來，直播可能也不行`; note.className = "bad"; };
    kids.push(el("figure", {}, video, note, el("button", {
      type: "button", textContent: "刪除影片",
      onclick: async () => {
        if (!confirm(`確定刪除 ${name}？刪掉後無法復原。`)) return;
        if (await change("products/delete_video", { key: editing, name }, "影片已刪除")) drawFiles();
        else formError($("#message").textContent);
      },
    })));
  }
  $("#media").replaceChildren(...kids);
}

function readForm() {
  const specs = {};
  for (const line of form.specs.value.split("\n").map((l) => l.trim()).filter(Boolean)) {
    const [, name, value] = line.match(/^([^：:]+)[：:]\s*(.+)$/) || [];
    if (!name) throw new Error(`規格「${line}」要用冒號分開，例如「尺寸：M、L」`);
    specs[name.trim()] = value.trim();
  }
  const fields = {
    name: form.name.value, unit: form.unit.value, shipping: form.shipping.value, specs,
    selling_points: form.selling_points.value.split("\n"), aliases: form.aliases.value.split(/[、,，]/),
  };
  for (const [name, label] of [["price", "售價"], ["original_price", "原價"], ["stock", "庫存"]]) {
    try { fields[name] = number(form[name]); } catch (e) { throw new Error(label + e.message); }
  }
  if (form.code.value.trim() || !editing) fields.code = form.code.value;
  return fields;
}

form.onsubmit = async (e) => {
  e.preventDefault();
  let fields;
  try { fields = readForm(); } catch (err) { return formError(err.message); }
  const isNew = !editing;
  if (!(await post("products/save", { key: editing || null, fields }))) return formError($("#message").textContent);
  await load();
  saved(isNew ? "商品已新增" : "已儲存");
  if (isNew) return open(fields.code.trim()); // 留在視窗裡，接著放照片和影片
  before = snapshot();
  $("#dialog").close();
};
function tryClose() {
  if (snapshot() === before || confirm("修改的內容還沒儲存，確定關閉？")) $("#dialog").close();
}
$("#close").onclick = tryClose;
$("#dialog").oncancel = (e) => { e.preventDefault(); tryClose(); };
$("#remove").onclick = async () => {
  const p = find(editing);
  if (!confirm(`確定刪除「${p.name}」？只是暫時不賣的話，按「下架」就好。`)) return;
  if (!(await change("products/delete", { key: editing }, "商品已刪除"))) return formError($("#message").textContent);
  $("#dialog").close();
  remindFaq(p);
};

// ---- 上傳 ----

function send(kind, file) {
  const limit = kind === "image" ? 15 : 500;
  if (file.size > limit * 1024 * 1024) return Promise.reject(new Error(`${file.name} 太大，最多 ${limit} MB`));
  return new Promise((done, fail) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `/api/upload?kind=${kind}&key=${encodeURIComponent(editing)}`);
    xhr.setRequestHeader("Content-Type", "application/octet-stream");
    xhr.upload.onprogress = (e) => ($("#progress").textContent = `上傳 ${file.name}：${Math.round((e.loaded / e.total) * 100)}%`);
    xhr.onload = () => {
      let body = {};
      try { body = JSON.parse(xhr.responseText); } catch { /* 下面用預設訊息 */ }
      xhr.status === 200 ? done(body.warning) : fail(new Error(body.error || "上傳失敗"));
    };
    xhr.onerror = () => fail(new Error("上傳中斷，請確認控制台程式還開著"));
    xhr.send(new Blob([file])); // 包一層，瀏覽器才不會自動帶上原本的檔案類型
  });
}
async function upload(kind, input) {
  const files = [...input.files], notes = [];
  input.value = "";
  $("#pickimage").disabled = $("#pickvideo").disabled = $("#close").disabled = $("#save").disabled = $("#remove").disabled = true;
  formError("");
  for (const file of files) {
    try { const warning = await send(kind, file); if (warning) notes.push(`${file.name}：${warning}`); }
    catch (e) { notes.push(e.message); }
  }
  $("#pickimage").disabled = $("#pickvideo").disabled = $("#close").disabled = $("#save").disabled = $("#remove").disabled = false;
  await load();
  drawFiles();
  $("#progress").textContent = notes.length ? "" : "上傳完成";
  formError(notes.join("\n"));
}
$("#pickimage").onclick = () => $("#image").click();
$("#pickvideo").onclick = () => $("#video").click();
$("#image").onchange = (e) => e.target.files.length && upload("image", e.target);
$("#video").onchange = (e) => e.target.files.length && upload("video", e.target);
$("#add").onclick = () => open("");

// ---- 常見問答 ----

let faqDirty = false;
function qa(f = { keywords: [], answer: "" }) {
  const li = el("li", { className: "qa" },
    el("input", { type: "text", value: f.keywords.join("、"), placeholder: "關鍵字，用頓號分開", ariaLabel: "關鍵字" }),
    el("textarea", { value: f.answer, rows: 2, maxLength: 200, placeholder: "主播的回答", ariaLabel: "回答" }),
    el("button", { textContent: "刪除", onclick: () => { li.remove(); faqDirty = true; } }));
  return li;
}
function drawFaq() {
  if (!faqDirty) $("#faq").replaceChildren(...shop.faq.map(qa)); // 正在改的內容不能被蓋掉
}
$("#faq").oninput = () => (faqDirty = true);
$("#addqa").onclick = () => { faqDirty = true; const li = qa(); $("#faq").append(li); li.firstChild.focus(); };
$("#saveqa").onclick = async () => {
  const faq = [...$("#faq").children].map((li) => ({ keywords: li.children[0].value.split(/[、,，]/), answer: li.children[1].value }));
  if (!(await post("faq", { faq }))) return;
  faqDirty = false;
  await load();
  saved("常見問答已儲存");
};
window.onbeforeunload = (e) => { if (faqDirty || ($("#dialog").open && snapshot() !== before)) e.preventDefault(); };
load();
