// Commit2Code: the lesson page. Shows one exercise at a time, opens the notes
// when a student asks for them, and ends the lesson with a game.
//   #loops        the next exercise to do      #loops/notes  every note, full page
//   #loops/e15    one exercise                 #loops/play   the end of the lesson
// The words are in index.html. The order of the exercises is in store.js.
(function () {
  "use strict";

  const C2C = window.C2C;
  const h = C2C.h;
  const Store = C2C.Store;
  const FROM_KEY = "c2c-from-game";

  const lessons = C2C.LESSONS.filter((l) => !l.soon);
  const pages = {}; // lesson id -> the parts of its page
  let notesOpen = false; // stays open or closed from one exercise to the next

  const exLink = (lesson, id) => "#" + lesson.id + "/" + id;
  const isDone = (id) => !!(Store.progress()[id] || {}).done;
  const nextToDo = (lesson) => lesson.exercises.find((e) => !isDone(e.id));

  // What the "Done!" message links to after an exercise.
  C2C.nextLink = function (id) {
    const { lesson } = C2C.exercise(id);
    const next = lesson.exercises[lesson.exercises.findIndex((e) => e.id === id) + 1];
    return h("a", { class: "btn-ink", href: next ? exLink(lesson, next.id) : "#" + lesson.id + "/play", text: next ? "Next: " + next.name : "Finish the lesson" });
  };

  // ------------------------------------------------- arriving from a game
  // solo.js calls this when a student opens a lesson from the end of a
  // Gauntlet run. question is the last one they missed on that topic.
  const session = {
    get() { try { return JSON.parse(window.sessionStorage.getItem(FROM_KEY)); } catch (e) { return null; } },
    set(value) { try { if (value) window.sessionStorage.setItem(FROM_KEY, JSON.stringify(value)); else window.sessionStorage.removeItem(FROM_KEY); } catch (e) { /* ignore */ } },
  };
  let fromGame = session.get();
  C2C.openFromGauntlet = function (question) {
    fromGame = { lesson: question.topic, ex: question.ex, code: question.code, answer: question.answer, why: question.why };
    session.set(fromGame);
  };

  // ------------------------------------------------------- building a page
  function build(lesson) {
    const section = document.getElementById("tab-" + lesson.id);
    const bar = section.querySelector(".lesson-bar");
    const cols = section.querySelector(".lesson-cols");
    const notes = section.querySelector(".lesson-notes");
    const work = section.querySelector(".lesson-work");

    const boxes = {};
    const groups = [];
    lesson.exercises.forEach((e, i) => {
      const part = e.part || "";
      if (!groups.length || groups[groups.length - 1].part !== part) groups.push({ part: part, boxes: [] });
      boxes[e.id] = h("a", { class: "ex-num", href: exLink(lesson, e.id), text: String(i + 1), title: e.name });
      groups[groups.length - 1].boxes.push(boxes[e.id]);
      const title = section.querySelector('.exercise[data-ex="' + e.id + '"] .ex-title');
      title.prepend(i + 1 + ". ");
      title.tabIndex = -1;
    });

    const notesBtn = h("button", { type: "button", class: "link", text: "Notes", attrs: { "aria-controls": notes.id }, onclick: () => {
      notesOpen = !notesOpen;
      draw(false);
      if (notesOpen) notes.scrollTop = 0;
    } });
    const notesLink = h("a", { href: "#" + lesson.id + "/notes", text: "Notes" });
    const playLink = h("a", { href: "#" + lesson.id + "/play", text: "Play a game" });
    bar.append(
      h("nav", { class: "ex-nums", attrs: { "aria-label": "Exercises" } }, groups.map((g) =>
        h("div", { class: "ex-group" }, g.part ? h("span", { class: "ex-part", text: g.part }) : null, g.boxes))),
      h("div", { class: "lesson-links" }, notesBtn, notesLink, playLink));

    notes.prepend(h("div", { class: "notes-top" },
      h("a", { href: "#" + lesson.id + "/notes", text: "Open as a full page" }),
      h("button", { type: "button", class: "link", text: "Close", attrs: { "aria-label": "Close notes" }, onclick: () => { notesOpen = false; draw(false); notesBtn.focus(); } })));
    notes.querySelectorAll("[data-practice]").forEach((card) => {
      card.append(h("p", { class: "card-practice" }, card.dataset.practice.split(" ").map((id) =>
        h("a", { href: exLink(lesson, id), text: "Practice: " + C2C.exercise(id).name }))));
    });

    const strip = h("div", { class: "from-game", hidden: true });
    bar.before(strip);
    const missed = h("aside", { class: "missed-q", hidden: true, attrs: { "aria-label": "The question you missed" } });
    cols.prepend(missed);
    const end = h("div", { class: "lesson-end", hidden: true });
    section.append(end);
    return { section, cols, notes, work, boxes, notesBtn, notesLink, playLink, strip, missed, end };
  }

  // ----------------------------------------------------- end of the lesson
  function drawEnd(lesson, page) {
    const total = lesson.exercises.length;
    const done = lesson.exercises.filter((e) => isDone(e.id)).length;
    const next = lessons[lessons.indexOf(lesson) + 1];
    const game = (name, what, who, cls, button, props) => h("div", {}, h("h3", { text: name }), h("p", { text: what }), h("p", { class: "strong", text: who }),
      h("a", Object.assign({ class: cls + " btn-lg", text: button }, props)));
    const solo = (id) => ({ href: "#solo/" + id, onclick: () => C2C.pickSoloGame(id, lesson.id) });
    page.end.replaceChildren(...[
      h("h2", { class: "end-title", text: done === total ? lesson.name + " done. Now play it." : "Ready for a game?", tabIndex: -1 }),
      h("p", { class: "lede", text: (done === total ? "You checked off all " + total + " exercises." : "You've checked off " + done + " of " + total + " exercises.") + " Each game below opens with only " + lesson.name + " questions." }),
      h("div", { class: "end-games" },
        game("Gauntlet", "Say what the code prints. Levels get harder, and you have 3 lives.", "On your own", "btn-amber", "Play Gauntlet", solo("gauntlet")),
        game("Debug Race", "Fix broken code faster than the other teams.", "With a partner or a team", "btn-line", "Play Debug Race", { href: "#games/debug/" + lesson.id }),
        game("Code Golf", "Solve it in as few characters as you can, then see how you rank.", "On your own", "btn-line", "Play Code Golf", solo("golf"))),
      next ? h("p", { class: "end-next" }, "Want to keep learning? The next lesson is ", h("a", { href: "#" + next.id, text: next.name }), ".") : null,
      h("h2", { text: done === total ? "Go back over an exercise" : "Exercises in this lesson" }),
      h("ol", { class: "practice-rows" }, lesson.exercises.map((e, i) =>
        h("li", {}, h("span", { class: "tick" + (isDone(e.id) ? " on" : "") }, isDone(e.id) ? C2C.ui.checkIcon() : null),
          h("a", { href: exLink(lesson, e.id), text: i + 1 + ". " + e.name }, isDone(e.id) ? h("span", { class: "sr-only", text: " (done)" }) : null)))),
    ].filter(Boolean));
  }

  // --------------------------------------------------- what's on the screen
  function draw(moved) {
    const [at, sub] = location.hash.slice(1).split("/");
    const lesson = lessons.find((l) => l.id === at);
    if (!lesson) {
      C2C.stopExercise(at);
      if (fromGame) { fromGame = null; session.set(null); }
      return;
    }

    const full = sub === "notes" || sub === "play";
    if (!full && !lesson.exercises.some((e) => e.id === sub)) {
      const next = nextToDo(lesson);
      history.replaceState(null, "", "#" + lesson.id + "/" + (next ? next.id : "play"));
      draw(moved);
      return;
    }
    const ex = full ? null : sub;
    C2C.stopExercise(ex);

    const page = pages[lesson.id];
    const game = ex && fromGame && fromGame.lesson === lesson.id && fromGame.ex === ex ? fromGame : null;
    const showNotes = sub === "notes" || (!!ex && notesOpen);
    page.section.dataset.view = ex ? "exercise" : sub;
    page.cols.hidden = sub === "play";
    page.work.hidden = !ex;
    page.notes.hidden = !showNotes;
    page.cols.classList.toggle("is-split", !!ex && (showNotes || !!game));
    page.work.querySelectorAll(".exercise").forEach((el) => { el.classList.toggle("is-open", el.dataset.ex === ex); });

    page.notesBtn.hidden = !ex;
    page.notesBtn.setAttribute("aria-expanded", String(showNotes));
    page.notesLink.hidden = !!ex;
    current(page.notesLink, sub === "notes", "page");
    current(page.playLink, sub === "play", "page");

    page.strip.hidden = !game;
    page.missed.hidden = !game || showNotes;
    if (game) {
      page.strip.replaceChildren(
        h("p", {}, h("strong", { text: lesson.name + " tripped you up in Gauntlet. " }), "Try this one exercise, then go again."),
        h("a", { class: "btn-ink", href: "#solo/gauntlet", text: "Back to Gauntlet" }));
      page.missed.replaceChildren(
        h("h2", { text: "The question you missed" }), h("pre", { class: "code", text: game.code }),
        h("p", { text: "The right answer:" }), h("pre", { class: "missed-answer", text: game.answer }), h("p", { text: game.why }));
    }
    drawProgress(lesson, ex);

    if (!moved) return;
    window.scrollTo(0, 0);
    if (!full) page.boxes[ex].scrollIntoView({ block: "nearest", inline: "center" });
    // Tells keyboard and screen reader users that the page changed.
    const start = ex ? page.work.querySelector(".exercise.is-open .ex-title") : sub === "play" ? page.end.querySelector(".end-title") : page.notes;
    start.focus({ preventScroll: true });
  }

  function current(link, on, value) {
    if (on) link.setAttribute("aria-current", value);
    else link.removeAttribute("aria-current");
  }

  // The numbered boxes, and the ticks on the last screen.
  function drawProgress(lesson, ex) {
    const page = pages[lesson.id];
    lesson.exercises.forEach((e, i) => {
      const box = page.boxes[e.id];
      const done = isDone(e.id);
      box.classList.toggle("is-done", done);
      box.setAttribute("aria-label", "Exercise " + (i + 1) + ", " + e.name + (done ? ", done" : ""));
      current(box, e.id === ex, "step");
    });
    const atEnd = page.section.dataset.view === "play";
    page.end.hidden = !atEnd;
    if (atEnd) drawEnd(lesson, page);
  }

  lessons.forEach((l) => { pages[l.id] = build(l); });
  window.addEventListener("hashchange", () => draw(true));
  C2C.on("store", () => {
    const [at, sub] = location.hash.slice(1).split("/");
    const lesson = lessons.find((l) => l.id === at);
    if (lesson) drawProgress(lesson, sub);
  });
  draw(false);
})();
