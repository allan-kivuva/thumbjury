import "@fontsource-variable/inter";
import "@fontsource-variable/roboto";
import "./style.css";
import {
  createIcons,
  CircleHelp,
  Moon,
  Sun,
  ImageUp,
  X,
  Gavel,
  Monitor,
  Smartphone,
  Shuffle,
  ChevronDown,
  EllipsisVertical,
  ArrowUpRight,
  RefreshCw,
} from "lucide";
import { judge, formatViews } from "./judge";
import { markets, topics } from "./markets";
const $ = (s) => document.querySelector(s);
const icon = (n) => '<i data-lucide="' + n + '"></i>';
const icons = () =>
  createIcons({
    icons: {
      CircleHelp,
      Moon,
      Sun,
      ImageUp,
      X,
      Gavel,
      Monitor,
      Smartphone,
      Shuffle,
      ChevronDown,
      EllipsisVertical,
      ArrowUpRight,
      RefreshCw,
    },
  });
const esc = (v) =>
  String(v ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
import { realVideos } from "./real-videos";
import { suggestedTitle } from "./title";
const feed = $("#feed"),
  picker = $("#file"),
  drop = $("#drop"),
  market = $("#market"),
  modal = $("#modal");
let pool = realVideos,
  profile = null,
  channelVideos = [],
  channelRequest = 0,
  autoTitle = "",
  order = pool.slice(),
  position = 1,
  upload = null,
  score = null,
  loading = 0,
  revision = 0,
  phone = false;
function theme(dark) {
  document.documentElement.classList.toggle("dark", dark);
  $("#theme").innerHTML = icon(dark ? "sun" : "moon");
  $("#theme").setAttribute(
    "aria-label",
    dark ? "Switch to light mode" : "Switch to dark mode",
  );
  icons();
}
theme(localStorage.tjTheme === "dark");
$("#theme").onclick = () => {
  const dark = !document.documentElement.classList.contains("dark");
  theme(dark);
  localStorage.tjTheme = dark ? "dark" : "light";
};
function ago(s) {
  if (!s || !Number.isFinite(Date.parse(s))) return "";
  const t = Math.max(0, (Date.now() - Date.parse(s)) / 1000);
  for (const [secs, unit] of [
    [31536000, "year"],
    [2592000, "month"],
    [604800, "week"],
    [86400, "day"],
    [3600, "hour"],
    [60, "minute"],
  ]) {
    if (t >= secs) {
      let count = Math.floor(t / secs);
      return count + " " + unit + (count === 1 ? "" : "s") + " ago";
    }
  }
  return "Just now";
}
function own() {
  return {
    mine: true,
    title: $("#title").value.trim() || autoTitle || "Your next video",
    channel: $("#channel").value.trim() || profile?.name || "Your channel",
    avatar: profile?.avatar,
    views: $("#views").value || "125K",
    duration: $("#duration").value.trim() || "8:24",
    age: "2 hours",
  };
}
function card(item) {
  const {
    mine,
    title,
    channel,
    views,
    age,
    duration,
    id,
    avatar,
    color,
  } = item;
  let img = mine
    ? '<img class="mine" alt="Your thumbnail" src="' + upload.url + '">'
    : '<img src="' + esc(item.image) + '" data-video-id="' + esc(id) + '" loading="lazy" alt="' + esc(title) + '">';
  const link = id
    ? 'href="https://www.youtube.com/watch?v=' +
      encodeURIComponent(id) +
      '" target="_blank" rel="noopener noreferrer"'
    : "";
  const tag = id ? "a" : "div";
  const meta = [
    views === null ? "" : formatViews(views),
    age ? age + " ago" : ago(item.date),
  ]
    .filter(Boolean)
    .join(" • ");
  const badge = avatar
    ? '<img class="avatar" src="' + esc(avatar) + '" alt="" loading="lazy">'
    : '<span class="avatar" style="background:' +
      (color || "#252525") +
      '">' +
      esc(Array.from(channel)[0]?.toUpperCase()) +
      "</span>";
  return `<${tag} ${link} class="video" ${mine ? 'id="yourVideo"' : ""}><div class="picture">${img}${duration ? '<span class="time">' + esc(duration) + "</span>" : ""}</div><div class="meta">${badge}<div><h3 title="${esc(title)}">${esc(title)}</h3><div class="sub"><span>${esc(channel)}</span><span>${esc(meta)}</span></div></div>${icon("ellipsis-vertical")}</div></${tag}>`;
}
let imageObservers = [];
function render() {
  imageObservers.forEach(observer => observer.disconnect());
  imageObservers = [];
  const items = order.slice(0, upload ? 8 : 9);
  if (upload) items.splice(Math.min(position, items.length), 0, own());
  feed.innerHTML = items.map(card).join("");
  for (const img of feed.querySelectorAll(".picture img:not(.mine)")) {
    const retry = () => {
      const id = img.dataset.videoId;
      if (!img.dataset.retried && /^[A-Za-z0-9_-]{11}$/.test(id)) {
        img.dataset.retried = "1";
        img.src = "/api/thumbnail?id=" + id;
        return;
      }
      img.classList.add("unavailable-image");
      img.parentElement.classList.add("unavailable");
    };
    img.addEventListener("error", retry);
    const observer = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return;
      observer.disconnect();
      setTimeout(() => {
        if (img.isConnected && !img.naturalWidth && !img.dataset.retried) retry();
      }, 4000);
    });
    observer.observe(img);
    imageObservers.push(observer);
  }
  icons();
}
function randomize() {
  const old = order[0];
  order = pool.slice();
  for (let i = order.length - 1; i > 0; i--) {
    let j = Math.floor(Math.random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  if (order.length > 1 && old === order[0]) order.push(order.shift());
  const count = Math.min(order.length + 1, phone || innerWidth < 640 ? 3 : 6);
  position =
    count < 2
      ? 0
      : (position + 1 + Math.floor(Math.random() * (count - 1))) % count;
  render();
}
$("#shuffle").onclick = () => {
  randomize();
  if (upload && (phone || innerWidth < 640))
    $("#yourVideo").scrollIntoView({ block: "nearest" });
};
function device(v) {
  phone = v;
  feed.classList.toggle("phone", v);
  $("#desktop").setAttribute("aria-pressed", !v);
  $("#mobile").setAttribute("aria-pressed", v);
  if (upload) {
    position = v ? 0 : 1;
    render();
  }
}
$("#desktop").onclick = () => device(false);
$("#mobile").onclick = () => device(true);
function warning(message) {
  $("#error").hidden = !message;
  $("#error").textContent = message;
}
function evaluate() {
  const canvas = document.createElement("canvas");
  canvas.width = 160;
  canvas.height = 90;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  ctx.fillStyle = "white";
  ctx.fillRect(0, 0, 160, 90);
  const { img, width: w, height: h } = upload;
  const scale = Math.max(160 / w, 90 / h);
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(
    img,
    (160 - w * scale) / 2,
    (90 - h * scale) / 2,
    w * scale,
    h * scale,
  );
  score = judge(
    ctx.getImageData(0, 0, 160, 90).data,
    w,
    h,
    Math.max(26, own().duration.length * 5 + 5),
  );
  $("#score").textContent = score.total;
  $("#review span").textContent = "See verdict";
}
async function accept(file) {
  if (!file) return;
  const seq = ++revision;
  warning("");
  if (
    !["image/jpeg", "image/png", "image/webp", "image/avif"].includes(file.type)
  )
    return warning("Choose a JPG, PNG, WebP or AVIF image.");
  const url = URL.createObjectURL(file),
    img = new Image();
  img.src = url;
  try {
    await img.decode();
  } catch {
    URL.revokeObjectURL(url);
    return warning(
      "This file could not be opened. Try saving it as a JPG or PNG.",
    );
  }
  if (seq !== revision) {
    URL.revokeObjectURL(url);
    return;
  }
  if (upload) URL.revokeObjectURL(upload.url);
  upload = { url, img, width: img.naturalWidth, height: img.naturalHeight };
  if (!$("#title").value.trim() || $("#title").value === autoTitle) {
    autoTitle = suggestedTitle(file.name);
    $("#title").value = autoTitle;
    $("#counter").textContent = autoTitle.length + " / 100";
  } else autoTitle = suggestedTitle(file.name);
  $("#pick").innerHTML =
    '<img src="' +
    url +
    '" alt="Replace thumbnail"><span>' +
    icon("refresh-cw") +
    " Replace</span>";
  $("#pick").classList.add("filled");
  $("#remove").hidden = false;
  position = phone || innerWidth < 640 ? 0 : 1;
  evaluate();
  render();
}
const original = $("#pick").innerHTML;
$("#pick").onclick = () => picker.click();
picker.onchange = () => {
  accept(picker.files[0]);
  picker.value = "";
};
$("#remove").onclick = () => {
  revision++;
  if (upload) URL.revokeObjectURL(upload.url);
  upload = score = null;
  $("#pick").classList.remove("filled");
  $("#pick").innerHTML = original;
  $("#remove").hidden = true;
  $("#score").textContent = "—";
  $("#review span").textContent = "Judge thumbnail";
  warning("");
  render();
};
document.onpaste = (e) => {
  const file = e.clipboardData?.files[0];
  if (file) {
    e.preventDefault();
    accept(file);
  }
};
document.ondragover = (e) => {
  e.preventDefault();
  drop.classList.add("drag");
};
document.ondragleave = (e) => {
  if (!e.relatedTarget) drop.classList.remove("drag");
};
document.ondrop = (e) => {
  e.preventDefault();
  drop.classList.remove("drag");
  accept(e.dataTransfer.files[0]);
};
for (const input of document.querySelectorAll(".details input")) {
  input.oninput = () => {
    $("#counter").textContent = $("#title").value.length + " / 100";
    if (upload) {
      $("#yourVideo").outerHTML = card(own());
      if (input.id === "duration") evaluate();
      icons();
    }
  };
}
function dialog(title, html) {
  $("#dialogTitle").textContent = title;
  $("#modal section").innerHTML = html;
  modal.showModal();
  modal.scrollTop = 0;
}
$("#close").onclick = () => modal.close();
modal.onclick = (e) => {
  if (e.target === modal) {
    const r = modal.getBoundingClientRect();
    if (
      e.clientX < r.left ||
      e.clientX > r.right ||
      e.clientY < r.top ||
      e.clientY > r.bottom
    )
      modal.close();
  }
};
$("#review").onclick = () => {
  if (!upload) return picker.click();
  const { total, metrics } = score;
  dialog(
    "The verdict",
    `<div class="result"><img src="${upload.url}" alt="Small preview"><div><strong>${total}/100</strong><b>${total >= 85 ? "Strong at a glance" : total >= 65 ? "Worth a second pass" : "Needs work"}</b></div></div>
 <p>${upload.width} × ${upload.height} pixels. This is a visual check, not a CTR prediction.</p>
 ${metrics.map((m) => '<div class="row"><div class="bar"><b>' + m.name + "</b><strong>" + m.points + " / " + m.max + "</strong></div><p>" + m.tip + "</p></div>").join("")}
 <h4>One last test</h4><p>Look at the small preview for three seconds. Can you name the subject and read any important words? Check that the title adds a reason to click and accurately describes the video.</p>
 <button id="learn">How scoring works</button>`,
  );
  $("#learn").onclick = about;
};
function about() {
  dialog(
    "Scoring & privacy",
    `<p>Thumbjury measures your image at 160 × 90 pixels. It checks tonal range (30 points), concentration of edges (25), density of fine detail (20), space beneath the duration (10) and fit at 16:9 (15).</p>
 <p>These weights are Thumbjury’s own rules of thumb. A score of 80 means 80 points, never 80% CTR. The checks can miss unreadable words, misleading imagery or weak ideas. No title, view count or competing video contributes to the score.</p>
 <p>Use <a href="https://support.google.com/youtube/answer/12340300" target="_blank" rel="noopener">YouTube’s thumbnail guidance</a> and compare <a href="https://support.google.com/youtube/answer/7628154" target="_blank" rel="noopener">real CTR</a> within similar traffic sources.</p>
 <h4>Privacy</h4><p>Your image and edits stay in memory in your browser. Only the theme preference is saved. When you search or look up a channel, the server sends the query or handle to YouTube API Services. Google serves video thumbnails and avatars. If direct thumbnail delivery fails, our server relays the public thumbnail from YouTube. The curated feed uses public watch links and does not display live counts. Your hosting provider may log requests.</p>
 <p>By using this service you agree to the <a href="https://www.youtube.com/t/terms">YouTube Terms of Service</a>. See the <a href="https://policies.google.com/privacy">Google Privacy Policy</a>.</p>`,
  );
}
$("#about").onclick = about;
$("#help").onclick = () =>
  dialog(
    "How it works",
    `<h4>1. Drop in your thumbnail</h4><p>Upload, drag or paste a JPG, PNG, WebP or AVIF. Change the title, channel, views and duration to update the preview.</p>
<h4>2. See what stands out</h4><p>Shuffle the feed to move your video. Switch to phone size or dark mode. Open your score to see what to improve.</p>
<h4>3. Choose your feed</h4><p>The curated feed contains real YouTube videos. Live regions use popular public videos from YouTube, and search finds related videos. Enter an optional @handle to import a channel name, avatar and recent uploads. YouTube does not provide your personal Home recommendations through its API.</p>
<p>If live lookup is unavailable, the site shows real curated videos without live statistics. The site owner can enable live mode with a server-side YouTube Data API key.</p>`,
  );
const topicSelect = $("#topic");
for (const [code, name] of Object.entries(topics))
  topicSelect.add(new Option(name, code));
for (const [code, name] of Object.entries(markets))
  market.add(new Option(name, code));
function notice(message) {
  $("#status").textContent = message;
  $("#status").hidden = !message;
}
function setPool(videos) {
  pool = videos;
  order = pool.slice();
  render();
}
function curated(message = "") {
  setPool(realVideos);
  notice((message ? message + " " : "") + "Curated YouTube videos · live statistics unavailable.");
}
async function request(params) {
  const res = await fetch("/api/feed?" + new URLSearchParams(params));
  const result = await res.json();
  if (!res.ok) throw Error(result.error || "YouTube is unavailable.");
  return result;
}
async function load(region, query = "") {
  const seq = ++loading;
  if (region === "channel") {
    setPool(channelVideos.length ? channelVideos : realVideos);
    notice(channelVideos.length ? profile.name + " · Recent public uploads" : "No public uploads on this channel. Showing curated YouTube videos.");
    return;
  }
  if (!region && !query) {
    topicSelect.value = "popular";
    curated();
    return;
  }
  notice("Loading YouTube videos…");
  try {
    const topic = topicSelect.value;
    const result = await request(query ? { action: "search", q: query, region } : { region, topic });
    if (seq !== loading) return;
    if (result.mode !== "live") {
      market.value = "";
      topicSelect.value = "popular";
      curated("Live feed is unavailable.");
      return;
    }
    market.value = region;
    setPool(result.videos);
    notice("YouTube · " + (query ? "Search: " + query : topics[topic]) + " · " + markets[region] + " · Updated " +
      new Date(result.updated).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }));
  } catch (e) {
    if (seq !== loading) return;
    market.value = "";
    topicSelect.value = "popular";
    curated(e.message);
  }
}
$("#channelForm").onsubmit = async (event) => {
  event.preventDefault();
  const handle = $("#handle").value.trim();
  if (!handle) return;
  const seq = ++channelRequest;
  const feedSeq = loading;
  const button = $("#findChannel");
  const resultBox = $("#channelResult");
  resultBox.hidden = false;
  resultBox.textContent = "Finding channel…";
  button.disabled = true;
  try {
    const result = await request({ action: "channel", handle });
    if (seq !== channelRequest) return;
    profile = result.channel;
    channelVideos = result.videos || [];
    $("#channel").value = profile.name;
    resultBox.innerHTML = (profile.avatar ? '<img src="' + esc(profile.avatar) + '" alt="">' : "") +
      '<span><b>' + esc(profile.name) + '</b><small>' + esc([profile.handle, profile.subscribers != null ? formatViews(profile.subscribers).replace(/views?$/, "subscribers") : "", channelVideos.length + " recent videos"].filter(Boolean).join(" · ")) + '</small></span><button type="button" id="clearChannel">Clear</button>';
    $("#clearChannel").onclick = () => {
      profile = null;
      channelVideos = [];
      $("#channel").value = "";
      $("#handle").value = "";
      resultBox.hidden = true;
      market.querySelector('option[value="channel"]')?.remove();
      if (!market.value) { market.value = "US"; load("US"); } else render();
    };
    if (!market.querySelector('option[value="channel"]')) market.add(new Option("My channel uploads", "channel"));
    if (feedSeq === loading) {
      market.value = "channel";
      topicSelect.value = "popular";
      load("channel");
    } else render();
  } catch (e) {
    if (seq === channelRequest) resultBox.textContent = e.message;
  } finally {
    if (seq === channelRequest) button.disabled = false;
  }
};
$("#searchForm").onsubmit = (event) => {
  event.preventDefault();
  const query = $("#query").value.trim();
  if (!query) return;
  const region = Object.hasOwn(markets, market.value) ? market.value : "US";
  topicSelect.value = "popular";
  load(region, query);
};
$("#useTitle").onclick = () => {
  const title = $("#title").value.trim();
  if (!title || title === "Your next video") {
    $("#query").focus();
    return;
  }
  $("#query").value = title;
  $("#searchForm").requestSubmit();
};
topicSelect.onchange = () => load(Object.hasOwn(markets, market.value) ? market.value : "US");
market.onchange = () => load(market.value);
market.value = "US";
curated();
load("US");
