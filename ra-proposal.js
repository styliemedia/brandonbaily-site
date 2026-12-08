// Stunt proposal builder (ra-proposal.html).
// Everything is stored in this browser's localStorage; nothing is sent anywhere.
(function () {
  const STORE = "bb-ra-proposals-v1";
  const DEFAULTS = { forName: "RA Monster Events", byName: "Brandon Baily", email: "info@brandonbaily.co.uk", actType: "Combined act", version: "1" };
  const LISTS = {
    steps: { fields: [["name", "input", "Stunt name"], ["text", "textarea", "What the crowd sees"]], pair: false, photo: true },
    risks: { fields: [["hazard", "input", "Hazard"], ["control", "input", "Control"]], pair: true },
  };


  // The 2027 show, used to start every new proposal.
  const SHOW_2027 = {
    title: "The Stunt Riders Show – 2027",
    slot: "bikes, quads, stunt vehicles and fire!",
    actType: "Bikes, quads, cars and fire",
    duration: "30",
    perDay: "Twice a day",
    summary: "We bring together stunts on bikes, quads, stunt vehicles and fire in a jam-packed 30-minute show, performed twice a day and rounded off with live commentary that's perfect for all ages.\n\nThe team bring real enthusiasm to the arena: they don't just perform in front of the crowd, they bring the show to life and get the crowd involved.\n\nFrom balance stunts on bikes to stunts on cars, finishing with fire, the show entertains every audience.",
    steps: [
      ["Team intro", "The riders burst into the arena one after another, waving to the crowd as the commentator introduces the team and sets the scene for what's to come."],
      ["Fire hoop", "A blazing hoop of fire, and every member of the team rides through it, right down to our youngest riders."],
      ["Feet on seat and feet over bars", "Back to where every stunt rider starts. These balance stunts show the crowd how riders learn to control their bikes, with our younger riders showing off their skills as they lap the arena.", "assets/stunt-riders-show/tricks.jpg"],
      ["Backwards", "A classic. Riders turn round and face the wrong way on a motorbike or quad, then try it on a push bike too, which always gets a laugh."],
      ["Wheelie bikes", "Our bike riders take to the back wheel, showing off a range of wheelie styles around the arena."],
      ["Wheelie quad", "A quad might be easier to wheelie than a bike, but try doing it slowly across the arena while taking a selfie on someone's phone from the crowd."],
      ["Quad wheelie donuts", "Something never seen in the arena before. With one back tyre let down, the quad wheelies in tight circles around a brave volunteer standing in the middle."],
      ["Two-wheel drive", "A rider tips a quad onto two wheels and keeps it there around the arena, climbing around the bike as it goes, before picking up a passenger for a two-up, two-wheel ride."],
      ["Uber bike", "How many passengers can one rider carry? Climb aboard for the arena's very own Uber ride.", "assets/stunt-riders-show/titanic.jpg"],
      ["Uber wheelie quad", "The whole team piles onto one quad and tries, with plenty of comedy, to wheelie it up the arena.", "assets/stunt-riders-show/taxi.jpg"],
      ["Human ramp", "One unlucky rider draws the short straw and lies on the ground while their teammates jump right over them."],
      ["Double bike jump", "Two bikes take off from a medium ramp side by side, then go again for a daring cross jump, passing each other in mid-air."],
      ["Kids' jump", "Our young riders show what they can do, jumping a small ramp through smoke and, of course, fire."],
      ["The shoulders ride", "Our youngest rider sits on a rider's shoulders, waving to the crowd as they ride around the arena."],
      ["Two-wheel-drive Jeep", "A stunt driver tips a car onto two wheels and drives it around the arena. Whatever the ground is like, Brandon takes it on in a full suit, James Bond style, even picking up a passenger and having one of the jumpers fly right over the top while he's on two wheels.", "assets/stunt-riders-show/car.jpg"],
      ["Ramp-to-ground jump", "Our jumpers launch high into the air off the ramp and land on the ground, clearing obstacles and fire, with every jump bigger than the last.", "assets/stunt-riders-show/jumps.jpg"],
      ["Quad jump", "A quad stunt rider takes on the ramp, flying over fire and even through a hoop of flames. Not quite as big as the ramp-to-ground jump, but the perfect warm-up, especially with the added fire."],
      ["Fire ride", "Our king of fire rides at a burning wall and blasts out the other side, sometimes on a wheelie, sometimes dragging burning wood and straw with him, just to heat things up.", "assets/stunt-riders-show/fire.jpg"],
      ["Fire drag", "A fire stunt rider lies on the ground and is dragged through a burning line of fire."],
      ["Man through fire", "Our fire stunt rider runs straight through a wall of burning fire. Will he come out the other side on fire?"],
      ["Outro", "The team finish with a theatrical send-off of waves, high fives and selfies, getting everyone on their feet to celebrate."],
    ].map(([name, text, img]) => ({ name, text, img: img || "" })),
  };

  const DEFAULT_COVER = "assets/stunt-riders-show/cover.jpg";
  const urls = {}; // photo id -> object URL
  let idbP;
  const form = document.getElementById("form");
  const doc = document.getElementById("doc");
  const savedList = document.getElementById("saved-list");
  const status = document.getElementById("status");

  let db = load();
  Object.values(db.items).forEach((p) => {
    // Older drafts used "time" for the step label.
    (p.steps || []).forEach((r) => { if (r.time && !r.name) r.name = r.time; delete r.time; });
    // A draft that was never filled in starts again from the 2027 show.
    // Give stunts from the 2027 template their show photo, unless it was removed.
    (p.steps || []).forEach((r) => { if (r.img === undefined) { const t = SHOW_2027.steps.find((x) => x.name === r.name); if (t && t.img) r.img = t.img; } });
    if (!p.title && !p.summary && !(p.steps || []).some((r) => r.name || r.text)) Object.assign(p, JSON.parse(JSON.stringify(SHOW_2027)));
  });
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
    return Object.assign({ date: new Date().toISOString().slice(0, 10), risks: [{}] }, DEFAULTS, JSON.parse(JSON.stringify(SHOW_2027)));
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
    const cover = document.getElementById("cover");
    cover.textContent = "";
    cover.append(photoPicker(p, "cover", "cover photo", DEFAULT_COVER));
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
      if (LISTS[key].photo) fields.append(photoPicker(row, "img", "photo for " + (row.name || "stunt " + (i + 1))));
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
  // A thumbnail with Add / Change / Remove photo buttons. Saves the photo's id on obj[prop].
  function photoPicker(obj, prop, label, fallback) {
    const wrap = document.createElement("div");
    wrap.className = "pb__photo";
    const draw = () => {
      wrap.textContent = "";
      const src = imgSrc(obj[prop], fallback);
      if (src) { const im = document.createElement("img"); im.src = src; im.alt = ""; wrap.append(im); }
      const pick = document.createElement("label");
      pick.className = "pb__btn pb__file";
      pick.textContent = src ? "Change photo" : "+ Add photo";
      const input = document.createElement("input");
      input.type = "file"; input.accept = "image/*";
      input.setAttribute("aria-label", (src ? "Change " : "Add ") + label);
      input.addEventListener("change", async () => {
        const file = input.files[0];
        if (!file) return;
        pick.firstChild.textContent = "Adding…";
        try { obj[prop] = await saveImage(file); draw(); changed(); }
        catch (e) { alert("Couldn't use that photo. Try a JPEG or PNG."); draw(); }
      });
      pick.append(input);
      wrap.append(pick);
      if (src) {
        const rm = tool("Remove photo", "Remove " + label, () => { obj[prop] = fallback ? "none" : ""; draw(); changed(); cleanImages(); });
        wrap.append(rm);
      }
    };
    draw();
    return wrap;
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
    (proposal()[key] || (proposal()[key] = [])).push({});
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
    cleanImages();
  });

  // ---------- preview ----------
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const has = (s) => s != null && String(s).trim() !== "";
  const fmtDate = (d) => { if (!d) return ""; const x = new Date(d + "T12:00:00"); return isNaN(x) ? d : x.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }); };
  const filled = (rows, keys) => (rows || []).filter((r) => keys.some((k) => has(r[k])));
  const links = (text) => (text || "").split(/\s*\n\s*/).filter(Boolean);
  const safeUrl = (u) => /^https?:\/\//i.test(u) ? u : null;

  function section(title, html, cls) { return html ? '<section class="doc__section' + (cls ? " " + cls : "") + '"><h2>' + title + "</h2>" + html + "</section>" : ""; }
  function dl(pairs) {
    const rows = pairs.filter(([, v]) => has(v)).map(([k, v]) => "<div><dt>" + k + "</dt><dd>" + esc(v) + "</dd></div>").join("");
    return rows ? '<dl class="doc__dl">' + rows + "</dl>" : "";
  }

  function render() {
    const p = proposal();
    const steps = filled(p.steps, ["name", "text", "img"]);
    const risks = filled(p.risks, ["hazard", "control"]);
    const facts = [["Act", p.actType], ["Show length", has(p.duration) ? p.duration + (/^\d+(\.\d+)?$/.test(String(p.duration).trim()) ? " min" : "") : ""], ["Shows a day", p.perDay], ["Arena", p.arenaSize], ["Fee", p.fee]].filter(([, v]) => has(v));
    const cover = imgSrc(p.cover, DEFAULT_COVER);

    let html = '<header class="doc__top"><p class="doc__brand">Brandon <span>Baily</span></p><p class="doc__meta">Show proposal' +
      (has(p.version) ? " · v" + esc(p.version) : "") + (has(p.date) ? "<br>" + esc(fmtDate(p.date)) : "") + "</p></header>";
    html += '<div class="doc__hero' + (cover ? " doc__hero--photo" : "") + '">' + (cover ? '<img src="' + esc(cover) + '" alt="">' : "") + '<div class="doc__hero-text">';
    html += '<p class="doc__kicker">Show proposal</p>';
    html += '<h1 class="doc__title">' + (has(p.title) ? esc(p.title) : '<span class="doc__empty">Untitled show</span>') + "</h1>";
    if (has(p.forName)) html += '<p class="doc__for">for ' + esc(p.forName) + "</p>";
    if (has(p.slot)) html += '<p class="doc__shout">' + esc(p.slot) + "</p>";
    html += "</div></div>";
    if (facts.length) html += '<dl class="doc__facts">' + facts.map(([k, v]) => "<div><dt>" + k + "</dt><dd>" + esc(v) + "</dd></div>").join("") + "</dl>";

    html += section("The show", has(p.summary) ? p.summary.split(/\n\s*\n/).map((para) => '<p class="doc__text">' + esc(para.trim()) + "</p>").join("") : "");
    html += section("The stunts", steps.length ? '<ol class="doc__stunts">' + steps.map((s) => {
      const src = imgSrc(s.img);
      return '<li class="doc__stunt' + (src ? " doc__stunt--photo" : "") + '">' + (src ? '<img src="' + esc(src) + '" alt="' + esc(s.name || "") + '">' : "") +
        '<div><h3>' + esc(s.name || "") + "</h3>" + (has(s.text) ? '<p class="doc__text">' + esc(s.text) + "</p>" : "") + "</div></li>";
    }).join("") + "</ol>" : "", "doc__section--stunts");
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
    document.title = (has(p.title) ? p.title + " | " : "") + "Show proposal | Brandon Baily";
    updateEmail();
  }

  // ---------- plain-text version (email / copy) ----------
  function asText() {
    const p = proposal();
    const out = [];
    const line = (k, v) => { if (has(v)) out.push(k + ": " + v); };
    const head = (t) => out.push("", t.toUpperCase(), "-".repeat(t.length));
    out.push((p.title || "Untitled show").toUpperCase() + (has(p.forName) ? " for " + p.forName : ""), "Show proposal from " + (p.byName || "Brandon Baily"));
    line("Date", fmtDate(p.date)); line("Version", p.version);
    out.push("");
    line("Act", p.actType); line("Show length", has(p.duration) && /^\d+$/.test(String(p.duration).trim()) ? p.duration + " min" : p.duration); line("Shows a day", p.perDay);
    if (has(p.summary)) { head("The show"); out.push(p.summary); }
    const steps = filled(p.steps, ["name", "text"]);
    if (steps.length) { head("The stunts"); steps.forEach((s, i) => out.push((i + 1) + ". " + (has(s.name) ? s.name + ": " : "") + (s.text || ""))); }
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
    document.getElementById("email").href = "mailto:?subject=" + encodeURIComponent((p.title || "Show proposal") + (has(p.forName) ? " for " + p.forName : "")) + "&body=" + encodeURIComponent(asText());
  }
  document.getElementById("copy").addEventListener("click", async (e) => {
    const b = e.currentTarget;
    try { await navigator.clipboard.writeText(asText()); b.textContent = "Copied!"; }
    catch (err) { b.textContent = "Couldn't copy"; }
    setTimeout(() => { b.textContent = "Copy as text"; }, 1800);
  });

  // ---------- print, backup ----------
  ["print", "print2"].forEach((id) => document.getElementById(id).addEventListener("click", () => window.print()));

  document.getElementById("export").addEventListener("click", async () => {
    const p = proposal();
    const name = (p.title || "stunt-proposal").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "stunt-proposal";
    const a = document.createElement("a");
    const out = JSON.parse(JSON.stringify(p));
    out.images = {};
    for (const id of imageIds(p)) { const blob = await getImage(id); if (blob) out.images[id] = await blobToDataUrl(blob); }
    a.href = URL.createObjectURL(new Blob([JSON.stringify(out, null, 2)], { type: "application/json" }));
    a.download = name + ".json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });
  document.getElementById("import").addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (!file) return;
    file.text().then(async (t) => {
      const data = JSON.parse(t);
      if (!data || typeof data !== "object" || Array.isArray(data)) throw new Error("bad file");
      const images = data.images || {};
      delete data.images;
      for (const [id, url] of Object.entries(images)) {
        if (typeof url !== "string" || !url.startsWith("data:image/")) continue;
        const blob = await (await fetch(url)).blob();
        await putImage(id, blob);
        urls[id] = URL.createObjectURL(blob);
      }
      ["steps", "risks"].forEach((k) => { if (!Array.isArray(data[k])) data[k] = [{}]; });
      open(create(data));
    }).catch(() => alert("That file isn't a proposal backup.")).finally(() => { e.target.value = ""; });
  });

  // ---------- photos (kept in IndexedDB: too big for localStorage) ----------
  function idb() {
    return idbP || (idbP = new Promise((res, rej) => {
      const r = indexedDB.open("bb-ra-photos", 1);
      r.onupgradeneeded = () => r.result.createObjectStore("photos");
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    }));
  }
  async function tx(mode, fn) {
    const d = await idb();
    return new Promise((res, rej) => {
      const t = d.transaction("photos", mode);
      const req = fn(t.objectStore("photos"));
      t.oncomplete = () => res(req && req.result);
      t.onerror = () => rej(t.error);
    });
  }
  const putImage = (id, blob) => tx("readwrite", (s) => s.put(blob, id));
  const getImage = (id) => tx("readonly", (s) => s.get(id));
  function imgSrc(id, fallback) {
    if (id === "none") return "";
    if (id && urls[id]) return urls[id];
    if (id && id.startsWith("assets/")) return id; // photo that ships with the site
    return fallback || "";
  }
  function imageIds(p) {
    return [p.cover, ...(p.steps || []).map((r) => r.img)].filter((id) => id && id !== "none" && !id.startsWith("assets/"));
  }
  async function cleanImages() {
    try {
      const used = new Set(Object.values(db.items).flatMap(imageIds));
      const keys = await tx("readonly", (s) => s.getAllKeys());
      await tx("readwrite", (s) => { keys.filter((k) => !used.has(k)).forEach((k) => { s.delete(k); if (urls[k]) { URL.revokeObjectURL(urls[k]); delete urls[k]; } }); });
    } catch (e) { /* nothing to clean */ }
  }
  // Shrink big phone photos so they stay quick to print.
  async function saveImage(file) {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
    const c = document.createElement("canvas");
    c.width = Math.round(bmp.width * scale); c.height = Math.round(bmp.height * scale);
    c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
    const blob = await new Promise((res) => c.toBlob(res, "image/jpeg", .85));
    const id = "img" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    await putImage(id, blob);
    urls[id] = URL.createObjectURL(blob);
    return id;
  }
  const blobToDataUrl = (blob) => new Promise((res) => { const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(blob); });

  (async function start() {
    try {
      const ids = await tx("readonly", (s) => s.getAllKeys());
      for (const id of ids) { const b = await getImage(id); if (b) urls[id] = URL.createObjectURL(b); }
    } catch (e) { status.textContent = "Photos can't be saved in this browser."; }
    fillForm();
    renderSaved();
    render();
    persist();
  })();
})();
