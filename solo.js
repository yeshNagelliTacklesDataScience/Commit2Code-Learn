// Commit2Code solo games: Gauntlet, Daily Challenge and Code Golf, plus the
// page where a student picks a game and topics. Puzzles are in game-data.js.
(function () {
  "use strict";

  const C2C = window.C2C;
  const DATA = window.C2C_GAMES;
  const h = C2C.h;
  const Python = C2C.Python;
  const Store = C2C.Store;
  const Cloud = C2C.Cloud;
  const { checkIcon } = C2C.ui;
  const root = document.getElementById("solo-app");

  const PICKS_KEY = "c2c-solo";
  const RUN_TIMEOUT_MS = 5000;
  const MAX_OUTPUT = 20000;
  const GAMES = [
    { id: "gauntlet", name: "Gauntlet", what: "Questions get harder each level. You have 3 lives. How far can you climb?" },
    { id: "daily", name: "Daily Challenge", what: "One new puzzle every day. Solve it to keep your streak going." },
    { id: "golf", name: "Code Golf", what: "Solve the puzzle in as few characters as you can, then see how you rank." },
  ];

  // ------------------------------------------------------------------ picks
  const allTopics = DATA.TOPICS.map((t) => t.id);
  const topicName = (id) => DATA.TOPICS.find((t) => t.id === id).label;
  function picks() {
    const saved = C2C.storage.json(PICKS_KEY) || {};
    const topics = Array.isArray(saved.topics) ? allTopics.filter((t) => saved.topics.includes(t)) : allTopics.slice(0, 5);
    return { game: GAMES.some((g) => g.id === saved.game) ? saved.game : "gauntlet", topics: topics };
  }
  const savePicks = (p) => C2C.storage.set(PICKS_KEY, JSON.stringify(p));
  // The last screen of a lesson opens a game with only that lesson's topic.
  C2C.pickSoloGame = (game, topic) => savePicks({ game: game, topics: [topic] });
  const topicsKey = (topics) => topics.join("+");

  // ---------------------------------------------------------- daily streaks
  const dateKey = (d) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  const daysAgo = (n) => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate() - n); };
  // Whole days since a fixed date, the same number for everyone on the same day.
  const dayNumber = () => { const d = new Date(); return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000); };
  function currentStreak(daily) {
    // A streak still counts today if yesterday was solved.
    return [dateKey(daysAgo(0)), dateKey(daysAgo(1))].includes(daily.lastSolved) ? daily.streak || 0 : 0;
  }
  const plural = (n, word) => n + " " + word + (n === 1 ? "" : "s");

  // --------------------------------------------------------- running Python
  function normalize(s) {
    return String(s).replace(/\r/g, "").split("\n").map((l) => l.trimEnd()).join("\n").replace(/\n+$/, "");
  }
  let running = false;
  function run(code) {
    return new Promise((resolve) => {
      let out = "";
      running = true;
      const finish = (r) => { running = false; resolve(Object.assign({ out: out }, r)); };
      const ok = Python.run({
        code: code,
        timeoutMs: Python.isReady() ? RUN_TIMEOUT_MS : 60000, // the first run also loads Python
        onText(text) { out += text; if (out.length > MAX_OUTPUT) Python.stop("too-much"); },
        onInput(prompt, reply) { reply(""); },
        onDone(error) { finish({ problem: error ? (error.line ? "Line " + error.line + ": " : "") + error.name + ": " + error.message : "" }); },
        onStopped(reason) { finish({ problem: reason === "left" ? "" : "The program never finished. Is there a loop that doesn't end?", left: reason === "left" }); },
      });
      if (!ok) finish({ problem: "Another program is still running. Wait a moment and try again." });
    });
  }

  // ----------------------------------------------------------- shared parts
  function shuffled(list) {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function gameFrame(title, topics, middle, right, ...content) {
    root.replaceChildren(
      h("header", { class: "solo-bar" }, h("div", { class: "solo-bar-in" },
        h("div", { class: "solo-bar-left" }, C2C.ui.homeLink(), h("p", { class: "solo-title", text: title }), middle,
          h("p", {}, "Topics: " + topics.map(topicName).join(", ") + " ", h("a", { href: "#solo", text: "Change" }))),
        right)),
      ...content.flat());
  }

  function verdict(good, head, body) {
    return h("div", { class: "verdict" + (good ? "" : " verdict-bad") }, h("strong", { text: head + " " }), body);
  }

  function statPair(items) {
    return h("div", { class: "stat-pair" }, items.map(([label, value]) => h("div", {}, h("p", { class: "small", text: label }), h("p", { class: "stat-big", text: value }))));
  }

  // ------------------------------------------------------------ picker page
  function drawPicker() {
    const p = picks();
    const stats = Store.stats();
    const progress = Store.progress();
    const best = Math.max(0, ...Object.values(stats.gauntlet));
    const solved = Object.keys(stats.golf).length;
    const statFor = {
      gauntlet: best ? "Your best: level " + best : "Not played yet",
      daily: "Streak: " + plural(currentStreak(stats.daily), "day"),
      golf: solved ? plural(solved, "puzzle") + " solved" : "Not played yet",
    };
    const change = (next, focusId) => { savePicks(Object.assign(p, next)); drawPicker(); const el = document.getElementById(focusId); if (el) el.focus(); };
    const lessonNote = (id) => {
      const l = C2C.LESSONS.find((x) => x.id === id);
      if (l.soon) return "Lesson coming soon";
      const done = l.exercises.filter((e) => (progress[e.id] || {}).done).length;
      return done === l.exercises.length ? "Lesson done" : l.exercises.some((e) => progress[e.id]) ? "Lesson in progress" : "Lesson not started";
    };
    const all = p.topics.length === allTopics.length;
    const game = GAMES.find((g) => g.id === p.game);
    root.replaceChildren(h("div", { class: "page" }, C2C.ui.homeLink(),
      h("h1", { text: "Play on your own" }),
      h("p", { class: "lede", text: "No room code needed. Pick a game, choose the topics you want to practice, and start." }),
      h("h2", { class: "step", text: "1. Pick a game" }),
      h("div", { class: "pick-games", attrs: { role: "radiogroup", "aria-label": "Game" } }, GAMES.map((g) =>
        h("button", { type: "button", id: "pick-" + g.id, attrs: { role: "radio", "aria-checked": String(g.id === p.game) }, onclick: () => change({ game: g.id }, "pick-" + g.id) },
          h("span", { class: "pick-name", text: g.name }), h("span", { text: g.what }), h("span", { class: "pick-stat", text: statFor[g.id] })))),
      h("div", { class: "head-row step" }, h("h2", { text: "2. Choose topics" }),
        h("button", { type: "button", class: "link", id: "pick-all", text: all ? "Clear all" : "Pick all", onclick: () => change({ topics: all ? [] : allTopics.slice() }, "pick-all") })),
      h("p", { class: "small", text: "Pick at least one. Questions only come from the topics you choose." }),
      h("div", { class: "pick-topics", attrs: { role: "group", "aria-label": "Topics" } }, DATA.TOPICS.map((t) => {
        const on = p.topics.includes(t.id);
        return h("button", { type: "button", id: "topic-pick-" + t.id, attrs: { "aria-pressed": String(on) }, onclick: () => change({ topics: allTopics.filter((x) => (x === t.id ? !on : p.topics.includes(x))) }, "topic-pick-" + t.id) },
          h("span", { class: "tick" + (on ? " on" : "") }, on ? checkIcon() : null),
          h("span", {}, h("span", { class: "topic-name", text: t.label }), h("span", { class: "small", text: lessonNote(t.id) })));
      })),
      h("div", { class: "pick-start" },
        p.topics.length ? h("a", { class: "btn-amber btn-lg", href: "#solo/" + p.game, text: "Start " + game.name }) : h("span", { class: "btn-off btn-lg", attrs: { "aria-disabled": "true" }, text: "Start " + game.name }),
        h("p", { text: p.topics.length ? plural(p.topics.length, "topic") + " picked. You can change them any time from this page." : "Pick at least one topic to start." })),
      h("p", { class: "pick-more" }, "Playing with other people? ", h("a", { href: "#join", text: "Join a live game" }), ", ", h("a", { href: "#games", text: "play a team game" }), ", or ", h("a", { href: "#games/host", text: "host one" }), ".")));
  }

  // --------------------------------------------------------------- Gauntlet
  const tierOf = (level) => (level <= 3 ? 1 : level <= 6 ? 2 : level <= 9 ? 3 : 4);
  const TIER_NAMES = ["", "Warm-up", "Getting harder", "Tough", "Boss level"];
  let G = null; // the run being played

  function newGauntlet(topics) {
    G = { topics: topics, key: topicsKey(topics), level: 1, lives: 3, used: new Set(), missed: {}, lastMissed: {}, best: Store.stats().gauntlet[topicsKey(topics)] || 0, over: false };
    G.startBest = G.best;
    nextQuestion();
  }

  // Finds a question at the right difficulty that hasn't come up this run.
  function nextQuestion() {
    const pool = DATA.GAUNTLET.filter((q) => G.topics.includes(q.topic));
    const want = tierOf(G.level);
    let options = [];
    for (let away = 0; away < 4 && !options.length; away++) options = pool.filter((q) => Math.abs(q.tier - want) === away && !G.used.has(q));
    if (!options.length) { G.used.clear(); options = pool.filter((q) => q.tier === want); }
    G.q = options[Math.floor(Math.random() * options.length)];
    G.used.add(G.q);
    G.choices = shuffled([G.q.answer].concat(G.q.wrong));
    G.pick = null;
    G.result = null;
  }

  function answerGauntlet() {
    const right = G.choices[G.pick] === G.q.answer;
    G.result = right ? "right" : "wrong";
    if (right) return;
    G.lives--;
    G.missed[G.q.topic] = (G.missed[G.q.topic] || 0) + 1;
    G.lastMissed[G.q.topic] = G.q;
    if (!G.lives) saveGauntlet();
  }
  function saveGauntlet() {
    if (G.level <= G.best) return;
    G.best = G.level;
    const stats = Store.stats();
    stats.gauntlet[G.key] = Math.max(stats.gauntlet[G.key] || 0, G.level);
    Store.saveStats(stats);
  }

  function drawGauntlet() {
    const lives = h("div", { class: "solo-lives" }, h("span", { text: "Lives" }),
      h("span", { class: "life-boxes", attrs: { role: "img", "aria-label": G.lives + " of 3 lives left" } }, [0, 1, 2].map((i) => h("span", { class: i < G.lives ? "on" : "" }))));
    const start = Math.max(1, G.level - 4);
    const ladder = [];
    for (let n = start + 9; n >= start; n--) {
      const here = n === G.level;
      ladder.push(h("li", { class: here ? "here" : n < G.level ? "cleared" : "", attrs: { "aria-current": here ? "step" : null } },
        h("span", { class: "mono", text: String(n) }), h("span", { class: "rung", text: TIER_NAMES[tierOf(n)] }), h("span", { class: "small", text: here ? "You are here" : n < G.level ? "Cleared" : "" })));
    }

    let main;
    let focus = null;
    if (G.over) {
      const again = h("button", { type: "button", class: "btn-amber btn-lg", text: "Play again", onclick: () => { newGauntlet(G.topics); drawGauntlet(); } });
      focus = again;
      const missed = Object.keys(G.missed).sort((a, b) => G.missed[b] - G.missed[a]);
      main = [
        h("p", { class: "solo-kicker", text: "Out of lives" }),
        h("h1", { class: "solo-huge", text: "You reached level " + G.level }),
        h("p", { class: "lede", text: G.level > G.startBest ? (G.startBest ? "That beats your old best of level " + G.startBest + ". Nice run." : "That's your first score with these topics. Now beat it.") : G.level === G.startBest ? "That ties your best. Nice run." : "Your best with these topics is level " + G.startBest + ". " + topicName(missed[0]) + " tripped you up the most this run." }),
        h("div", { class: "solo-actions" }, again, h("a", { class: "link", href: "#solo", text: "Change topics" }), C2C.ui.homeLink("link")),
        h("p", { class: "solo-sub", text: "Practice the ones that got you" }),
        h("ul", { class: "missed" }, missed.map((id) => h("li", {}, h("span", { text: topicName(id) + ": " + G.missed[id] + (G.missed[id] === 1 ? " miss" : " misses") }),
          C2C.LESSONS.find((l) => l.id === id).soon ? h("span", { class: "small", text: "Lesson coming soon" }) : h("a", { href: "#" + id + "/" + G.lastMissed[id].ex, text: "Practice this", attrs: { "aria-label": "Practice " + topicName(id) }, onclick: () => C2C.openFromGauntlet(G.lastMissed[id]) })))),
      ];
    } else {
      const lock = h("button", { type: "button", class: "btn-amber btn-lg", text: "Lock in answer", disabled: G.pick === null, onclick: () => { answerGauntlet(); drawGauntlet(); } });
      const next = h("button", { type: "button", class: "btn-ink btn-lg", text: G.result === "right" ? "Next level" : G.lives ? "Try the next one" : "See how you did", onclick: () => {
        if (!G.lives) { G.over = true; drawGauntlet(); return; }
        if (G.result === "right") { G.level++; saveGauntlet(); }
        nextQuestion();
        drawGauntlet();
      } });
      if (G.result) focus = next;
      main = [
        h("p", { class: "solo-kicker", text: topicName(G.q.topic) + ". " + TIER_NAMES[tierOf(G.level)] + "." }),
        h("h1", { text: "What does this print?" }),
        h("pre", { class: "solo-code", text: G.q.code }),
        h("div", { class: "answers", attrs: { role: "radiogroup", "aria-label": "Answers" } }, G.choices.map((text, i) => {
          const cls = G.result && text === G.q.answer ? "right" : G.result && i === G.pick ? "wrong" : i === G.pick ? "on" : "";
          return h("button", { type: "button", id: "answer-" + i, class: cls, disabled: !!G.result, text: text, attrs: { role: "radio", "aria-checked": String(i === G.pick) }, onclick: () => { G.pick = i; drawGauntlet(); document.getElementById("answer-" + i).focus(); } });
        })),
        h("div", { class: "solo-actions" }, G.result ? next : lock),
        h("div", { class: "solo-status", attrs: { role: "status" } }, G.result ? verdict(G.result === "right", G.result === "right" ? "Right." : G.lives ? "Not quite. You lost a life." : "Not quite. That was your last life.", G.q.why) : null),
      ];
    }
    const top = Math.max(0, ...Object.values(Store.stats().gauntlet));
    gameFrame("Gauntlet", G.topics, null, h("div", { class: "solo-bar-right" }, lives, h("p", { class: "solo-score", text: "Level " + G.level })),
      h("div", { class: "solo-cols" }, h("section", { class: "solo-main" }, main),
        h("aside", { class: "solo-side" }, h("h2", { text: "The ladder" }),
          h("p", { text: "Every level is a bit harder. A wrong answer costs a life. Lose all 3 and the run ends." }),
          h("ol", { class: "ladder" }, ladder),
          statPair([["Best, these topics", G.best ? "Level " + G.best : "None yet"], ["Best, any topics", top ? "Level " + top : "None yet"]]))));
    if (focus) focus.focus();
  }

  // -------------------------------------------------------- Daily Challenge
  let D = null; // { day, topic, puzzle, code, tries, result, busy }
  let dailyClock = null;

  // The date picks the topic from the chosen ones, then the puzzle for that topic.
  function todaysPuzzle(topics) {
    const n = dayNumber();
    const topic = topics[n % topics.length];
    const list = DATA.DAILY.filter((p) => p.topic === topic);
    // Depends only on the date, so everyone on this topic gets the same puzzle. The
    // extra step each time through the list keeps it from lining up with the topics.
    return list[(n + Math.floor(n / list.length)) % list.length];
  }

  function solveDaily() {
    const today = dateKey(daysAgo(0));
    const stats = Store.stats();
    const daily = stats.daily;
    if (daily.lastSolved === today) return;
    daily.streak = currentStreak(daily) + 1;
    daily.best = Math.max(daily.best || 0, daily.streak);
    daily.lastSolved = today;
    const cutoff = dateKey(daysAgo(34)); // the calendar shows 4 weeks
    daily.days = (daily.days || []).filter((d) => d >= cutoff).concat(today);
    stats.daily = daily;
    Store.saveStats(stats);
  }

  function calendar(daily) {
    const now = daysAgo(0);
    const today = dateKey(now);
    const monday = daysAgo((now.getDay() + 6) % 7 + 21);
    const solved = new Set(daily.days || []);
    const first = (daily.days || [])[0] || today; // days before someone started aren't "missed"
    const rows = [0, 1, 2, 3].map((w) => h("tr", {}, [0, 1, 2, 3, 4, 5, 6].map((i) => {
      const d = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + w * 7 + i);
      const key = dateKey(d);
      const kind = key === today ? (solved.has(key) ? "today done" : "today") : solved.has(key) ? "solved" : key > today || key < first ? "blank" : "missed";
      const words = { today: "today, not solved yet", "today done": "today, solved", solved: "solved", missed: "missed", blank: "" }[kind];
      const label = d.toLocaleDateString("en-US", { month: "short", day: "numeric" }) + (words ? ", " + words : "");
      return h("td", {}, h("span", { class: kind, title: label, text: String(d.getDate()), attrs: { role: "img", "aria-label": label } }));
    })));
    return [
      h("table", { class: "cal" }, h("caption", { text: "Last 4 weeks" }), h("thead", {}, h("tr", {}, ["M", "T", "W", "T", "F", "S", "S"].map((t) => h("th", { text: t, attrs: { scope: "col" } })))), h("tbody", {}, rows)),
      h("p", { class: "cal-key" }, h("span", { class: "k-solved", text: "Solved" }), h("span", { class: "k-missed", text: "Missed" }), h("span", { class: "k-today", text: "Today" })),
    ];
  }

  function untilMidnight() {
    const mins = Math.max(0, Math.ceil((daysAgo(-1) - Date.now()) / 60000));
    return Math.floor(mins / 60) + "h " + (mins % 60) + "m";
  }

  function drawDaily(topics) {
    const today = dateKey(daysAgo(0));
    const key = today + "/" + topicsKey(topics);
    if (!D || D.key !== key) {
      const p = todaysPuzzle(topics);
      D = { key: key, p: p, code: p.code, tries: 0, result: null };
    }
    const daily = Store.stats().daily;
    const done = daily.lastSolved === today;
    const editor = h("textarea", { id: "daily-code", class: "solo-editor", spellcheck: false, autocapitalize: "off", rows: Math.max(4, D.code.split("\n").length + 1), value: D.code });
    editor.addEventListener("input", () => { D.code = editor.value; });
    const go = async () => {
      if (running) return;
      btn.disabled = true;
      btn.textContent = Python.isReady() ? "Running…" : "Starting Python…";
      const mine = D;
      const r = await run(editor.value);
      if (r.left || mine !== D) return;
      D.tries++;
      const ok = !r.problem && normalize(r.out) === normalize(D.p.expected);
      D.result = { out: r.out, problem: r.problem, ok: ok };
      const already = Store.stats().daily.lastSolved === today;
      if (ok) solveDaily();
      D.result.counted = ok && !already;
      if (location.hash.startsWith("#solo/daily")) drawDaily(topics);
    };
    const btn = h("button", { type: "button", class: "btn-amber btn-lg", text: "Run and check", onclick: go });
    C2C.enhanceEditor(editor, go);
    const R = D.result;
    const streak = currentStreak(daily);
    let status = null;
    if (R) {
      status = [
        h("div", { class: "compare" },
          h("div", {}, h("p", { class: "small", text: "Your code printed" }), h("pre", { text: normalize(R.out) || (R.problem ? "" : "(nothing)") }), R.problem ? h("p", { class: "form-error", text: R.problem }) : null),
          h("div", { class: "want" }, h("p", { class: "small", text: "It should print" }), h("pre", { text: D.p.expected }))),
        R.ok ? verdict(true, R.counted ? "Solved. Your streak is now " + plural(streak, "day") + "." : "Solved.", "Come back tomorrow for a new puzzle.") : verdict(false, "Not yet.", D.p.hint),
      ];
    } else {
      status = [h("div", { class: "compare" }, h("div", { class: "want" }, h("p", { class: "small", text: "It should print" }), h("pre", { text: D.p.expected }))),
        done ? verdict(true, "You've already solved today's puzzle.", "Your streak is safe. This one is just for practice.") : null];
    }
    const left = h("p", { class: "stat-big", text: untilMidnight() });
    gameFrame("Daily Challenge", topics, h("p", { text: new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" }) }), h("p", { class: "solo-score", text: streak + " day streak" }),
      h("div", { class: "solo-cols" },
        h("section", { class: "solo-main" },
          h("p", { class: "solo-kicker", text: "Today's topic: " + topicName(D.p.topic) }),
          h("h1", { text: D.p.title }),
          h("p", { class: "solo-ask", text: D.p.ask + " Change the code to fix it." }),
          h("label", { class: "solo-label", attrs: { for: "daily-code" }, text: "Your code" }), editor,
          h("div", { class: "solo-actions" }, btn,
            h("button", { type: "button", class: "link", text: "Start over", onclick: () => { D.code = D.p.code; D.result = null; drawDaily(topics); } }),
            h("span", { class: "small", text: "Tries: " + D.tries })),
          h("div", { class: "solo-status", attrs: { role: "status" } }, status)),
        h("aside", { class: "solo-side" }, h("h2", { text: "Your streak" }),
          h("p", { text: "Solve the puzzle any time today to keep it going. Miss a day and it starts over at 0." }),
          calendar(daily),
          h("div", { class: "stat-pair" }, h("div", {}, h("p", { class: "small", text: "Longest streak" }), h("p", { class: "stat-big", text: plural(daily.best || 0, "day") })), h("div", {}, h("p", { class: "small", text: "Next puzzle in" }), left)))));
    clearInterval(dailyClock);
    dailyClock = setInterval(() => {
      if (!left.isConnected) { clearInterval(dailyClock); return; }
      left.textContent = untilMidnight();
    }, 20000);
  }

  // -------------------------------------------------------------- Code Golf
  let F = null; // { p, code, msg }
  const golfCode = {}; // what was typed for each puzzle this visit
  let boardTab = "all"; // "all", or the id of a class
  const countChars = (code) => code.replace(/\r/g, "").trimEnd().length;

  function drawGolf(topics, wantedId) {
    const list = DATA.GOLF.filter((p) => topics.includes(p.topic));
    const bests = Store.stats().golf;
    const p = list.find((x) => x.id === wantedId) || list.find((x) => !bests[x.id]) || list[0];
    if (!F || F.p !== p) F = { p: p, msg: null };
    const number = list.indexOf(p) + 1;
    const code = golfCode[p.id] === undefined ? p.code : golfCode[p.id];
    const scale = Math.max(countChars(p.code), p.par * 2, 20) * 1.1;

    const editor = h("textarea", { id: "golf-code", class: "solo-editor", spellcheck: false, autocapitalize: "off", rows: Math.max(4, p.code.split("\n").length + 1), value: code });
    const count = h("p", { class: "golf-count", attrs: { "aria-live": "polite" } });
    const meter = h("span", { class: "golf-fill" });
    const measure = () => {
      const n = countChars(editor.value);
      const lines = n ? editor.value.trimEnd().split("\n").length : 0;
      const diff = n - p.par;
      count.replaceChildren(h("strong", { text: String(n) }), " characters, " + plural(lines, "line") + " ", h("b", { class: diff > 0 ? "over" : "under", text: diff > 0 ? diff + " over par" : diff === 0 ? "On par" : -diff + " under par" }));
      meter.style.width = Math.min(100, n / scale * 100) + "%";
      meter.classList.toggle("under", diff <= 0);
    };
    const status = h("div", { class: "solo-status", attrs: { role: "status" } }, F.msg);
    editor.addEventListener("input", () => { golfCode[p.id] = editor.value; F.msg = null; status.replaceChildren(); measure(); });

    const submit = async () => {
      if (running) return;
      btn.disabled = true;
      btn.textContent = Python.isReady() ? "Running…" : "Starting Python…";
      const mine = F;
      const text = editor.value;
      const chars = countChars(text);
      const r = await run(text);
      if (r.left || mine !== F) return;
      const ok = !r.problem && chars > 0 && normalize(r.out) === normalize(p.expected);
      let posted = false;
      if (!ok) F.msg = verdict(false, r.problem ? "That didn't run." : "That prints something different.", r.problem || "It has to print exactly what the puzzle shows, nothing else.");
      else {
        const stats = Store.stats();
        const old = stats.golf[p.id];
        if (!old || chars < old) {
          stats.golf[p.id] = chars;
          Store.saveStats(stats);
          posted = true;
        }
        const diff = chars - p.par;
        F.msg = verdict(true, "It works. " + chars + " characters.", (diff > 0 ? "You're " + diff + " over par. Hint: " + p.hint : diff === 0 ? "You made par. Can you go lower?" : "That's under par!") + (old && chars >= old ? " Your best is still " + old + "." : ""));
      }
      if (posted) await Cloud.postGolf(p.id, chars).catch(() => false);
      if (mine === F && location.hash.startsWith("#solo/golf")) drawGolf(topics, p.id);
    };
    const btn = h("button", { type: "button", class: "btn-amber btn-lg", text: "Run and submit", onclick: submit });
    C2C.enhanceEditor(editor, submit);

    const goal = p.expected.includes("\n") || p.expected.length > 30
      ? h("pre", { class: "golf-goal", text: p.expected })
      : h("p", { class: "solo-ask" }, "It should print ", h("code", { text: p.expected }), ".");
    const boardBox = h("div", {});
    gameFrame("Code Golf", topics, null, h("p", { class: "solo-score", text: "Par " + p.par }),
      h("nav", { class: "holes", attrs: { "aria-label": "Puzzles" } }, h("ol", {}, list.map((x, i) => h("li", {}, h("a", { href: "#solo/golf/" + x.id, attrs: { "aria-current": x === p ? "page" : null } },
        h("b", { text: "Puzzle " + (i + 1) }), h("span", { text: topicName(x.topic) + ". " + (bests[x.id] ? "Best " + bests[x.id] + ", par " + x.par : "Not solved yet") })))))),
      h("div", { class: "solo-cols" },
        h("section", { class: "solo-main" },
          h("p", { class: "solo-kicker", text: "Puzzle " + number + ": " + topicName(p.topic) }),
          h("h1", { text: p.title }),
          h("p", { class: "solo-ask", text: p.ask + " The code below works. Now make it shorter." }), goal,
          h("div", { class: "golf-head" }, h("label", { class: "solo-label", attrs: { for: "golf-code" }, text: "Your code" }), count),
          editor,
          h("div", { class: "golf-meter", attrs: { "aria-hidden": "true" } }, meter, h("span", { class: "golf-par", attrs: { style: "left:" + p.par / scale * 100 + "%" } })),
          h("p", { class: "small", text: "Spaces and line breaks count. The black mark is par, a good score to aim for." }),
          h("div", { class: "solo-actions" }, btn, h("button", { type: "button", class: "link", text: "Start over", onclick: () => { delete golfCode[p.id]; F.msg = null; drawGolf(topics, p.id); } })),
          status),
        h("aside", { class: "solo-side" }, h("h2", { text: "Leaderboard, puzzle " + number }), boardBox)));
    measure();
    drawBoard(boardBox, p, bests[p.id]);
  }

  async function drawBoard(box, p, best) {
    const S = Cloud.state;
    if (boardTab !== "all" && !S.classes.some((c) => c.id === boardTab)) boardTab = "all";
    const tabs = [["all", "Everyone"]].concat(S.classes.map((c) => [c.id, S.classes.length > 1 ? c.name : "My class"]));
    const body = h("div", { attrs: { "aria-live": "polite" } }, h("p", { class: "small", text: "Loading scores…" }));
    const note = S.status !== "ready" ? h("p", { class: "small" }, "Scores need an account. ", h("a", { href: "#signup", text: "Make one" }), " to get on the board.")
      : !S.profile.username ? h("p", { class: "small" }, "Pick a username in ", h("a", { href: "#account", text: "your account" }), " to get on the board.") : null;
    box.replaceChildren(
      h("div", { class: "board-tabs", attrs: { role: "group", "aria-label": "Who to compare with" } }, tabs.map(([id, label]) =>
        h("button", { type: "button", text: label, attrs: { "aria-pressed": String(id === boardTab) }, onclick: () => { boardTab = id; drawBoard(box, p, best); } }))),
      body, note || "", h("p", { class: "small", text: "Ties go to whoever got there first. Only usernames are shown." }));
    let rows;
    try {
      rows = await Cloud.golfBoard(p.id, boardTab === "all" ? null : boardTab);
    } catch (e) {
      body.replaceChildren(h("p", { class: "small", text: "The leaderboard didn't load. Your best score is still saved." }));
      return;
    }
    const row = (rank, name, chars, me) => h("tr", { class: me ? "me" : "" }, h("td", { class: "mono", text: rank }), h("td", { text: name }), h("td", { class: "mono num", text: String(chars) }));
    const list = rows.map((r, i) => row(String(i + 1), r.me ? "You (" + r.username + ")" : r.username, r.chars, r.me));
    if (best && !rows.some((r) => r.me)) list.push(row("–", "You", best, true)); // not on the board, or below the top 20
    body.replaceChildren(list.length ? h("table", { class: "board" }, h("thead", {}, h("tr", {}, ["Rank", "Player", "Characters"].map((t, i) => h("th", { class: i === 2 ? "num" : "", text: t, attrs: { scope: "col" } })))), h("tbody", {}, list))
      : h("p", { text: "No scores yet. Be the first." }));
  }

  // --------------------------------------------------------------- routing
  function draw() {
    const [at, game, extra] = location.hash.slice(1).split("/");
    const playing = at === "solo" && GAMES.some((g) => g.id === game);
    document.body.classList.toggle("in-game", playing);
    if (at !== "solo") { if (running) Python.stop("left"); return; }
    const p = picks();
    if (!playing) { drawPicker(); return; }
    if (!p.topics.length) { location.replace("#solo"); return; }
    if (running) Python.stop("left");
    if (p.game !== game) savePicks(Object.assign(p, { game: game }));
    if (game === "gauntlet") {
      if (!G || G.over || G.key !== topicsKey(p.topics)) newGauntlet(p.topics);
      drawGauntlet();
    } else if (game === "daily") drawDaily(p.topics);
    else drawGolf(p.topics, extra);
  }
  window.addEventListener("hashchange", draw);
  C2C.on("store", (e) => {
    if (!location.hash.startsWith("#solo") || running) return;
    if (e.switched) { G = null; D = null; F = null; draw(); } // someone else logged in
    else if (e.remote && location.hash === "#solo") draw();
  });
  let lastStatus = Cloud.state.status + Cloud.state.classes.length;
  C2C.on("cloud", (s) => {
    const now = s.status + s.classes.length;
    if (now === lastStatus) return;
    lastStatus = now;
    if (location.hash.startsWith("#solo/golf") && !running) draw(); // boards depend on the account
  });
  draw();
})();
