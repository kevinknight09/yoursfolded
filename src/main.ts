import "@fontsource-variable/dm-sans/wght.css";
import "@fontsource-variable/playfair-display/wght.css";
import "@fontsource-variable/playfair-display/wght-italic.css";
import "@fontsource-variable/lora/wght.css";
import "@fontsource/parisienne/latin.css";
import "@fontsource-variable/noto-serif-bengali/wght.css";
import "@fontsource-variable/noto-sans-bengali/wght.css";
import "@fontsource/galada/bengali.css";
import "./style.css";
import {
  createElement,
  Heart,
  BookOpen,
  ArrowRight,
  ArrowLeft,
  X,
  PenLine,
  MailOpen,
  Link2,
  Download,
  Send,
  Check,
  Printer,
  Film,
  Image as Photo,
  ExternalLink,
  ChevronDown,
  Layers,
  type IconNode,
} from "lucide";
import {
  blank,
  cards,
  cover,
  defaultWish,
  fonts,
  presets,
  linkFor,
  readCard,
  type Note,
} from "./cards";
import { inside, loadLettering, pdfFor } from "./paper";
import { makeMedia, publicSite } from "./media";

const $ = <T extends HTMLElement = HTMLElement>(s: string) =>
  document.querySelector<T>(s)!;
function icon(node: IconNode, size = 18) {
  const svg = createElement(node);
  svg.setAttribute("width", String(size));
  svg.setAttribute("height", String(size));
  svg.setAttribute("stroke-width", "1.7");
  svg.setAttribute("aria-hidden", "true");
  return svg.outerHTML;
}
const app = $("#app"),
  dialog = $<HTMLDialogElement>("dialog");
const brand =
  '<a class="brand" href="./"><img src="./mail.svg" width="45" height="38" alt=""><span>Yours, <em>Folded</em></span></a>';
const closeButton =
  '<button class="close" data-act="close" aria-label="Close">' +
  icon(X, 21) +
  "</button>";
const ornament =
  '<div class="ornament" aria-hidden="true"><span></span>✦<span></span></div>';
const credit = `<p class="credit">Designed and developed by <strong>Rounak Saha</strong></p>`;
const privacy = `<small class="privacy">We don’t store your names or messages on our servers. Anyone with the card link can read it. Please leave out private or confidential information.</small>`;
const follow = `<a class="follow" href="https://www.instagram.com/catch_my_code/" target="_blank" rel="noopener noreferrer">Follow @catch_my_code on Instagram ${icon(ExternalLink, 14)}</a>`;
const filters = [
  "All cards",
  "Bengali",
  "Classic",
  "Elegant",
  "Playful",
  "Winter",
];
let filter = 0,
  favorites = false;
let saved: number[] = [];
try {
  // Preserve existing favorites when someone revisits the same site after the rename.
  const data = JSON.parse(
    localStorage.getItem("yoursfolded-hearts") ??
      localStorage.getItem("dearly-hearts") ??
      "[]",
  );
  if (Array.isArray(data))
    saved = cards.map((_, i) => i).filter((i) => data.includes(i));
} catch {}
let note = blank(),
  preset = 0,
  autoWish = true,
  original = "",
  opened = false;
let receiving: Note | null = null;

function home() {
  document.title = "Yours, Folded • New Year’s Cards for 2027";
  app.innerHTML = `
 <header><div class="wrap bar">${brand}
 <nav><button data-act="guide">${icon(BookOpen, 19)}How it works</button>
 <button data-act="saved" class="saved">${icon(Heart, 18)}<span>Saved</span><b></b></button></nav>
 </div></header>
 <main>
 <section class="hero">
 <img class="scene post" src="./art/8.webp" alt="">
 <img class="scene mail" src="./art/9.webp" alt="">
 <div class="glints" aria-hidden="true">${Array.from({ length: 10 }, () => "<i></i>").join("")}</div>
 <div class="hero-text">
 <div class="kicker"><span></span>The 2027 Collection<span></span></div>
 <h1>New Year’s <em>Cards</em></h1>
 <p>Choose a design, write a personal note, and send it online or print and fold.</p>
 </div>
 </section>
 <section aria-label="Card collection" class="wrap gallery">
 <div class="filters"></div>
 <div class="grid"></div>
 </section></main>
 <footer class="wrap">${ornament}<p>Made for the people you’re thinking of.</p>${credit}${follow}</footer>`;
  gallery();
}
function gallery() {
  const btn = $(".saved");
  btn.setAttribute("aria-pressed", String(favorites));
  $(".saved b").textContent = saved.length ? String(saved.length) : "";
  $(".filters").innerHTML = favorites
    ? `<button data-act="saved">${icon(ArrowLeft, 16)} All cards</button><h2>Saved cards</h2>`
    : filters
        .map(
          (f, i) =>
            `<button data-act="filter" data-i="${i}" aria-pressed="${filter === i}">${f}</button>`,
        )
        .join("");
  $(".grid").innerHTML =
    cards
      .map((card, i) => {
        if (
          favorites
            ? !saved.includes(i)
            : filter && card.style !== filters[filter]
        )
          return "";
        return `<article>
  <button class="pick" data-act="pick" data-i="${i}">
    <span class="art"><img src="${cover(i, true)}" alt="${card.alt}" width="592" height="740" ${i > 3 ? 'loading="lazy"' : ""}>
    <span class="choose">Personalize ${icon(ArrowRight, 16)}</span></span>
    <span class="title">${card.name}</span>
  </button>
  <button class="heart" data-act="heart" data-i="${i}" aria-pressed="${saved.includes(i)}" aria-label="Save ${card.name}">${icon(Heart, 21)}</button>
  </article>`;
      })
      .join("") ||
    `<div class="empty">${icon(Heart, 34)}<h2>No saved cards yet</h2><p>Tap the heart beside a design to keep it here.</p><button class="primary" data-act="saved">Browse cards</button></div>`;
}
let exportJob: AbortController | undefined;
function stopExport() {
  exportJob?.abort();
  exportJob = undefined;
}
dialog.addEventListener("close", stopExport);
function modal(html: string, kind = "studio") {
  stopExport();
  dialog.className = kind;
  dialog.innerHTML = html + closeButton;
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
  $("#dialog-title").setAttribute("tabindex", "-1");
  $("#dialog-title").focus({ preventScroll: true });
}
function guide() {
  modal(
    `<div class="kicker">Yours, Folded</div><h2 id="dialog-title">How it works</h2>
 ${[
   [
     Layers,
     "Pick a cover",
     "Choose any illustration. Tap a heart to save a favorite in this browser.",
   ],
   [
     PenLine,
     "Make it yours",
     "Start with a ready-made wish or write your own. Add names and try a different lettering style.",
   ],
   [
     Send,
     "Send a link",
     "Copy the card link into a message. Your recipient can open the card in their browser, with no sign-in.",
   ],
   [
     Printer,
     "Or fold it by hand",
     "Download the PDF for A4 or US Letter paper. Print one-sided at actual size. With the artwork facing you and the cover at bottom right, fold the top half behind the bottom, then the left half behind the right.",
   ],
 ]
   .map(
     ([svg, title, text]) =>
       `<div class="step">${icon(svg as IconNode, 24)}<div><h3>${title}</h3><p>${text}</p></div></div>`,
   )
   .join("")}
 <button class="primary" data-act="close">Choose a card ${icon(ArrowRight)}</button>`,
    "guide",
  );
}
function book(n: Note) {
  return `<button class="book" data-act="flip" aria-label="Open card" aria-expanded="false">
 <canvas role="img" aria-hidden="true"></canvas>
 <span class="leaf"><img src="${cover(n.id)}" alt="${cards[n.id].alt}"></span>
 </button>`;
}
function draw(n: Note) {
  const canvas = $<HTMLCanvasElement>("canvas");
  inside(canvas, n);
  loadLettering().then(() => {
    if (canvas.isConnected) inside(canvas, n);
  });
}
function showSide(open: boolean) {
  opened = open;
  const b = $(".book");
  b.classList.toggle("opened", open);
  b.setAttribute("aria-expanded", String(open));
  b.setAttribute("aria-label", open ? "Close card" : "Open card");
  $("canvas").setAttribute("aria-hidden", String(!open));
  if (receiving) {
    $(".open-btn").innerHTML = open
      ? "View cover"
      : icon(MailOpen) + " Open your card";
    $(".recipient").classList.toggle("unwrapped", open);
    $(".transcript").hidden = !open;
  } else {
    document
      .querySelectorAll(".sides button")
      .forEach((btn, i) =>
        btn.setAttribute("aria-pressed", String(Boolean(i) === open)),
      );
  }
}
function preview() {
  return `<section class="preview">${book(note)}
 <div class="sides"><button data-act="cover">Cover</button><button data-act="inside">Inside</button></div></section>`;
}
function editor(open = false) {
  modal(`${preview()}<section class="panel">
 <div class="kicker">${cards[note.id].name}</div>
 <h2 id="dialog-title">Make it yours</h2>
 <div class="names"><label>To<input id="to" placeholder="Dear Alex," maxlength="40" autocomplete="off"></label>
 <label>From<input id="from" placeholder="Sam" maxlength="40" autocomplete="off"></label></div>
 <div class="message-row"><label for="body">Your message</label>
 <div class="select">${icon(BookOpen, 16)}<select id="preset" aria-label="Choose a message">
 <option value="-1">Write my own</option>
 ${presets.map(([name], i) => `<option value="${i}">${name}</option>`).join("")}</select>${icon(ChevronDown, 15)}</div></div>
 <textarea id="body" rows="5" maxlength="400" placeholder="What do you wish for them in 2027?"></textarea>
 <div class="below"><button data-act="clear">Clear message</button><span id="count"></span></div>
 <div class="label">Lettering</div><div class="fonts">${fonts.map((font, i) => `<button data-act="font" data-i="${i}" aria-pressed="${i === note.font}">${font}</button>`).join("")}</div>
 ${privacy}
 <button class="primary" data-act="finish">Preview &amp; share ${icon(ArrowRight)}</button>
 </section>`);
  for (const key of ["to", "from", "body"] as const) {
    const el = $<HTMLInputElement | HTMLTextAreaElement>("#" + key);
    el.value = note[key];
    el.oninput = () => {
      note[key] = el.value;
      if (key === "body") {
        autoWish = false;
        preset = presets.findIndex((p) => p[1] === note.body);
        if (preset === -1) original = note.body;
        updateMessage();
      }
      draw(note);
      showSide(true);
    };
  }
  $<HTMLSelectElement>("#preset").onchange = (e) => {
    autoWish = false;
    preset = Number((e.target as HTMLSelectElement).value);
    note.body = preset === -1 ? original : presets[preset][1];
    updateMessage();
    draw(note);
    showSide(true);
    if (preset === -1) $("#body").focus();
  };
  updateMessage();
  draw(note);
  showSide(open);
}
function updateMessage() {
  $<HTMLSelectElement>("#preset").value = String(preset);
  $<HTMLTextAreaElement>("#body").value = note.body;
  $("#count").textContent = note.body.length + " / 400";
  $<HTMLButtonElement>('[data-act="finish"]').disabled = !note.body.trim();
}
function finish() {
  modal(`${preview()}<section class="panel finish">
 <button class="back" data-act="edit">${icon(ArrowLeft, 16)} Edit card</button>
 <h2 id="dialog-title">Ready to send</h2>
 <p>Share a link to a card they can open on any device.</p>
 <div class="send-options"><button data-act="copy" class="primary">${icon(Link2, 20)} Copy link</button>${typeof navigator.share === "function" ? '<button class="secondary" data-act="send">' + icon(Send) + " Share</button>" : ""}</div>
 <input class="link" readonly hidden aria-label="Card link">
 ${privacy}
 <div class="media-actions">
 <button class="secondary" data-act="video">${icon(Film)} Send as video</button>
 <button class="secondary" data-act="photo">${icon(Photo)} Send as photo</button>
 </div>
 <hr>
 <h3>Print &amp; fold</h3>
 <p>Print one-sided at actual size. Start with the printed side up and the cover at bottom right. Fold the top half behind the bottom, then the left half behind the right.</p>
 <div class="print-options"><select id="paper" aria-label="Paper size"><option>A4</option><option value="Letter">US Letter</option></select>
 <button data-act="pdf" class="secondary">${icon(Download)} Download PDF</button></div>
 <div class="result" role="status"></div>
 </section>`);
  draw(note);
  showSide(false);
}
async function mediaDialog(kind: "video" | "photo") {
  const video = kind === "video";
  const sender = note.from
    .trim()
    .replace(/^(?:with love|love|from|yours truly|best wishes),\s*/i, "")
    .trim();
  const caption = [
    sender ? sender + " sent you a card" : "You’ve received a card",
    publicSite,
  ]
    .filter(Boolean)
    .join("\n");
  modal(`<section class="preview export-preview"><img class="poster" src="${cover(note.id)}" alt="${cards[note.id].alt}"></section>
 <section class="panel export-panel">
 <button class="back" data-act="finish">${icon(ArrowLeft, 16)} Back to sharing</button>
 <h2 id="dialog-title">Send as ${kind}</h2>
 <div class="export-progress" role="status">Preparing your ${kind}…</div>
 <progress max="100" aria-label="Export progress"></progress>
 <p class="export-hint">Keep this window open. Your card is being made on this device.</p>
 <div class="ready-actions" hidden>
 <button class="primary" data-share-file>${icon(Send)} Share ${kind}</button>
 <a class="secondary" data-save-file>${icon(Download)} Download ${kind}</a>
 <button class="back" data-site-link>${icon(Link2)} Copy caption</button>
 <textarea hidden readonly class="site-link" aria-label="Share caption"></textarea>
 </div><div role="status" class="result"></div>
 </section>`);
  const job = (exportJob = new AbortController());
  const progress = $<HTMLProgressElement>("progress");
  const status = $(".export-progress"),
    hint = $(".export-hint"),
    result = $(".result");
  try {
    const file = await makeMedia(
      { ...note },
      kind,
      job.signal,
      (p) => (progress.value = p),
    );
    if (job.signal.aborted) return;
    const url = URL.createObjectURL(file);
    const preview = document.createElement(video ? "video" : "img");
    preview.src = url;
    if (preview instanceof HTMLVideoElement) {
      preview.controls = true;
      preview.playsInline = true;
      preview.setAttribute("aria-label", "Animated greeting card with music");
      preview.preload = "auto";
    } else preview.alt = "Card cover and personal message";
    $(".export-preview").replaceChildren(preview);
    job.signal.addEventListener("abort", () => URL.revokeObjectURL(url), {
      once: true,
    });
    progress.hidden = true;
    status.textContent =
      "Ready · " +
      file.type.split("/")[1].toUpperCase() +
      " · " +
      (file.size / 1e6).toFixed(1) +
      " MB";
    $(".ready-actions").hidden = false;
    const download = $<HTMLAnchorElement>("[data-save-file]");
    download.href = url;
    download.download = file.name;
    const copy = $<HTMLButtonElement>("[data-site-link]");
    copy.onclick = async () => {
      try {
        await navigator.clipboard.writeText(caption);
        copy.textContent = "Caption copied";
      } catch {
        const field = $<HTMLTextAreaElement>(".site-link");
        field.hidden = false;
        field.value = caption;
        field.select();
      }
    };
    const share = $<HTMLButtonElement>("[data-share-file]");
    share.hidden = !navigator.canShare?.({ files: [file] });
    if (share.hidden) download.className = "primary";
    hint.textContent =
      (video ? "Press play to preview with music. " : "") +
      (share.hidden
        ? "Download the file and attach it in WhatsApp or Instagram. "
        : "Choose an app to share your card. ") +
      (publicSite
        ? "If the app leaves out the caption, copy it below and paste it into your message."
        : "The website address will be included once you publish the site.");
    share.onclick = async () => {
      try {
        const payload: ShareData = { files: [file] };
        if (navigator.canShare({ ...payload, text: caption }))
          payload.text = caption;
        await navigator.share(payload);
      } catch (e) {
        if ((e as Error).name !== "AbortError")
          result.textContent =
            "Sharing was unavailable. Download the file and attach it in your app.";
      }
    };
  } catch {
    if (job.signal.aborted) return;
    progress.hidden = true;
    status.textContent = "Couldn’t create the " + kind + " in this browser.";
    hint.textContent = video
      ? "Try sending a photo or sharing the card link."
      : "Try sharing the card link instead.";
    if (video)
      hint.insertAdjacentHTML(
        "afterend",
        `<button class="secondary" data-act="photo">${icon(Photo)} Send as photo</button>`,
      );
  }
}
function recipient(n: Note) {
  document.title = "A New Year’s card for you • Yours, Folded";
  app.innerHTML = `<div class="recipient">${brand}
 <main><div class="kicker"><span></span>Special delivery<span></span></div><h1>A card for you</h1>
 ${book(n)}<p class="sr transcript" hidden></p><button data-act="flip" class="primary open-btn"></button>
 <a class="create" href="./">Make your own card ${icon(ArrowRight, 16)}</a></main><footer>${credit}</footer></div>`;
  $(".transcript").textContent = [n.to, n.body, n.from].join(" ");
  draw(n);
  showSide(false);
}
function route() {
  dialog.close();
  receiving = readCard(location.hash);
  if (receiving) recipient(receiving);
  else if (location.hash.startsWith("#card=")) {
    app.innerHTML = `<main class="empty">${brand}<h2>This link looks incomplete</h2><p>Ask the sender to copy the full card link again.</p><a href="./">Browse cards</a></main>`;
  } else home();
}
window.addEventListener("hashchange", route);
dialog.addEventListener("click", (e) => {
  if (e.target === dialog) {
    const r = dialog.getBoundingClientRect();
    if (
      e.clientX < r.left ||
      e.clientX > r.right ||
      e.clientY < r.top ||
      e.clientY > r.bottom
    )
      dialog.close();
  }
});
document.addEventListener("click", async (e) => {
  const btn = (e.target as Element).closest<HTMLButtonElement>(
    "button[data-act]",
  );
  if (!btn) return;
  const i = Number(btn.dataset.i);
  switch (btn.dataset.act) {
    case "guide":
      guide();
      break;
    case "close":
      dialog.close();
      break;
    case "saved":
      favorites = !favorites;
      filter = 0;
      gallery();
      break;
    case "filter":
      filter = i;
      gallery();
      $(".filters")
        .querySelectorAll("button")
        [i].focus({ preventScroll: true });
      break;
    case "heart":
      saved = saved.includes(i) ? saved.filter((x) => x !== i) : [...saved, i];
      try {
        localStorage.setItem("yoursfolded-hearts", JSON.stringify(saved));
      } catch {}
      if (favorites) gallery();
      else {
        btn.setAttribute("aria-pressed", String(saved.includes(i)));
        $(".saved b").textContent = saved.length ? String(saved.length) : "";
      }
      break;
    case "pick":
      note.id = i;
      if (autoWish) {
        preset = defaultWish(i);
        note.body = presets[preset][1];
      }
      editor();
      break;
    case "clear":
      autoWish = false;
      note.body = "";
      preset = -1;
      updateMessage();
      draw(note);
      showSide(true);
      $("#body").focus();
      break;
    case "flip":
      showSide(!opened);
      break;
    case "cover":
      showSide(false);
      break;
    case "inside":
      showSide(true);
      break;
    case "font":
      note.font = i;
      document
        .querySelectorAll(".fonts button")
        .forEach((el, j) => el.setAttribute("aria-pressed", String(i === j)));
      draw(note);
      showSide(true);
      break;
    case "finish":
      finish();
      break;
    case "video":
    case "photo":
      await mediaDialog(btn.dataset.act);
      break;
    case "edit":
      editor(true);
      break;
    case "copy":
    case "send":
      try {
        const url = linkFor(note);
        if (btn.dataset.act === "send")
          await navigator.share({ title: "A New Year’s card for you", url });
        else {
          await navigator.clipboard.writeText(url);
          btn.innerHTML = icon(Check) + " Link copied";
          setTimeout(
            () => (btn.innerHTML = icon(Link2, 20) + " Copy link"),
            2600,
          );
        }
      } catch (err) {
        if ((err as Error).name === "AbortError") break;
        const input = $<HTMLInputElement>(".link");
        input.hidden = false;
        input.value = linkFor(note);
        input.select();
        $(".result").textContent = "Copy the selected link to share your card.";
      }
      break;
    case "pdf": {
      const result = $(".result");
      btn.disabled = true;
      result.textContent = "Preparing your card…";
      try {
        await pdfFor({ ...note }, $<HTMLSelectElement>("#paper").value);
        result.textContent = "Your printable card is ready.";
      } catch {
        result.textContent =
          "Couldn’t prepare the PDF. Check your connection and try again.";
      } finally {
        btn.disabled = false;
      }
      break;
    }
  }
});
route();
