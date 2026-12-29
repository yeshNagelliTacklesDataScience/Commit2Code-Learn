// Commit2Code: shared helpers, the list of lessons, and the student's saved work.
// Work is kept in this browser first. cloud.js copies it to the student's account.
(function () {
  "use strict";

  const C2C = (window.C2C = window.C2C || {});

  // ---------------------------------------------------------------- helpers
  C2C.storage = {
    get(key) { try { return window.localStorage.getItem(key); } catch (e) { return null; } },
    set(key, value) { try { window.localStorage.setItem(key, value); } catch (e) { /* ignore */ } },
    remove(key) { try { window.localStorage.removeItem(key); } catch (e) { /* ignore */ } },
    json(key) { try { return JSON.parse(window.localStorage.getItem(key)); } catch (e) { return null; } },
    keys() { try { return Object.keys(window.localStorage); } catch (e) { return []; } },
  };
  const storage = C2C.storage;

  // Builds an element: h("p", { class: "x", text: "hi", onclick: fn, attrs: { role: "alert" } }, child)
  C2C.h = function (tag, props, ...children) {
    const node = document.createElement(tag);
    const p = props || {};
    Object.keys(p).forEach((k) => {
      const v = p[k];
      if (v === undefined || v === null || v === false) return;
      if (k === "class") node.className = v;
      else if (k === "text") node.textContent = v;
      else if (k === "attrs") Object.keys(v).forEach((a) => { if (v[a] !== null && v[a] !== undefined) node.setAttribute(a, v[a]); });
      else if (k.startsWith("on")) node.addEventListener(k.slice(2), v);
      else node[k] = v;
    });
    children.flat(Infinity).forEach((c) => {
      if (c === null || c === undefined || c === false) return;
      node.appendChild(typeof c === "string" ? document.createTextNode(c) : c);
    });
    return node;
  };

  // A saved date as a number, or 0 if it's missing or isn't a date.
  C2C.millis = (at) => (at && typeof at.toMillis === "function" ? at.toMillis() : 0);

  // The test settings in the address (?pyodide=, ?emulator=) only work on a
  // developer's own computer, so a shared link can't load someone else's code.
  C2C.isLocal = ["localhost", "127.0.0.1"].includes(location.hostname);

  // Everyone listens for changes in one place: C2C.on("store" | "cloud", fn).
  const listeners = {};
  C2C.on = (name, fn) => { (listeners[name] = listeners[name] || []).push(fn); };
  C2C.emit = (name, data) => { (listeners[name] || []).forEach((fn) => fn(data)); };

  // ---------------------------------------------------------------- lessons
  // done(run) decides when an exercise counts as finished. run has the code,
  // the starter code, and out: everything on screen, typed answers included.
  // This list also sets the order and the numbers on the lesson page. A long
  // lesson can give its exercises a "part" to group them under a label.
  const lines = (s) => s.split("\n").map((l) => l.trim()).filter(Boolean);
  const count = (s, word) => s.split(word).length - 1;
  const ran = () => true;
  const changed = (r) => r.code.trim() !== r.starter.trim();
  const prints = (want) => (r) => lines(r.out).join("\n") === want;

  C2C.LESSONS = [
    { id: "print", name: "Print & Input", exercises: [
      { id: "e1", name: "Say hello", done: (r) => changed(r) && lines(r.out).length >= 2 },
      { id: "e2", name: "Bug hunt", done: prints("Hi there!") },
      { id: "e3", name: "Build a chatbot", done: (r) => count(r.code, "input(") >= 3 && count(r.code, "print(") >= 3 },
    ] },
    { id: "variables", name: "Variables", exercises: [
      { id: "e4", name: "Predict, then run", done: ran },
      { id: "e5", name: "All about me", done: changed },
      { id: "e6", name: "Mad Libs", done: (r) => count(r.code, "input(") >= 4 && count(r.code, "print(") >= 3 },
    ] },
    { id: "types", name: "Data Types", exercises: [
      { id: "e7", name: "Calculator challenge", done: (r) => /\b86400\b/.test(r.out) && /\b604800\b/.test(r.out) },
      { id: "e8", name: "Fix the type error", done: (r) => /int\(/.test(r.code) && /^\d+$/.test(lines(r.out).pop() || "") },
      { id: "e9", name: "Future Me calculator", done: (r) => count(r.code, "print(") >= 4 },
    ] },
    { id: "conditionals", name: "If / Elif / Else", exercises: [
      { id: "e10", name: "True or False?", done: (r) => lines(r.out).length >= 6 },
      { id: "e11", name: "Secret password", done: changed },
      { id: "e12", name: "Weather helper", done: (r) => count(r.code, "elif ") >= 2 },
    ] },
    { id: "loops", name: "Loops", exercises: [
      { id: "e13", part: "for loops", name: "Predict the count", done: ran },
      { id: "e14", part: "for loops", name: "Team cheer", done: (r) => lines(r.out).length === 10 && lines(r.out).every((l) => /\d/.test(l)) },
      { id: "e15", part: "for loops", name: "Count it out", done: prints("2\n4\n6\n8\n10") },
      { id: "e16", part: "for loops", name: "Times table machine", done: (r) => /x 12 =/.test(r.out) },
      { id: "e23", part: "for loops", name: "Spell it out", done: (r) => /for \w+ in /.test(r.code) && lines(r.out).length >= 2 && lines(r.out).every((l) => /^give me an?\b/i.test(l)) },
      { id: "e17", part: "for loops", name: "Loop bug hunt", done: prints("Loop 0\nLoop 1\nLoop 2\nLoop 3\nLoop 4") },
      { id: "e18", part: "for loops", name: "Add it all up", done: (r) => /\b5050\b/.test(r.out) },
      { id: "e19", part: "while loops", name: "Rocket countdown", done: prints("10\n8\n6\n4\n2\nLiftoff!") },
      { id: "e20", part: "while loops", name: "Fix the infinite loop", done: (r) => lines(r.out).pop() === "Game over!" && lines(r.out).length === 4 },
      { id: "e21", part: "while loops", name: "The locked door", done: (r) => /wrong/i.test(r.out) },
      { id: "e24", part: "while loops", name: "Echo bot", done: (r) => /^\s+break\b/m.test(r.code) && /bye/i.test(lines(r.out).pop() || "") },
      { id: "e22", part: "while loops", name: "Guess the Number", done: changed },
    ] },
    { id: "methods", name: "Methods", soon: true, exercises: [] },
    { id: "collections", name: "Collections", soon: true, exercises: [] },
  ];
  C2C.exercise = (id) => {
    for (const lesson of C2C.LESSONS) {
      const ex = lesson.exercises.find((e) => e.id === id);
      if (ex) return Object.assign({ lesson: lesson }, ex);
    }
    return null;
  };
  C2C.TOTAL_EXERCISES = C2C.LESSONS.reduce((n, l) => n + l.exercises.length, 0);

  // ------------------------------------------------------------- saved work
  // Guests use the same keys the site has always used. Each account gets its
  // own keys, so two students sharing a computer never mix up their work.
  const USER_KEY = "c2c-user";
  const Store = (function () {
    let uid = (storage.json(USER_KEY) || {}).uid || null;

    const prefix = (who) => (who ? "c2c-u-" + who + "-" : "c2c-");
    const key = (name, who) => prefix(who === undefined ? uid : who) + name;
    const read = (name, who) => storage.json(key(name, who)) || {};
    const write = (name, value, who) => storage.set(key(name, who), JSON.stringify(value));

    // What still has to be copied to the account.
    function markDirty(kind, id) {
      const d = read("dirty");
      if (kind === "stats") d.stats = true;
      else (d[kind] = d[kind] || {})[id] = true;
      write("dirty", d);
    }

    function codeIds(who) {
      const start = key("code-", who);
      return storage.keys().filter((k) => k.startsWith(start)).map((k) => k.slice(start.length));
    }

    return {
      get uid() { return uid; },
      use(next) { uid = next || null; C2C.emit("store", { switched: true }); },

      getCode: (id) => storage.get(key("code-" + id)),
      setCode(id, code) {
        storage.set(key("code-" + id), code);
        markDirty("code", id);
      },

      progress: () => read("progress"),
      recordRun(id, done) {
        const all = read("progress");
        const e = all[id] || { done: false, attempts: 0 };
        all[id] = { done: e.done || !!done, attempts: Math.min(e.attempts + 1, 9999) };
        write("progress", all);
        markDirty("ex", id);
        C2C.emit("store", { run: id });
      },

      // Guided projects: { code, hints, steps, complete } for each one. "steps" is
      // only kept in this browser, because Check can always work it out again.
      projects: () => read("projects"),
      saveProject(id, changes) {
        const all = read("projects");
        all[id] = Object.assign({ hints: [], steps: {}, complete: false }, all[id], changes);
        write("projects", all);
        markDirty("projects", id);
        C2C.emit("store", { project: id, typing: Object.keys(changes).join() === "code" });
      },
      projectSaved(id) { // the finish date is on the account now, so don't send it again
        const all = read("projects");
        if (!all[id] || !all[id].complete) return;
        all[id].completeSaved = true;
        write("projects", all);
      },

      stats: () => Object.assign({ gauntlet: {}, daily: {}, golf: {} }, read("games")),
      saveStats(stats) {
        write("games", stats);
        markDirty("stats");
        C2C.emit("store", { stats: true });
      },

      // --- used by cloud.js ---
      dirty: () => Object.assign({ code: {}, ex: {}, projects: {}, stats: false }, read("dirty")),
      setDirty: (d) => write("dirty", d),
      hasUnsaved(who) {
        const d = read("dirty", who);
        return !!d.stats || ["code", "ex", "projects"].some((kind) => Object.keys(d[kind] || {}).length > 0);
      },
      meta: () => read("sync"),
      setMeta: (m) => write("sync", m),
      putRemote({ progress, code, projects, stats }) {
        const dirty = this.dirty();
        const mine = read("progress");
        Object.keys(progress || {}).forEach((id) => {
          const a = mine[id];
          const b = progress[id];
          mine[id] = a && dirty.ex[id]
            ? { done: a.done || b.done, attempts: Math.max(a.attempts, b.attempts) }
            : { done: !!b.done, attempts: b.attempts || 0 };
        });
        write("progress", mine);
        Object.keys(code || {}).forEach((id) => {
          if (!dirty.code[id]) storage.set(key("code-" + id), code[id]);
        });
        const built = read("projects");
        Object.keys(projects || {}).forEach((id) => {
          const a = built[id];
          const b = projects[id];
          const keep = a && dirty.projects[id];
          built[id] = {
            code: keep ? a.code : b.code,
            hints: keep ? Array.from(new Set(a.hints.concat(b.hints))) : b.hints,
            steps: (a && a.steps) || {},
            complete: b.complete || !!(a && a.complete),
            completeSaved: b.complete,
          };
        });
        write("projects", built);
        if (stats) write("games", dirty.stats ? mergeStats(this.stats(), stats) : stats);
        C2C.emit("store", { remote: true });
      },

      // Moves the work a guest did in this browser into a new account.
      adoptGuestWork(newUid) {
        const ids = codeIds(null);
        const progress = read("progress", null);
        const games = storage.json(key("games", null));
        const projects = read("projects", null);
        const dirty = { code: {}, ex: {}, projects: {}, stats: !!games };
        ids.forEach((id) => {
          storage.set(key("code-" + id, newUid), storage.get(key("code-" + id, null)));
          dirty.code[id] = true;
        });
        Object.keys(progress).forEach((id) => { dirty.ex[id] = true; });
        Object.keys(projects).forEach((id) => { dirty.projects[id] = true; });
        write("progress", progress, newUid);
        write("projects", projects, newUid);
        if (games) write("games", games, newUid);
        write("dirty", dirty, newUid);
        ids.forEach((id) => storage.remove(key("code-" + id, null)));
        ["progress", "projects", "games", "dirty"].forEach((n) => storage.remove(key(n, null)));
      },
      // After logging out, nothing of the account stays on a shared computer.
      clearAccount(who) {
        const start = prefix(who);
        storage.keys().filter((k) => k.startsWith(start)).forEach((k) => storage.remove(k));
      },

      // Short version teachers see: which exercises are done, how many tries, current topic.
      summary() {
        const all = read("progress");
        const exercises = {};
        let done = 0;
        let topic = "";
        C2C.LESSONS.forEach((l) => l.exercises.forEach((e) => {
          const p = all[e.id];
          if (!p) return;
          exercises[e.id] = { done: p.done, attempts: p.attempts };
          if (p.done) done++;
          topic = l.name;
        }));
        return { done: done, topic: topic, exercises: exercises };
      },
    };
  })();
  C2C.Store = Store;
  C2C.USER_KEY = USER_KEY;

  // Keeps the best of both when a student played on two computers.
  function mergeStats(a, b) {
    const out = { gauntlet: Object.assign({}, b.gauntlet), daily: {}, golf: Object.assign({}, b.golf) };
    Object.keys(a.gauntlet || {}).forEach((k) => { out.gauntlet[k] = Math.max(out.gauntlet[k] || 0, a.gauntlet[k]); });
    Object.keys(a.golf || {}).forEach((k) => { out.golf[k] = Math.min(out.golf[k] || Infinity, a.golf[k]); });
    const da = a.daily || {};
    const db = b.daily || {};
    out.daily = Object.assign({}, (da.lastSolved || "") >= (db.lastSolved || "") ? da : db);
    if (da.best || db.best) out.daily.best = Math.max(da.best || 0, db.best || 0);
    return out;
  }
})();
