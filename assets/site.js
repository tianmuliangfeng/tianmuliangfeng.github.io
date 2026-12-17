"use strict";
// Offline previews have no web server to serve a directory's default document.
if (location.protocol === "file:") {
  for (const link of document.querySelectorAll("a[href]")) {
    const path = link.getAttribute("href");
    if (path.startsWith("#") || link.protocol !== "file:" || !link.pathname.endsWith("/")) continue;
    link.setAttribute("href", path.replace(/\/(?=#|$)/, "/index.html"));
  }
}
// Each translation and each paper has a complete, directly linkable HTML document.
const chinese = document.documentElement.lang.startsWith("zh");
const language = document.querySelector(".language");
const translate = language.getAttribute("href");
const sections = [...document.querySelectorAll("main > section")];
const navigation = [...document.querySelectorAll("nav a")];
const dialog = document.querySelector("dialog");
const get = dialog.querySelector("a");
const pre = dialog.querySelector("pre");
const copy = document.getElementById("copy");
const label = copy.querySelector("span");
let timer;
function resetCopy() {
  clearTimeout(timer);
  label.textContent = chinese ? "复制" : "Copy";
}

// A local file can have an opaque origin. Use the inline records for offline downloads.
function enableDownload(link, records) {
  if (location.protocol !== "file:") return;
  link.download = link.href.split("/").pop();
  link.href = "data:application/x-bibtex;charset=utf-8," + encodeURIComponent(records);
}

if (sections.length) {
  const all = [...document.querySelectorAll("template")].map(t => t.content.textContent).join("\n");
  enableDownload(document.querySelector(".allbib"), all);
  const selectSection = () => {
    const atEnd = window.scrollY > 10 && Math.ceil(window.innerHeight + window.scrollY) >= document.documentElement.scrollHeight - 2;
    let current = sections[0];
    for (const section of sections) {
      if (section.getBoundingClientRect().top < window.innerHeight * 0.31 || atEnd) current = section;
    }
    const item = [...document.querySelectorAll(".paper")].find(p => p.id === location.hash.slice(1));
    const visible = item && item.getBoundingClientRect().bottom > 80 && item.getBoundingClientRect().top < innerHeight;
    const papers = document.getElementById("papers");
    if (visible || (location.hash === "#papers" && atEnd && papers.getBoundingClientRect().top >= -4)) current = papers;
    for (const link of navigation) {
      if (link.hash === "#" + current.id) link.setAttribute("aria-current","location");
      else link.removeAttribute("aria-current");
    }
    const target = visible ? item : current;
    language.href = translate + (target.id === "about" ? "" : "#" + target.id);
  };
  selectSection();
  for (const event of ["scroll","resize","hashchange","pageshow"]) window.addEventListener(event,selectSection,{passive:true});
  for (const button of document.querySelectorAll(".disclose")) {
    const panel = document.getElementById(button.getAttribute("aria-controls"));
    button.hidden = false;
    button.addEventListener("click",() => {
      panel.hidden = !panel.hidden;
      button.setAttribute("aria-expanded",String(!panel.hidden));
      selectSection();
    });
  }
}

if (typeof dialog.showModal === "function") {
  for (const link of document.querySelectorAll(".cite")) {
    link.addEventListener("click",e => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
      e.preventDefault();
      resetCopy();
      get.href = link.href;
      const record = document.getElementById(link.dataset.source).content.textContent;
      pre.textContent = record.trim();
      enableDownload(get,record);
      dialog.showModal();
    });
  }
  dialog.addEventListener("click",e => {
    if (e.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close();
  });
  copy.addEventListener("click", async () => {
    resetCopy();
    let ok = false;
    try {
      await navigator.clipboard.writeText(pre.textContent);
      ok = true;
    } catch {
      const range = document.createRange();
      range.selectNodeContents(pre);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      try { ok = document.execCommand("copy"); } catch {}
      if (ok) selection.removeAllRanges();
    }
    label.textContent = ok ? (chinese ? "已复制" : "Copied") : (chinese ? "请手动复制" : "Select & copy");
    timer = setTimeout(resetCopy,2400);
  });
}
