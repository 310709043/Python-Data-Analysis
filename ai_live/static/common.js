// 直播頁和商品管理頁共用
const $ = (s) => document.querySelector(s);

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
