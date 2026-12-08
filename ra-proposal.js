// Stunt proposal builder (ra-proposal.html).
// Everything is stored in this browser's localStorage; nothing is sent anywhere.
(function () {
  const STORE = "bb-ra-proposals-v1";
  const DEFAULTS = { forName: "RA Monster Events", byName: "Brandon Baily", email: "info@brandonbaily.co.uk", actType: "Car stunt", version: "1" };
  const LISTS = {
    steps: { fields: [["time", "input", "Cue / time (optional)"], ["text", "textarea", "What happens"]], pair: false },
    risks: { fields: [["hazard", "input", "Hazard"], ["control", "input", "Control"]], pair: true },
  };

  const form = document.getElementById("form");
  const doc = document.getElementById("doc");
  const savedList = document.getElementById("saved-list");
  const status = document.getElementById("status");

  let db = load();
  let current = db.current && db.items[db.current] ? db.current : null;
  if (!current) current = create();

  // ---------- storage ----------
  function load() {
    try { return JSON.parse(localStorage.getItem(STORE)) || { items: {}, current: null }; }
    catch (e) { return { items: {}, current: null }; }
  }
  function persist() {
    db.current = current;
    try { localStorage.setItem(STORE, JSON.stringify(db)); status.textContent = "Saved in this browser · " + new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }); }
    catch (e) { status.textContent = "Couldn't save in this browser. Download a backup to keep your work."; }
  }
  function blank() {
    return Object.assign({ date: new Date().toISOString().slice(0, 10), steps: [{}], risks: [{}] }, DEFAULTS);
  }
  function create(data) {
    const id = "p" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    db.items[id] = Object.assign(blank(), data || {}, { updated: Date.now() });
    return id;
  }
  const proposal = () => db.items[current];

  // ---------- editor ----------
  function fillForm() {
    const p = proposal();
    [...form.elements].forEach((el) => { if (el.name) el.value = p[el.name] != null ? p[el.name] : ""; });
    Object.keys(LISTS).forEach(renderList);
  }

  function renderList(key) {
    const ol = form.querySelector('[data-list="' + key + '"]');
    const rows = proposal()[key] || (proposal()[key] = []);
    ol.textContent = "";
    rows.forEach((row, i) => {
      const li = document.createElement("li");
      li.className = "pb__item";
      const fields = document.createElement("div");
      fields.className = "pb__item-fields" + (LISTS[key].pair ? " pb__item-fields--pair" : "");
      LISTS[key].fields.forEach(([name, tag, placeholder]) => {
        const el = document.createElement(tag);
        if (tag === "textarea") el.rows = 2;
        el.placeholder = placeholder;
        el.setAttribute("aria-label", placeholder + " " + (i + 1));
        el.value = row[name] || "";
        el.addEventListener("input", () => { row[name] = el.value; changed(); });
        fields.append(el);
      });
      const tools = document.createElement("div");
      tools.className = "pb__item-tools";
      tools.append(
        tool("↑", "Move up", () => move(key, i, -1), i === 0),
        tool("↓", "Move down", () => move(key, i, 1), i === rows.length - 1),
        tool("✕", "Remove", () => { rows.splice(i, 1); renderList(key); changed(); })
      );
      li.append(fields, tools);
      ol.append(li);
    });
  }
  function tool(text, label, fn, disabled) {
    const b = document.createElement("button");
    b.type = "button"; b.className = "pb__btn"; b.textContent = text; b.title = label;
    b.setAttribute("aria-label", label); b.disabled = !!disabled;
    if (disabled) b.style.opacity = .35;
    b.addEventListener("click", fn);
    return b;
  }
  function move(key, i, dir) {
    const rows = proposal()[key];
    const [r] = rows.splice(i, 1);
    rows.splice(i + dir, 0, r);
    renderList(key); changed();
  }

  form.addEventListener("input", (e) => {
    if (!e.target.name) return;
    proposal()[e.target.name] = e.target.value;
    changed();
    if (e.target.name === "title") renderSaved();
  });
  form.addEventListener("submit", (e) => e.preventDefault());
  form.querySelectorAll("[data-add]").forEach((b) => b.addEventListener("click", () => {
    const key = b.dataset.add;
    proposal()[key].push({});
    renderList(key); changed();
    const lastRow = form.querySelector('[data-list="' + key + '"] li:last-child input, [data-list="' + key + '"] li:last-child textarea');
    if (lastRow) lastRow.focus();
  }));

  let timer;
  function changed() {
    proposal().updated = Date.now();
    render();
    clearTimeout(timer);
    timer = setTimeout(persist, 300);
  }
  addEventListener("pagehide", () => { clearTimeout(timer); persist(); });

  // ---------- saved proposals ----------
  function renderSaved() {
    savedList.textContent = "";
    Object.entries(db.items)
      .sort((a, b) => b[1].updated - a[1].updated)
      .forEach(([id, p]) => {
        const o = document.createElement("option");
        o.value = id;
        o.textContent = (p.title || "Untitled proposal") + " · " + new Date(p.updated).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
        savedList.append(o);
      });
    savedList.value = current;
  }
  function open(id) { current = id; fillForm(); renderSaved(); render(); persist(); }

  savedList.addEventListener("change", () => open(savedList.value));
  document.getElementById("new").addEventListener("click", () => open(create()));
  document.getElementById("duplicate").addEventListener("click", () => {
    const copy = JSON.parse(JSON.stringify(proposal()));
    copy.title = (copy.title || "Untitled proposal") + " (copy)";
    open(create(copy));
  });
  document.getElementById("delete").addEventListener("click", () => {
    if (!confirm('Delete "' + (proposal().title || "Untitled proposal") + '"? This can\'t be undone.')) return;
    delete db.items[current];
    const next = Object.keys(db.items).sort((a, b) => db.items[b].updated - db.items[a].updated)[0];
    open(next || create());
  });

  // ---------- preview ----------
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const has = (s) => s != null && String(s).trim() !== "";
  const fmtDate = (d) => { if (!d) return ""; const x = new Date(d + "T12:00:00"); return isNaN(x) ? d : x.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }); };
  const filled = (rows, keys) => (rows || []).filter((r) => keys.some((k) => has(r[k])));
  const links = (text) => (text || "").split(/\s*\n\s*/).filter(Boolean);
  const safeUrl = (u) => /^https?:\/\//i.test(u) ? u : null;

  function section(title, html) { return html ? '<section class="doc__section"><h2>' + title + "</h2>" + html + "</section>" : ""; }
  function dl(pairs) {
    const rows = pairs.filter(([, v]) => has(v)).map(([k, v]) => "<div><dt>" + k + "</dt><dd>" + esc(v) + "</dd></div>").join("");
    return rows ? '<dl class="doc__dl">' + rows + "</dl>" : "";
  }

  function render() {
    const p = proposal();
    const steps = filled(p.steps, ["time", "text"]);
    const risks = filled(p.risks, ["hazard", "control"]);
    const facts = [["Act", p.actType], ["Duration", has(p.duration) ? p.duration + (/^\d+(\.\d+)?$/.test(String(p.duration).trim()) ? " min" : "") : ""], ["Arena", p.arenaSize], ["Fee", p.fee]].filter(([, v]) => has(v));

    let html = '<header class="doc__top"><p class="doc__brand">Brandon <span>Baily</span></p><p class="doc__meta">Stunt proposal' +
      (has(p.version) ? " · v" + esc(p.version) : "") + (has(p.date) ? "<br>" + esc(fmtDate(p.date)) : "") + "</p></header>";
    html += '<p class="doc__kicker">Prepared for ' + esc(p.forName || "RA Monster Events") + "</p>";
    html += '<h1 class="doc__title">' + (has(p.title) ? esc(p.title) : '<span class="doc__empty">Untitled stunt</span>') + "</h1>";
    if (has(p.slot)) html += '<p class="doc__shout">' + esc(p.slot) + "</p>";
    if (facts.length) html += '<dl class="doc__facts">' + facts.map(([k, v]) => "<div><dt>" + k + "</dt><dd>" + esc(v) + "</dd></div>").join("") + "</dl>";

    html += section("The pitch", has(p.summary) ? '<p class="doc__text">' + esc(p.summary) + "</p>" : "");
    html += section("Running order", steps.length ? '<ol class="doc__steps">' + steps.map((s) => "<li>" + (has(s.time) ? "<b>" + esc(s.time) + "</b>" : "") + '<span class="doc__text">' + esc(s.text) + "</span></li>").join("") + "</ol>" : "");
    html += section("Vehicles, kit and crew", dl([["Vehicles", p.vehicles], ["Props and kit", p.kit], ["Performers and crew", p.crew]]));
    html += section("Arena requirements", dl([["Minimum size", p.arenaSize], ["Surface", p.surface], ["Crowd line", p.crowdLine], ["Set-up / strike", p.setup], ["Other needs", p.arenaNotes]]));
    html += section("Safety", risks.length ? '<table class="doc__table"><thead><tr><th>Hazard</th><th>Control</th></tr></thead><tbody>' +
      risks.map((r) => "<tr><td>" + esc(r.hazard) + "</td><td>" + esc(r.control) + "</td></tr>").join("") + "</tbody></table>" +
      '<p style="margin-top:10px;color:#666;font-size:.85rem">Full risk assessment and insurance details available on request.</p>' : "");
    html += section("Rehearsal, dates and cost", dl([["Rehearsal", p.rehearsal], ["Events / dates", p.dates], ["Fee", p.fee], ["One-off costs", p.costs]]));
    const ls = links(p.links);
    html += section("References", (ls.length ? '<ul class="doc__links">' + ls.map((l) => "<li>" + (safeUrl(l) ? '<a href="' + esc(l) + '">' + esc(l) + "</a>" : esc(l)) + "</li>").join("") + "</ul>" : "") +
      (has(p.notes) ? '<p class="doc__text"' + (ls.length ? ' style="margin-top:10px"' : "") + ">" + esc(p.notes) + "</p>" : ""));

    html += '<footer class="doc__foot"><span>' + esc(p.byName || "Brandon Baily") + "</span><span>" +
      [p.email, p.phone].filter(has).map(esc).join(" · ") + "</span><span>brandonbaily.co.uk</span></footer>";
    doc.innerHTML = html;
    document.title = (has(p.title) ? p.title + " | " : "") + "Stunt proposal | Brandon Baily";
    updateEmail();
  }

  // ---------- plain-text version (email / copy) ----------
  function asText() {
    const p = proposal();
    const out = [];
    const line = (k, v) => { if (has(v)) out.push(k + ": " + v); };
    const head = (t) => out.push("", t.toUpperCase(), "-".repeat(t.length));
    out.push("STUNT PROPOSAL: " + (p.title || "Untitled stunt"), "For " + (p.forName || "RA Monster Events") + " · from " + (p.byName || "Brandon Baily"));
    line("Date", fmtDate(p.date)); line("Version", p.version);
    out.push("");
    line("Act", p.actType); line("Duration", p.duration); line("Slot", p.slot);
    if (has(p.summary)) { head("The pitch"); out.push(p.summary); }
    const steps = filled(p.steps, ["time", "text"]);
    if (steps.length) { head("Running order"); steps.forEach((s, i) => out.push((i + 1) + ". " + (has(s.time) ? "[" + s.time + "] " : "") + (s.text || ""))); }
    if ([p.vehicles, p.kit, p.crew].some(has)) { head("Vehicles, kit and crew"); line("Vehicles", p.vehicles); line("Props and kit", p.kit); line("Performers and crew", p.crew); }
    if ([p.arenaSize, p.surface, p.crowdLine, p.setup, p.arenaNotes].some(has)) { head("Arena requirements"); line("Minimum size", p.arenaSize); line("Surface", p.surface); line("Crowd line", p.crowdLine); line("Set-up / strike", p.setup); line("Other needs", p.arenaNotes); }
    const risks = filled(p.risks, ["hazard", "control"]);
    if (risks.length) { head("Safety"); risks.forEach((r) => out.push("- " + (r.hazard || "") + (has(r.control) ? ": " + r.control : ""))); }
    if ([p.rehearsal, p.dates, p.fee, p.costs].some(has)) { head("Rehearsal, dates and cost"); line("Rehearsal", p.rehearsal); line("Events / dates", p.dates); line("Fee", p.fee); line("One-off costs", p.costs); }
    if (has(p.links) || has(p.notes)) { head("References"); if (has(p.links)) out.push(p.links); if (has(p.notes)) out.push(p.notes); }
    out.push("", "--", p.byName || "Brandon Baily");
    [p.email, p.phone].filter(has).forEach((x) => out.push(x));
    out.push("brandonbaily.co.uk");
    return out.join("\n");
  }
  function updateEmail() {
    const p = proposal();
    document.getElementById("email").href = "mailto:?subject=" + encodeURIComponent("Stunt proposal: " + (p.title || "Untitled stunt")) + "&body=" + encodeURIComponent(asText());
  }
  document.getElementById("copy").addEventListener("click", async (e) => {
    const b = e.currentTarget;
    try { await navigator.clipboard.writeText(asText()); b.textContent = "Copied!"; }
    catch (err) { b.textContent = "Couldn't copy"; }
    setTimeout(() => { b.textContent = "Copy as text"; }, 1800);
  });

  // ---------- print, backup ----------
  ["print", "print2"].forEach((id) => document.getElementById(id).addEventListener("click", () => window.print()));

  document.getElementById("export").addEventListener("click", () => {
    const p = proposal();
    const name = (p.title || "stunt-proposal").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "stunt-proposal";
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify(p, null, 2)], { type: "application/json" }));
    a.download = name + ".json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });
  document.getElementById("import").addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (!file) return;
    file.text().then((t) => {
      const data = JSON.parse(t);
      if (!data || typeof data !== "object" || Array.isArray(data)) throw new Error("bad file");
      ["steps", "risks"].forEach((k) => { if (!Array.isArray(data[k])) data[k] = [{}]; });
      open(create(data));
    }).catch(() => alert("That file isn't a proposal backup.")).finally(() => { e.target.value = ""; });
  });

  fillForm();
  renderSaved();
  render();
  persist();
})();
