// Commit2Code: guided projects. A student gets code that already runs, then adds
// one step at a time with a flowchart, sample runs and a reference beside it.
//   #projects                every project       #projects/tictactoe/3  one step
//   #projects/tictactoe      what you'll build
// The words, flowchart and checks for each project are in project-data.js.
(function () {
  "use strict";

  const C2C = window.C2C;
  const h = C2C.h;
  const Store = C2C.Store;
  const Python = C2C.Python;
  const root = document.getElementById("projects-app");

  const MAX_OUTPUT = 100000;
  const CHECK_TIMEOUT_MS = 6000;
  const RUN_ICON = '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M7 4l13 8-13 8z"></path></svg>';
  const STOP_ICON = '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><rect x="5" y="5" width="14" height="14"></rect></svg>';

  const saved = (p) => Object.assign({ hints: [], steps: {} }, Store.projects()[p.id]);
  const statusOf = C2C.projectStatus;
  const stepLink = (p, n) => "#projects/" + p.id + "/" + n;

  // ------------------------------------------------------------ small pieces
  // Shows `code` words as code.
  const rich = (text) => text.split("`").map((part, i) => (i % 2 ? h("code", { text: part }) : part));

  // A run of the program. What the player types is between « and ».
  const sampleRun = (text) => h("pre", { class: "pj-screen" }, text.split(/[«»]/).map((part, i) => (i % 2 ? h("b", { text: part }) : part)));

  function s(tag, attrs, ...children) {
    const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
    Object.keys(attrs).forEach((k) => { if (attrs[k] !== null) node.setAttribute(k, attrs[k]); });
    children.flat().forEach((c) => node.append(c));
    return node;
  }

  // ------------------------------------------------------------- flowchart
  // Every shape that belongs to a step links to it, so the chart is also a map
  // of how far the student is: black when done, amber for the step they're on.
  function flowchart(p, current) {
    const done = statusOf(p).done;
    const shape = (n) => {
      const l = n.x - n.w / 2;
      const r = n.x + n.w / 2;
      const t = n.y - n.h / 2;
      const b = n.y + n.h / 2;
      const points = n.kind === "ask" ? [[n.x, t], [r, n.y], [n.x, b], [l, n.y]]
        : n.kind === "io" ? [[l + 18, t], [r, t], [r - 18, b], [l, b]]
          : [[l, t], [r, t], [r, b], [l, b]];
      return s("polygon", { points: points.join(" ") });
    };
    const node = (n) => {
      const state = n.kind === "end" ? "is-end" : !n.step ? "is-given" : n.step === current ? "is-now" : done[n.step - 1] ? "is-done" : "is-todo";
      const top = n.y - (n.text.length - 1) * 11 + 6;
      const inside = [shape(n)].concat(n.text.map((line, i) => s("text", { x: n.x, y: top + i * 22, "text-anchor": "middle" }, line)));
      if (!n.step) return s("g", { class: "fc " + state }, inside);
      // The step number sits on the shape's top left corner.
      const [bx, by] = n.kind === "ask" ? [n.x - n.w / 4 - 22, n.y - n.h / 4 - 22] : [n.x - n.w / 2 - 8, n.y - n.h / 2 - 12];
      inside.push(s("rect", { class: "fc-num", x: bx, y: by, width: 26, height: 26 }), s("text", { class: "fc-num-text", x: bx + 13, y: by + 19, "text-anchor": "middle" }, String(n.step)));
      return s("a", { class: "fc " + state, href: stepLink(p, n.step), "aria-label": "Step " + n.step + ": " + n.text.join(" ") + (done[n.step - 1] ? " (done)" : "") }, inside);
    };
    const arrow = (a) => {
      const [ex, ey] = a.path[a.path.length - 1];
      const [px, py] = a.path[a.path.length - 2];
      const turn = Math.atan2(ey - py, ex - px) * 180 / Math.PI;
      return [s("polyline", { class: "fc-line", points: a.path.join(" ") }),
        s("polygon", { class: "fc-tip", points: "0,0 -11,-6 -11,6", transform: "translate(" + ex + " " + ey + ") rotate(" + turn + ")" }),
        a.label ? s("text", { class: "fc-label", x: a.at[0], y: a.at[1], "text-anchor": "middle" }, a.label) : []].flat();
    };
    const key = (kind, text) => h("li", {}, s("svg", { viewBox: "0 0 40 26", width: 40, height: 26, "aria-hidden": "true" },
      s("g", { class: "fc is-todo" }, shape({ kind: kind, x: 20, y: 13, w: 36, h: 22 }))), text);
    return h("figure", { class: "flow" },
      s("svg", { class: "flow-svg", viewBox: "0 0 580 " + p.flow.height, role: "group", "aria-label": "Flowchart of the finished program" },
        p.flow.arrows.map(arrow).flat(), p.flow.nodes.map(node)),
      h("figcaption", {}, h("ul", {}, key("io", "Shows or asks something"), key("ask", "A question: if or while"), key("do", "Changes something"))));
  }

  // ------------------------------------------------- pictures for the steps
  const grid = (cells) => h("span", { class: "mini-board" }, cells);
  const VISUALS = {
    // What the player sees, and the number the list uses.
    indexes: () => h("figure", { class: "pj-visual", attrs: { role: "img", "aria-label": "The board. Spots 1 to 9 are board[0] to board[8]." } },
      grid([1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => h("span", {}, h("b", { text: String(n) }), h("small", { text: "[" + (n - 1) + "]" })))),
      h("figcaption", {}, h("p", {}, h("b", { text: "4" }), " is what the player sees."), h("p", {}, h("code", { text: "board[3]" }), " is what your code uses."))),
    minus: () => h("figure", { class: "pj-visual pj-chain", attrs: { role: "img", "aria-label": "The player types 5. Take away 1 to get 4. board[4] becomes X." } },
      [["The player types", '"5"'], ["int( ) makes it a number", "5"], ["Take away 1", "4"], ["Change that spot", 'board[4] = "X"']].map(([what, value]) =>
        h("div", {}, h("span", { text: what }), h("code", { text: value })))),
    lines: () => h("figure", { class: "pj-visual pj-lines", attrs: { role: "img", "aria-label": "The 8 ways to win: " + C2C.WIN_LINES.map((l) => l.join(" ")).join(", ") } },
      C2C.WIN_LINES.map((line) => grid([1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => h("span", { class: line.includes(n) ? "on" : "", text: String(n) }))))),
  };

  // -------------------------------------------------------- the project list
  function drawList() {
    root.replaceChildren(
      h("h1", { class: "pj-title", text: "Projects" }),
      h("p", { class: "lede", text: "Build a whole program, one step at a time. You start with code that runs, and there's a flowchart, sample runs and a reference to help." }),
      h("ul", { class: "pj-list" }, C2C.PROJECTS.map((p) => {
        const st = statusOf(p);
        return h("li", { class: p.soon ? "is-soon" : "" },
          h("div", {}, h("h2", {}, p.name), h("p", { text: p.blurb })),
          p.soon ? h("span", { class: "soon-tag", text: "Coming soon" }) : h("div", { class: "pj-list-go" },
            h("span", { class: "boxes", attrs: { role: "img", "aria-label": st.count + " of " + p.steps.length + " steps done" } }, st.done.map((d) => h("span", { class: d ? "on" : "" }))),
            h("a", { class: "btn-amber", href: st.started ? st.href : "#projects/" + p.id, text: st.complete ? "Open" : st.started ? "Keep building" : "See the project", attrs: { "aria-label": (st.complete ? "Open " : st.started ? "Keep building " : "See the project ") + p.name } })));
      })));
  }

  // -------------------------------------------------------- what you'll build
  function drawIntro(p) {
    const st = statusOf(p);
    const start = (cls) => h("a", { class: cls + " btn-lg", href: st.href, text: st.complete ? "Open your code" : st.started ? "Continue with step " + st.next : "Start building" });
    root.replaceChildren(
      h("p", {}, h("a", { class: "back-link", href: "#projects", text: "All projects" })),
      h("div", { class: "pj-top" }, h("div", {}, h("h1", { class: "pj-title", text: p.name }), h("p", { class: "lede", text: p.intro })), start("btn-amber")),
      h("div", { class: "pj-intro" },
        h("section", {}, h("h2", { text: "How the program thinks" }),
          h("p", { text: "Follow the arrows from Start. The numbers are the steps you'll build. The gray shape is already done for you." }), flowchart(p, null)),
        h("div", {},
          h("section", {}, h("h2", { text: "How it plays" }), sampleRun(p.sample)),
          h("section", {}, h("h2", { text: "The steps" }),
            h("ol", { class: "pj-steps" }, p.steps.map((step, i) => h("li", {}, h("a", { href: stepLink(p, i + 1), text: step.name }), st.done[i] ? h("span", { class: "small", text: "Done" }) : null)))),
          h("section", {}, h("h2", { text: "What you'll use" }),
            h("ul", { class: "pj-uses" }, p.uses.map((u) => h("li", {}, u.href ? h("a", { href: u.href, text: u.name }) : h("b", { text: u.name }), " " + u.why + ".")))))));
  }

  // ---------------------------------------------------------- the workspace
  let W = null; // the open workspace: its project, its editor and what's running
  let tab = "step"; // what's beside the code: step, flow, sample or ref
  const TABS = [["step", "This step"], ["flow", "Flowchart"], ["sample", "Sample run"], ["ref", "Reference"]];

  function buildWorkspace(p) {
    const editor = h("textarea", { class: "editor", id: "project-code", rows: 24, spellcheck: false, autocomplete: "off", value: codeOf(p), attrs: { autocapitalize: "off" } });
    const w = { p, editor, step: 1, job: null, timer: null };
    const button = (cls, text, onclick, icon) => h("button", { type: "button", class: cls, onclick: onclick }, icon ? C2C.ui.svg(icon) : null, text);
    w.runBtn = button("btn-run", "Run", () => play(w), RUN_ICON);
    w.stopBtn = button("btn-stop", "Stop", () => Python.stop("stopped"), STOP_ICON);
    w.stopBtn.hidden = true;
    w.checkBtn = button("btn-run btn-check", "Check my code", () => check(w));
    w.verdict = h("div", { class: "pj-verdict", attrs: { role: "status" } });
    w.pre = h("pre", { class: "output-text", attrs: { "aria-live": "polite" } }, h("span", { class: "muted", text: "Press Run to play your game. Press Check my code to test this step." }));
    w.out = h("div", { class: "output" }, h("p", { class: "output-label", text: "Output" }), w.pre);
    w.nums = p.steps.map((step, i) => h("a", { class: "ex-num", href: stepLink(p, i + 1), text: String(i + 1) }));
    w.tabs = TABS.map(([id, name]) => h("button", { type: "button", text: name, attrs: { role: "tab", id: "pj-tab-" + id, "aria-controls": "pj-panel" }, onclick: () => { tab = id; drawPanel(w, true); } }));
    w.panel = h("div", { class: "pj-panel", id: "pj-panel", tabIndex: 0, attrs: { role: "tabpanel" } });
    const tablist = h("div", { class: "pj-tabs", attrs: { role: "tablist", "aria-label": "Help for this project" }, onkeydown: (e) => {
      const move = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (!move) return;
      const next = w.tabs[(TABS.findIndex(([id]) => id === tab) + move + TABS.length) % TABS.length];
      next.click();
      next.focus();
    } }, w.tabs);

    editor.addEventListener("input", () => {
      clearTimeout(w.timer);
      w.timer = setTimeout(() => keep(w), 300);
    });
    C2C.enhanceEditor(editor, () => play(w));

    w.root = h("div", { class: "pj-work" },
      h("header", { class: "lesson-bar" }, h("h1", { text: p.name }),
        h("nav", { class: "ex-nums", attrs: { "aria-label": "Steps" } }, w.nums),
        h("div", { class: "lesson-links" }, h("a", { href: "#projects/" + p.id, text: "About this project" }))),
      h("div", { class: "pj-cols" },
        h("section", { class: "pj-side", attrs: { "aria-label": "Help" } }, tablist, w.panel),
        h("section", { class: "pj-code", attrs: { "aria-label": "Your program" } },
          h("div", { class: "ex-box" },
            h("div", { class: "pj-file" }, h("label", { attrs: { for: "project-code" }, text: p.file }),
              h("div", {}, button("link", "Download", () => download(w)), button("link", "Start over", () => startOver(w)))),
            editor,
            h("div", { class: "actions" }, w.runBtn, w.stopBtn, w.checkBtn),
            w.verdict, w.out))));
    return w;
  }

  function codeOf(p) {
    const code = saved(p).code;
    return code === undefined ? p.starter : code;
  }
  // Saves what's in the editor, if it changed.
  function keep(w) {
    clearTimeout(w.timer);
    w.timer = null;
    if (w.editor.value !== codeOf(w.p)) Store.saveProject(w.p.id, { code: w.editor.value });
  }

  function startOver(w) {
    if (!window.confirm("Go back to the starter code? This erases the code you wrote for " + w.p.name + ".")) return;
    if (w.job) Python.stop("left");
    w.editor.value = w.p.starter;
    keep(w);
    w.verdict.replaceChildren();
    w.editor.focus();
  }
  function download(w) {
    const a = h("a", { href: URL.createObjectURL(new Blob([w.editor.value], { type: "text/x-python" })), download: w.p.file });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  // --------------------------------------------------- the help beside the code
  function drawPanel(w, moved) {
    const { p, step: n } = w;
    const step = p.steps[n - 1];
    const st = statusOf(p);
    w.nums.forEach((a, i) => {
      a.classList.toggle("is-done", st.done[i]);
      a.setAttribute("aria-label", "Step " + (i + 1) + ", " + p.steps[i].name + (st.done[i] ? ", done" : ""));
      if (i + 1 === n) a.setAttribute("aria-current", "step");
      else a.removeAttribute("aria-current");
    });
    w.tabs.forEach((b, i) => {
      const on = TABS[i][0] === tab;
      b.setAttribute("aria-selected", String(on));
      b.tabIndex = on ? 0 : -1;
      if (on) w.panel.setAttribute("aria-labelledby", b.id);
    });
    w.panel.replaceChildren(...{ step: stepPanel, flow: flowPanel, sample: samplePanel, ref: refPanel }[tab](w, step, n));
    if (!moved) return;
    w.panel.scrollTop = 0;
    if (tab !== "flow") return;
    // Brings the shapes for this step into view.
    const now = w.panel.querySelector(".fc.is-now");
    if (now && w.panel.scrollHeight > w.panel.clientHeight) w.panel.scrollTop = now.getBoundingClientRect().top - w.panel.getBoundingClientRect().top - 60;
  }

  function stepPanel(w, step, n) {
    return [
      h("h2", { class: "pj-step-name", text: n + ". " + step.name }),
      ...step.task.map((t) => h("p", {}, rich(t))),
      step.visual ? VISUALS[step.visual]() : null,
      h("h3", { text: "What you should see" }), sampleRun(step.sample),
      hints(w, step, n),
    ].filter(Boolean);
  }

  // Hints open one at a time. Which ones were opened is saved with the project,
  // as step * 10 + hint, so 21 is the first hint of step 2.
  function hints(w, step, n) {
    const opened = saved(w.p).hints;
    const shown = step.hints.filter((x, i) => opened.includes(n * 10 + i + 1)).length;
    const open = () => {
      Store.saveProject(w.p.id, { code: w.editor.value, hints: opened.concat(n * 10 + shown + 1) });
      drawPanel(w, false);
      const all = w.panel.querySelectorAll(".pj-hint");
      all[all.length - 1].focus();
    };
    return h("div", { class: "pj-hints" },
      step.hints.slice(0, shown).map((x, i) => h("div", { class: "pj-hint", tabIndex: -1 }, h("h3", { text: "Hint " + (i + 1) }), h("p", {}, rich(x.text)), x.code ? C2C.codeBlock(x.code) : null)),
      shown < step.hints.length ? h("button", { type: "button", class: "btn-ghost", text: shown ? "Another hint" : "I'm stuck, give me a hint", onclick: open }) : null);
  }

  function flowPanel(w, step, n) {
    return [h("p", {}, "The amber shapes are step " + n + ", ", h("b", { text: step.name }), ". Black ones are done. Click any shape to open its step."), flowchart(w.p, n)];
  }
  function samplePanel(w) {
    return [h("p", { text: "Part of a finished game. The bold numbers are what the players typed." }), sampleRun(w.p.sample),
      h("p", { text: "Yours doesn't have to match word for word. Draw the grid and write the messages your own way, but keep the numbers in the open spots." })];
  }
  function refPanel(w, step) {
    const card = (r) => h("article", { class: "pj-ref" }, h("h3", {}, r.name, r.isNew ? h("span", { class: "pj-new", text: "New" }) : null), h("p", { text: r.text }), C2C.codeBlock(r.code),
      r.href ? h("p", {}, h("a", { href: r.href, text: "Open the lesson notes" })) : null);
    const all = w.p.reference;
    return [h("h2", { text: "For this step" }), ...step.ref.map((id) => card(all.find((r) => r.id === id))),
      h("h2", { text: "Everything else" }), ...all.filter((r) => !step.ref.includes(r.id)).map(card)];
  }

  // ----------------------------------------------------------- running code
  function setBusy(w, job) {
    w.job = job;
    w.runBtn.hidden = !!job;
    w.stopBtn.hidden = !job;
    w.checkBtn.disabled = !!job;
  }
  const waitingText = () => (Python.isReady() ? "Running…" : "Starting Python… (the first time can take a few seconds)");
  const muted = (text) => h("span", { class: "muted", text: text });

  // Run: the student plays their own game.
  function play(w) {
    if (w.job || Python.isBusy()) return;
    keep(w);
    w.verdict.replaceChildren();
    w.out.querySelectorAll(".error-box").forEach((b) => b.remove());
    w.out.hidden = false;
    const waiting = muted(waitingText());
    w.pre.replaceChildren(waiting);
    let size = 0;
    const end = () => {
      waiting.remove();
      w.pre.querySelectorAll("input.stdin").forEach((b) => b.remove());
      setBusy(w, null);
    };
    const show = (node) => { waiting.remove(); w.pre.append(node); w.pre.scrollTop = w.pre.scrollHeight; };
    setBusy(w, "run");
    Python.run({
      code: w.editor.value,
      onText(text) {
        if (!text) return;
        size += text.length;
        show(document.createTextNode(text));
        if (size > MAX_OUTPUT) Python.stop("too-much");
      },
      onInput(prompt, reply) {
        waiting.remove();
        C2C.addInputBox(w.pre, prompt, reply);
        w.pre.scrollTop = w.pre.scrollHeight;
      },
      onDone(error) {
        end();
        if (error) C2C.renderError(w.out, error);
        else if (!size) show(muted("Your program ran, but it didn't print anything."));
      },
      onStopped(reason) {
        end();
        show(muted("\n" + (reason === "too-much" ? "Stopped: your program printed too much. Is there a loop that never ends?" : "Program stopped.")));
      },
    });
  }

  // Plays one game for a check, typing the answers in "inputs". Asking for more
  // answers than that ends the program.
  function autoPlay(code, inputs) {
    return new Promise((resolve) => {
      const left = inputs.map(String);
      const r = { out: "", end: "", asked: false, asking: false, error: null, stopped: null };
      const started = Python.run({
        code: code,
        timeoutMs: Python.isReady() ? CHECK_TIMEOUT_MS : 0, // don't count the time Python takes to load
        onText(text) {
          r.out += text;
          r.end += text;
          if (r.out.length > MAX_OUTPUT) Python.stop("too-much");
        },
        onInput(prompt, reply) {
          r.asked = true;
          r.out += prompt;
          if (!left.length) { r.asking = true; reply(null); return; }
          const value = left.shift();
          r.out += value + "\n";
          r.end = "";
          reply(value);
        },
        onDone(error) {
          if (error && !(r.asking && error.name === "EOFError")) r.error = error;
          resolve(r);
        },
        onStopped(reason) { r.stopped = reason; resolve(r); },
      });
      if (!started) { r.stopped = "busy"; resolve(r); }
    });
  }

  // Check: tests every step in order and stops at the first one that isn't right.
  async function check(w) {
    if (w.job || Python.isBusy()) return;
    keep(w);
    const { p } = w;
    const code = w.editor.value;
    const uid = Store.uid;
    const before = statusOf(p);
    setBusy(w, "check");
    w.out.hidden = true;
    w.verdict.replaceChildren(h("p", { class: "pj-checking", text: Python.isReady() ? "Checking your code…" : waitingText() }));

    // A program with no loops left to run, so that Python is loaded before the clock starts.
    if (!Python.isReady()) await autoPlay("", []);
    let passed = 0;
    let bad = null;
    for (const step of p.steps) {
      for (const run of step.runs) {
        const r = await autoPlay(code, run.inputs);
        const why = r.stopped ? (r.stopped === "timeout" || r.stopped === "too-much" ? "Your program never stopped. Is there a loop that never ends?" : "stopped")
          : r.error ? "error" : run.check(r);
        if (why) { bad = { why, r, inputs: run.inputs }; break; }
      }
      if (bad) break;
      passed++;
    }
    setBusy(w, null);
    if (W !== w || Store.uid !== uid) return;
    if (bad && bad.why === "stopped") {
      w.verdict.replaceChildren();
      w.out.hidden = false;
      w.pre.replaceChildren(muted("Check stopped."));
      return;
    }

    // A step stays checked off, even if a later change breaks it for a while.
    const steps = Object.assign({}, saved(p).steps);
    for (let i = 1; i <= passed; i++) steps[i] = true;
    const complete = !bad || !!saved(p).complete;
    Store.saveProject(p.id, { code: codeOf(p), steps: steps, complete: complete });
    drawPanel(w, false);
    if (!bad) showFinished(w);
    else if (passed >= w.step) showPassed(w, passed);
    else showProblem(w, passed + 1, bad, before.done[passed]);
  }

  function showPassed(w, passed) {
    const next = passed + 1;
    w.verdict.replaceChildren(h("div", { class: "ex-verdict" },
      h("p", { class: "ex-result ex-result-done", text: passed > w.step ? "Steps 1 to " + passed + " work." : "Step " + w.step + " works." }),
      h("a", { class: "btn-ink", href: stepLink(w.p, next), text: "Next: " + w.p.steps[next - 1].name, onclick: () => { tab = "step"; } })));
  }

  function showFinished(w) {
    const { done, name } = w.p;
    w.verdict.replaceChildren(h("div", { class: "pj-finished" },
      h("h2", { text: name + " works." }), h("p", { text: done.text }), h("ul", {}, done.ideas.map((t) => h("li", { text: t }))),
      h("div", { class: "actions" }, h("button", { type: "button", class: "btn-ink", text: "Download " + w.p.file, onclick: () => download(w) }), h("button", { type: "button", class: "btn-line", text: "Play it", onclick: () => play(w) }))));
  }

  function showProblem(w, n, bad, wasDone) {
    const step = w.p.steps[n - 1];
    const typed = bad.inputs.length ? "I typed " + bad.inputs.join(", ") + "." : "I ran your program without typing anything.";
    const inStep = n === w.step || bad.why === "error"; // an error can come from any step
    const head = bad.why === "error" ? "Your program has an error." : n === w.step ? "Step " + n + " isn't there yet." : wasDone ? "Step " + n + ", " + step.name + ", stopped working." : "Step " + n + ", " + step.name + ", comes first.";
    const lines = bad.r.out.replace(/\s+$/, "").split("\n");
    w.verdict.replaceChildren(h("div", { class: "pj-problem" },
      h("p", { class: "ex-result" }, head, inStep ? null : h("a", { href: stepLink(w.p, n), text: "Go to step " + n })),
      bad.why === "error" ? null : h("p", {}, rich(bad.why)),
      bad.r.error ? C2C.renderError(h("div"), bad.r.error) : null,
      h("details", {}, h("summary", { text: "See the run I tested" }), h("p", { class: "small", text: typed + (lines.length > 40 ? " Here are the last 40 lines." : "") }),
        h("pre", { class: "pj-screen", text: lines.slice(-40).join("\n") || "(nothing was printed)" }))));
  }

  // --------------------------------------------------------------- routing
  function close() {
    if (!W) return;
    if (W.job) Python.stop("left");
    keep(W);
    W = null;
  }

  function draw(moved) {
    const [at, id, n] = location.hash.slice(1).split("/");
    const p = at === "projects" && C2C.project(id);
    const step = p && Number(n) >= 1 && Number(n) <= p.steps.length ? Math.floor(Number(n)) : 0;
    if (!step) {
      close();
      if (p) drawIntro(p);
      else if (at === "projects") drawList();
      if (moved && at === "projects") window.scrollTo(0, 0);
      return;
    }
    if (!W || W.p !== p) {
      close();
      W = buildWorkspace(p);
      root.replaceChildren(W.root);
    } else if (W.step !== step) {
      if (!W.job) { W.verdict.replaceChildren(); W.out.hidden = false; }
      if (tab === "sample") tab = "step";
    }
    W.step = step;
    drawPanel(W, true);
    if (moved && window.matchMedia("(max-width: 860px)").matches) window.scrollTo(0, 0);
  }
  window.addEventListener("hashchange", () => draw(true));
  window.addEventListener("pagehide", () => { if (W) keep(W); });
  document.addEventListener("visibilitychange", () => { if (W && document.visibilityState === "hidden") keep(W); }, true);

  C2C.on("store", (e) => {
    if (!location.hash.startsWith("#projects")) return;
    if (e.switched) { // someone logged in or out: never carry one person's code to another
      if (W) { clearTimeout(W.timer); if (W.job) Python.stop("left"); W = null; }
      draw(false);
    } else if (e.remote) {
      if (!W) { draw(false); return; }
      if (!W.job && !W.timer && document.activeElement !== W.editor && W.editor.value !== codeOf(W.p)) W.editor.value = codeOf(W.p);
      drawPanel(W, false);
    }
  });
  draw(false);
})();
