const $ = (s) => document.querySelector(s);
const MOOD_META = {
  misteri: { ic: "🌒", desc: "legenda, mitos, kisah gaib" },
  sejarah: { ic: "🏛️", desc: "kerajaan, tokoh, tradisi" },
  alam: { ic: "🌿", desc: "flora, fauna, fenomena" },
};
const STEP_LABELS = ["Penulisan Naskah", "Pembuatan Gambar 3D", "Voiceover & Subtitle", "Animasi Kamera Sinematik", "Penggabungan Akhir"];
const STATUS = { done: "selesai", error: "gagal", running: "diproses", queued: "antre" };
let cfg = null, mood = "misteri", pollTimer = null, currentJob = null;

async function init() {
  cfg = await (await fetch("/api/config")).json();
  // nuansa
  const moods = $("#moods");
  for (const [k, label] of Object.entries(cfg.moods)) {
    const b = document.createElement("button");
    b.type = "button"; b.className = "chip"; b.setAttribute("role", "radio"); b.dataset.k = k;
    b.innerHTML = `<span class="ic">${MOOD_META[k]?.ic || "✦"}</span><b>${label}</b><small>${MOOD_META[k]?.desc || ""}</small>`;
    b.onclick = () => setMood(k);
    moods.appendChild(b);
  }
  // suara
  for (const [k, label] of Object.entries(cfg.voices)) {
    const id = (cfg.voice_ids[k] || "").replace("id-ID-", "").replace("Neural", "");
    $("#voice").add(new Option(`${label} (${id})`, k));
  }
  // musik bawaan
  $("#builtin").add(new Option("Otomatis sesuai nuansa", "auto"));
  for (const m of cfg.music) $("#builtin").add(new Option(m.label, m.key));
  $("#builtin").add(new Option("Tanpa musik", "none"));
  setMood("misteri");
  renderSteps(STEP_LABELS.map((l) => ({ label: l, state: "pending", detail: "" })));
  // badge mode
  const badge = $("#modeBadge");
  badge.hidden = false;
  if (cfg.demo.gemini) badge.textContent = "100% gratis · isi GEMINI_API_KEY di .env untuk naskah asli (sekarang naskah contoh)";
  else { badge.textContent = `100% gratis · ${cfg.models.script} + Pollinations + Edge TTS`; badge.classList.add("ok"); }
  loadHistory();
  const last = new URLSearchParams(location.search).get("job");
  if (last) openJob(last);
}

function setMood(k) {
  mood = k;
  document.querySelectorAll(".chip").forEach((c) => c.setAttribute("aria-checked", String(c.dataset.k === k)));
}

// input interaktif
$("#topic").addEventListener("input", (e) => {
  const n = e.target.value.trim() ? e.target.value.trim().split(/\s+/).length : 0;
  $("#wc").textContent = `${n} kata`;
});
$("#speed").addEventListener("input", (e) => ($("#speedOut").textContent = Number(e.target.value).toFixed(2) + "x"));
$("#vol").addEventListener("input", (e) => ($("#volOut").textContent = e.target.value + "%"));

const drop = $("#drop"), fileInput = $("#music");
["dragover", "dragenter"].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.add("over"); }));
["dragleave", "drop"].forEach((ev) => drop.addEventListener(ev, () => drop.classList.remove("over")));
drop.addEventListener("drop", (e) => {
  e.preventDefault();
  if (e.dataTransfer.files[0]) { fileInput.files = e.dataTransfer.files; onFile(); }
});
fileInput.addEventListener("change", onFile);
function onFile() {
  const f = fileInput.files[0];
  if (!f) return resetFile();
  if (!/\.(mp3|wav)$/i.test(f.name)) { showErr("File musik harus .mp3 atau .wav"); return resetFile(); }
  drop.classList.add("has");
  $("#dropText").innerHTML = `<b>${escapeHtml(f.name)}</b><br><small>${(f.size / 1048576).toFixed(1)} MB · akan di-loop & fade-out otomatis</small>`;
  $("#clearMusic").hidden = false;
  $("#builtinWrap").hidden = true;
}
function resetFile() {
  fileInput.value = "";
  drop.classList.remove("has");
  $("#dropText").innerHTML = `<b>Unggah musik daerah</b> (.mp3 / .wav)<br><small>sape, kecapi, gamelan, ambient tradisional…</small>`;
  $("#clearMusic").hidden = true;
  $("#builtinWrap").hidden = false;
}
$("#clearMusic").addEventListener("click", (e) => { e.preventDefault(); e.stopPropagation(); resetFile(); });

const audio = $("#previewAudio");
$("#previewBtn").addEventListener("click", () => {
  let key = $("#builtin").value;
  if (key === "auto") key = cfg.mood_music[mood];
  if (key === "none") return;
  if (!audio.paused && audio.dataset.key === key) { audio.pause(); $("#previewBtn").textContent = "▶ Dengar"; return; }
  audio.src = `/music/${key}.mp3`; audio.dataset.key = key;
  audio.volume = Math.max(0.15, $("#vol").value / 60);
  audio.play(); $("#previewBtn").textContent = "❚❚ Stop";
});
audio.addEventListener("ended", () => ($("#previewBtn").textContent = "▶ Dengar"));

// kirim
$("#form").addEventListener("submit", async (e) => {
  e.preventDefault();
  showErr("");
  const fd = new FormData();
  fd.append("topic", $("#topic").value);
  fd.append("mood", mood);
  fd.append("voice", $("#voice").value);
  fd.append("speed", $("#speed").value);
  fd.append("music_volume", $("#vol").value);
  fd.append("builtin_music", $("#builtin").value);
  if (fileInput.files[0]) fd.append("music", fileInput.files[0]);
  $("#go").disabled = true; $("#go").textContent = "Memproses…";
  audio.pause();
  try {
    const r = await fetch("/api/generate", { method: "POST", body: fd });
    const j = await r.json();
    if (!r.ok) throw new Error(j.detail || "Gagal memulai");
    resetPlayer();
    openJob(j.id);
  } catch (err) {
    showErr(err.message);
    $("#go").disabled = false; $("#go").textContent = "Buat Video";
  }
});

function openJob(id) {
  currentJob = id;
  history.replaceState(null, "", `?job=${id}`);
  clearInterval(pollTimer);
  poll();
  pollTimer = setInterval(poll, 1200);
}

async function poll() {
  const r = await fetch(`/api/jobs/${currentJob}`);
  if (!r.ok) { clearInterval(pollTimer); return; }
  const job = await r.json();
  renderSteps(job.steps);
  $("#pct").textContent = Math.round(job.progress) + "%";
  $("#barFill").style.width = job.progress + "%";
  $("#msg").textContent = job.error ? `❌ ${job.error}` : job.message;
  $("#logs").textContent = job.logs.join("\n");
  if (job.previews?.length && !$("#player").src) renderThumbs(job.previews);
  if (job.script) renderScript(job.script);
  const running = job.status === "running" || job.status === "queued";
  $("#go").disabled = running; $("#go").textContent = running ? "Memproses…" : "Buat Video";
  if (!running) {
    clearInterval(pollTimer);
    loadHistory();
    if (job.status === "done") showResult(job.result);
  }
}

function renderSteps(steps) {
  const ol = $("#steps");
  ol.innerHTML = "";
  steps.forEach((s, i) => {
    const li = document.createElement("li");
    li.className = s.state;
    const mark = s.state === "done" ? "✓" : s.state === "error" ? "!" : i + 1;
    li.innerHTML = `<span class="dot">${mark}</span><div><b>${s.label}</b><small>${escapeHtml(s.detail || (s.state === "pending" ? "menunggu" : ""))}</small></div>`;
    ol.appendChild(li);
  });
}

function renderThumbs(list) {
  const t = $("#thumbs");
  if (t.childElementCount === list.length) return;
  t.innerHTML = list.slice(0, 15).map((u) => `<img src="${u}" alt="">`).join("");
  $("#phText").textContent = "Gambar 3D sudah jadi — merekam narasi & menggerakkan kamera…";
}

function renderScript(s) {
  $("#scriptBox").hidden = false;
  $("#scriptList").innerHTML = s.scenes.map((n) => `<li>${escapeHtml(n)}</li>`).join("");
  $("#vTitle").textContent = s.title;
}

function showResult(res) {
  const v = $("#player");
  v.src = res.video + "?t=" + Date.now();
  $(".phone").classList.add("ready");
  $("#vTitle").textContent = res.title;
  const demo = res.demo.gemini ? " · naskah contoh" : "";
  $("#vInfo").textContent = `${res.duration} detik · 1080×1920 · ${res.engines.join(", ")}${demo}`;
  $("#dl").href = res.download; $("#dl").hidden = false;
  $("#srt").href = res.srt; $("#srt").hidden = false;
  $("#captionBox").hidden = false;
  $("#caption").textContent = `${res.caption}\n\n${(res.hashtags || []).join(" ")}`;
}

function resetPlayer() {
  const v = $("#player"); v.removeAttribute("src"); v.load();
  $(".phone").classList.remove("ready");
  $("#thumbs").innerHTML = ""; $("#phText").textContent = "Pratinjau video 9:16 akan muncul di sini";
  ["#dl", "#srt", "#captionBox", "#scriptBox"].forEach((s) => ($(s).hidden = true));
  $("#vTitle").textContent = "Sedang diproduksi…"; $("#vInfo").textContent = "";
}

$("#copyCap").addEventListener("click", async () => {
  await navigator.clipboard.writeText($("#caption").textContent);
  $("#copyCap").textContent = "Tersalin ✓";
  setTimeout(() => ($("#copyCap").textContent = "Salin caption"), 1500);
});

async function loadHistory() {
  const list = await (await fetch("/api/jobs")).json();
  const ul = $("#history");
  ul.innerHTML = list.length ? "" : `<li class="muted">Belum ada produksi.</li>`;
  for (const j of list) {
    const li = document.createElement("li");
    const b = document.createElement("button");
    b.type = "button";
    const when = new Date(j.created * 1000).toLocaleString("id-ID", { dateStyle: "short", timeStyle: "short" });
    b.innerHTML = `<span>${escapeHtml(j.title || j.id)}<br><small>${when}</small></span><small class="st-${j.status}">${STATUS[j.status] || j.status}</small>`;
    b.onclick = () => { resetPlayer(); openJob(j.id); };
    li.appendChild(b); ul.appendChild(li);
  }
}

function showErr(m) { $("#formErr").hidden = !m; $("#formErr").textContent = m; }
function escapeHtml(s) { return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }

init();
