// Commit2Code pages: the header, sign-up and log-in, the dashboard, account
// settings and the teacher's class page. The landing page is in index.html.
(function () {
  "use strict";

  const C2C = window.C2C;
  const h = C2C.h;
  const Cloud = C2C.Cloud;
  const Store = C2C.Store;
  const S = Cloud.state;

  // ---------------------------------------------------------------- helpers
  const page = () => location.hash.slice(1).split("/");
  const go = (hash) => { if (location.hash === hash) window.dispatchEvent(new HashChangeEvent("hashchange")); else location.hash = hash; };
  const isMember = () => S.status !== "guest" && !!S.profile;
  const isTeacher = () => isMember() && S.profile.kind === "teacher";
  const homePage = () => (isTeacher() ? "#classes" : "#dashboard");

  // The way back to the dashboard (or a teacher's classes) from anywhere else.
  // drawHeader keeps these right when the account finishes loading.
  const homeName = () => (isTeacher() ? "My classes" : "Dashboard");
  const homeLink = (cls) => h("a", { class: cls || "back-home", href: homePage(), text: "← " + homeName(), attrs: { "data-home-link": "" } });

  const session = {
    get(k) { try { return window.sessionStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { window.sessionStorage.setItem(k, v); } catch (e) { /* ignore */ } },
    remove(k) { try { window.sessionStorage.removeItem(k); } catch (e) { /* ignore */ } },
  };

  function svg(markup) {
    const span = h("span", { class: "svg", attrs: { "aria-hidden": "true" } });
    span.innerHTML = markup; // fixed drawings only, never anything a person typed
    return span;
  }
  const checkIcon = () => svg('<svg width="14" height="14" viewBox="0 0 14 14"><path d="M2 7.5l3.2 3L12 3.5" fill="none" stroke="#F6F4EF" stroke-width="2.4"></path></svg>');

  function day(ms) {
    const d = new Date(ms);
    const opts = { month: "short", day: "numeric" };
    if (d.getFullYear() !== new Date().getFullYear()) opts.year = "numeric";
    return d.toLocaleDateString("en-US", opts);
  }
  function ago(ms) {
    const start = (t) => new Date(t).setHours(0, 0, 0, 0);
    const days = Math.round((start(Date.now()) - start(ms)) / 86400000);
    if (days <= 0) return "Today";
    if (days === 1) return "Yesterday";
    return days < 7 ? days + " days ago" : day(ms);
  }
  C2C.ui = { svg, checkIcon, day, ago, go, session, isMember, isTeacher, homeLink };

  // Runs a button's action once at a time and shows any problem.
  function act(btn, msg, fn) {
    return async (e) => {
      if (e) e.preventDefault();
      if (btn.disabled) return;
      btn.disabled = true;
      if (msg) msg.textContent = "";
      try { await fn(); } catch (err) { if (msg) msg.textContent = Cloud.friendly(err); } finally { btn.disabled = false; }
    };
  }
  C2C.ui.act = act;

  function field(id, label, input, help, extra) {
    return h("div", { class: "form-field" },
      h("div", { class: "form-label" }, h("label", { attrs: { for: id } }, label), extra),
      input,
      help ? (typeof help === "string" ? h("p", { class: "form-help", text: help }) : help) : null);
  }
  function textInput(id, props) {
    return h("input", Object.assign({ id: id, type: "text", class: "form-input", autocomplete: "off" }, props));
  }

  // ----------------------------------------------------------------- header
  const nav = document.getElementById("app-nav");
  const who = document.getElementById("app-who");
  const banner = document.getElementById("app-banner");
  const homeNav = document.getElementById("home-account");

  async function logOut() {
    await Cloud.logOut().catch(() => {});
    go("#home");
  }

  function drawHeader() {
    const [at] = page();
    const lessonPages = ["dashboard", "print", "variables", "types", "conditionals", "loops", "playground"];
    // Teachers have their own home page, so for them this is just the lessons.
    const links = [["#dashboard", isTeacher() ? "Lessons" : "Dashboard", lessonPages], ["#solo", "Games", ["solo", "games", "join"]]]
      .concat([["#projects", "Projects", ["projects"]]], isTeacher() ? [["#classes", "My classes", ["classes", "class"]]] : []);
    if (at === "admin") links.splice(0, links.length, ["#admin", "Site admin", ["admin"]]);
    nav.replaceChildren(...links.map(([href, text, pages]) =>
      h("a", { href: href, attrs: { "aria-current": pages.includes(at) ? "page" : null } }, text)));

    const signedIn = S.status !== "guest";
    const name = isMember() ? S.profile.displayName + (isTeacher() ? ", teacher" : "") : signedIn ? "Not finished signing up" : "Guest";
    who.replaceChildren(
      isMember() && S.status === "ready" ? h("a", { href: "#account", text: name, attrs: { title: "Account settings" } }) : h("span", { text: name }),
      signedIn ? h("button", { type: "button", class: "link-light", text: "Log out", onclick: logOut }) : h("a", { href: "#login", text: "Log in" }));

    homeNav.replaceChildren(...(signedIn
      ? [h("a", { class: "btn-amber", href: homePage(), text: isTeacher() ? "My classes" : "My dashboard" })]
      : [h("a", { class: "home-link", href: "#login", text: "Log in" }), h("a", { class: "btn-amber", href: "#signup", text: "Create account" })]));
    document.querySelectorAll("[data-home-link]").forEach((a) => { a.href = homePage(); a.textContent = "← " + homeName(); });
    document.querySelectorAll("[data-host-link]").forEach((a) => { a.href = signedIn ? "#games/host" : "#signup/teacher"; });
    drawBanner();
  }

  function drawBanner() {
    let text = null;
    let action = null;
    if (S.status === "unverified") {
      text = [h("strong", { text: "Check your email. " }), "Click the link we sent to finish making your account. Until then, your work is saved only in this browser."];
      action = h("a", { class: "btn-ink", href: "#login", text: "Finish signing up" });
    } else if (S.status === "needs-profile") {
      text = [h("strong", { text: "One more step. " }), "Finish setting up your account to save your work to it."];
      action = h("a", { class: "btn-ink", href: "#signup", text: "Finish signing up" });
    } else if (S.status === "error") {
      text = [h("strong", { text: "Your account didn't load. " }), "Your work is saved in this browser for now. " + S.message];
      action = h("button", { type: "button", class: "btn-ink", text: "Try again", onclick: () => Cloud.connect().then(Cloud.retry).catch(() => {}) });
    } else if (S.blocked) {
      text = [h("strong", { text: "Saving is turned off for this account. " }), "Your work stays in this browser only."];
    } else if (S.save === "failed" || S.save === "too-long") {
      text = S.save === "failed"
        ? [h("strong", { text: "Your latest work isn't saved to your account yet. " }), "It's safe in this browser, and the site keeps trying."]
        : [h("strong", { text: "One of your programs is too long to save to your account. " }), "Use Download in the Playground to keep a copy."];
    } else if (S.status === "ready" && S.message) {
      text = [S.message];
    } else if (S.status === "guest" && ["dashboard", "solo", "projects"].includes(page()[0])) {
      text = [h("strong", { text: "You're trying it as a guest. " }), "Your progress is saved only in this browser. Make an account to keep it, and it moves over with you."];
      action = h("a", { class: "btn-ink", href: "#signup", text: "Create account" });
    }
    banner.hidden = !text;
    if (text) banner.replaceChildren(h("div", { class: "banner-in" }, h("p", {}, text), action));
  }

  const saveNote = document.getElementById("save-note");
  function drawSaveNote() {
    saveNote.textContent = S.status !== "ready" ? "Saved in this browser only"
      : S.save === "saving" ? "Saving…"
        : S.save === "failed" || S.blocked ? "Saved in this browser only"
          : "Saves to your account";
  }

  // --------------------------------------------------------- sign up, log in
  const authRoot = document.getElementById("auth-app");
  const THIS_YEAR = new Date().getFullYear();
  const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  let authKey = null; // which form is on screen, so typing is never wiped by an update
  let role = "student";

  function aside(head, points) {
    return h("aside", { class: "auth-side" },
      h("a", { class: "brand brand-onamber", href: "#home" }, svg('<svg width="28" height="28" viewBox="0 0 28 28"><rect width="13" height="13" fill="#FFFFFF"></rect><rect x="15" y="15" width="13" height="13" fill="#1C1B19"></rect><rect x="16" y="1" width="11" height="11" fill="none" stroke="#1C1B19" stroke-width="2"></rect></svg>'),
        h("span", {}, "Commit2Code ", h("span", { class: "brand-light", text: "Learn" }))),
      h("div", {},
        h("p", { class: "auth-side-head", text: head }),
        h("ul", { class: "auth-points" }, points.map((t) => h("li", { text: t })))),
      h("pre", { class: "auth-repl", attrs: { "aria-hidden": "true" } }, '>>> print("Welcome,", name)\n', h("b", { text: "Welcome, Maya" })));
  }
  const STUDENT_SIDE = ["One account for lessons, practice and games.", ["Your code saves as you type, on any computer you log in to.", "Your dashboard shows which exercises you’ve finished.", "Play games with your class, or on your own."]];
  const TEACHER_SIDE = ["Run a coding game with your class today.", ["Make a class and share its join code.", "Start a live game on the projector in a minute.", "See which exercises each student has finished."]];

  function drawAuthFrame(side, ...content) {
    authRoot.replaceChildren(h("div", { class: "auth" }, aside(side[0], side[1]), h("div", { class: "auth-main" }, h("div", { class: "auth-box" }, content))));
  }

  function guestLink() {
    return [
      h("a", { class: "btn-line btn-wide", href: "#dashboard", text: "Continue as guest" }),
      h("p", { class: "form-help center", text: "Try lessons and games without an account. Your progress stays in this browser." }),
    ];
  }

  function modeTabs(mode) {
    return h("div", { class: "auth-tabs", attrs: { role: "group", "aria-label": "Choose" } },
      h("a", { href: "#signup", text: "Create account", attrs: { "aria-current": mode === "signup" ? "page" : null } }),
      h("a", { href: "#login", text: "Log in", attrs: { "aria-current": mode === "login" ? "page" : null } }));
  }

  function passwordField(id, isNew, extra) {
    const input = textInput(id, { type: "password", autocomplete: isNew ? "new-password" : "current-password" });
    const btn = h("button", { type: "button", class: "form-show", text: "Show", attrs: { "aria-label": "Show password" }, onclick: () => {
      const show = input.type === "password";
      input.type = show ? "text" : "password";
      btn.textContent = show ? "Hide" : "Show";
      btn.setAttribute("aria-label", show ? "Hide password" : "Show password");
    } });
    return { input: input, node: field(id, "Password", h("div", { class: "form-joined" }, input, btn), isNew ? "Use at least 8 characters." : null, extra) };
  }

  // Asks for a birth year without saying why, and keeps the answer for this
  // tab only. It's never stored or sent. The month is asked only when the year
  // alone can't tell whether someone is 13 yet.
  function ageField(onChange) {
    const year = textInput("birth-year", { inputMode: "numeric", maxLength: 4, placeholder: "Year", class: "form-input form-short", autocomplete: "bday-year" });
    const month = h("select", { id: "birth-month", class: "form-input", hidden: true, attrs: { "aria-label": "Birth month" } },
      h("option", { value: "", text: "Month" }), MONTHS.map((m, i) => h("option", { value: String(i), text: m })));
    const read = () => {
      const y = Number(year.value);
      if (!/^\d{4}$/.test(year.value) || y < 1900 || y > THIS_YEAR) return null;
      if (THIS_YEAR - y !== 13) return THIS_YEAR - y > 13 ? "ok" : "young";
      if (month.value === "") return null;
      return new Date().getMonth() > Number(month.value) ? "ok" : "young";
    };
    const update = () => {
      year.value = year.value.replace(/\D/g, "");
      month.hidden = !(year.value.length === 4 && THIS_YEAR - Number(year.value) === 13);
      const age = read();
      onChange(age);
    };
    year.addEventListener("input", update);
    month.addEventListener("change", update);
    return { read: read, focus: () => (month.hidden ? year : month).focus(), node: field("birth-year", "Birth year", h("div", { class: "form-row" }, year, month)) };
  }

  function usernameField() {
    const HELP = "Shown on leaderboards instead of your real name. 3 to 15 letters, numbers or _.";
    const input = textInput("username", { class: "form-input mono", placeholder: "codeowl", maxLength: 15, spellcheck: false, autocapitalize: "off" });
    const help = h("p", { class: "form-help", text: HELP, attrs: { "aria-live": "polite", id: "username-help" } });
    input.setAttribute("aria-describedby", "username-help");
    let timer = null;
    const say = (text, bad) => { help.textContent = text; help.classList.toggle("bad", !!bad); input.classList.toggle("bad", !!bad); };
    const value = () => Cloud.cleanUsername(input.value);
    input.addEventListener("input", () => {
      clearTimeout(timer);
      const name = value();
      if (!name) { say(HELP); return; }
      if (!/^[a-z0-9_]*$/.test(name) || name.length > 15) { say("Use 3 to 15 letters, numbers or _. No spaces.", true); return; }
      say(HELP);
      if (name.length < 3) return;
      timer = setTimeout(async () => {
        const free = await Cloud.usernameFree(name).catch(() => null);
        if (value() !== name || free === null) return;
        if (free) say(name + " is free. Avoid using your real name.");
        else say(name + " is taken. Try " + name.slice(0, 12) + "_" + (10 + Math.floor(Math.random() * 90)) + ".", true);
      }, 500);
    });
    return {
      input: input, say: say, value: value,
      async check() {
        const name = value();
        if (!Cloud.usernameOk(name)) { say("Use 3 to 15 letters, numbers or _. No spaces.", true); input.focus(); return false; }
        if (!(await Cloud.usernameFree(name))) { say(name + " is taken. Try another one.", true); input.focus(); return false; }
        return true;
      },
      node: field("username", "Username", input, help),
    };
  }

  function roleChoice(onPick) {
    const button = (id, label) => h("button", { type: "button", text: label, attrs: { role: "radio", "aria-checked": String(role === id) }, onclick: () => { role = id; onPick(); } });
    return h("fieldset", { class: "form-set" },
      h("legend", { text: "I'm a" }),
      h("div", { class: "role-pick", attrs: { role: "radiogroup", "aria-label": "Account type" } }, button("student", "Student"), button("teacher", "Teacher")),
      h("p", { class: "form-help", text: role === "student" ? "Learn on your own, or join a class with a code from your teacher." : "Make classes, share a join code, and run live games. Anyone can sign up as a teacher." }));
  }

  function errorBox() { return h("p", { class: "form-error", attrs: { role: "alert" } }); }

  function guestOnlyScreen() {
    drawAuthFrame(STUDENT_SIDE,
      h("h1", { text: "You can play right now" }),
      h("p", { class: "auth-sub", text: "You don't need an account. Every lesson and every game is open to you as a guest, and your work is saved in this browser." }),
      h("a", { class: "btn-amber btn-wide", href: "#dashboard", text: "Start learning" }),
      h("p", { class: "form-help", text: "Use the same computer and browser next time to pick up where you left off." }));
  }

  // One form for new accounts, and for finishing one whose first answers were
  // given on another computer (or that came from Google).
  function drawSignUp(finishing, keep) {
    if (session.get("c2c-guest-only") && !finishing) { guestOnlyScreen(); return; }
    const student = role === "student";
    const vals = keep || {};
    const usesPassword = !finishing;
    // Email sign-ups already answered this. Google ones haven't.
    const askAge = !finishing || !(S.user && S.user.providerData.some((p) => p.providerId === "password"));
    const msg = errorBox();
    if (finishing && S.message) msg.textContent = S.message;

    const age = ageField((answer) => {
      if (answer !== "young") return;
      session.set("c2c-guest-only", "1");
      if (finishing) Cloud.dropAccount().catch(() => {});
      authKey = "young";
      guestOnlyScreen();
    });
    if (vals.year) age.node.querySelector("#birth-year").value = vals.year;
    const uname = usernameField();
    const tname = textInput("tname", { placeholder: "Ms. Patel", maxLength: 40, autocomplete: "name" });
    const email = textInput("email", { type: "email", placeholder: "you@school.org", autocomplete: "email", value: vals.email || "" });
    const pass = passwordField("password", true);
    pass.input.value = vals.password || "";
    const code = textInput("classcode", { class: "form-input form-code", maxLength: 6, placeholder: "Q7HMXA", spellcheck: false, autocapitalize: "characters" });
    const sname = textInput("sname", { placeholder: "Maya R.", maxLength: 40 });
    const snameField = field("sname", "Your name for the class", sname, "Only your teacher sees this. Use the name they know you by.");
    snameField.hidden = true;
    code.addEventListener("input", () => { code.value = Cloud.cleanCode(code.value); snameField.hidden = !code.value; });

    const btn = h("button", { type: "submit", class: "btn-amber btn-wide", text: finishing ? "Finish my account" : student ? "Create student account" : "Create teacher account" });
    const form = h("form", { class: "form", attrs: { novalidate: "" } },
      roleChoice(() => drawSignUp(finishing, { year: form.querySelector("#birth-year") && form.querySelector("#birth-year").value, email: email.value, password: pass.input.value })),
      askAge ? age.node : null,
      student ? uname.node : field("tname", "Name your students will see", tname),
      usesPassword ? field("email", "Email", email) : null,
      usesPassword ? pass.node : null,
      student ? field("classcode", ["Class code ", h("span", { class: "optional", text: "(optional)" })], code, "If your teacher gave you one. You can also add it later from your dashboard.") : null,
      student ? snameField : null,
      msg, btn);
    form.addEventListener("submit", act(btn, msg, async () => {
      if (askAge && age.read() !== "ok") { msg.textContent = "Fill in your birth year first."; age.focus(); return; }
      if (!student && !tname.value.trim()) { msg.textContent = "Type the name your students will see."; tname.focus(); return; }
      if (usesPassword && !/^\S+@\S+\.\S+$/.test(email.value.trim())) { msg.textContent = "Type your email address."; email.focus(); return; }
      if (usesPassword && pass.input.value.length < 8) { msg.textContent = "Pick a password with at least 8 characters."; pass.input.focus(); return; }
      if (student && code.value && !Cloud.classCodeOk(code.value)) { msg.textContent = "Class codes have 6 letters and numbers. Check it with your teacher, or leave it empty."; code.focus(); return; }
      if (student && code.value && !sname.value.trim()) { msg.textContent = "Type the name your teacher knows you by."; sname.focus(); return; }
      if (student && !(await uname.check())) return;
      const answers = student
        ? { kind: "student", username: uname.value(), displayName: code.value ? sname.value.trim() : uname.value(), classCode: code.value }
        : { kind: "teacher", displayName: tname.value.trim() };
      if (finishing) await Cloud.finishProfile(answers);
      else await Cloud.signUp(email.value.trim(), pass.input.value, answers);
    }));

    drawAuthFrame(student ? STUDENT_SIDE : TEACHER_SIDE,
      finishing ? null : modeTabs("signup"),
      h("h1", { text: finishing ? "Finish your account" : student ? "Create your account" : "Create a teacher account" }),
      h("p", { class: "auth-sub", text: student ? "Pick a username for the leaderboards. Your email stays private." : "Free, and no approval needed. You can make your first class right after." }),
      form,
      h("p", { class: "form-help" }, "See ", h("a", { href: "#privacy", text: "what we save and who can see it" }), "."),
      finishing ? h("p", { class: "auth-switch" }, "Not you? ", h("button", { type: "button", class: "link", text: "Log out", onclick: logOut })) : [
        googleButton(msg),
        h("p", { class: "auth-switch" }, "Already have an account? ", h("a", { href: "#login", text: "Log in" })),
        guestLink(),
        h("p", { class: "auth-foot", text: "No email of your own yet? Ask your teacher. They can help you sign up with a school or family email." }),
      ]);
  }

  function googleButton(msg) {
    if (!Cloud.FEATURES.googleSignIn) return null;
    const btn = h("button", { type: "button", class: "btn-line btn-wide", text: "Continue with Google" });
    btn.addEventListener("click", act(btn, msg, Cloud.googleSignIn));
    return btn;
  }

  // For someone who opened the email's link where they aren't logged in.
  let linkNote = null;
  function drawLinkNote() {
    if (!linkNote || !S.link) return;
    linkNote.hidden = false;
    linkNote.textContent = S.link === "checking" ? "Confirming your email…"
      : S.link === "verified" ? "Your email is confirmed. Log in to open your dashboard."
        : "That link has expired or was already used. Log in, and we can send a new one if you need it.";
  }

  function drawLogIn() {
    const msg = errorBox();
    const email = textInput("email", { type: "email", placeholder: "you@school.org", autocomplete: "email" });
    const pass = passwordField("password", false, h("a", { href: "#forgot", text: "Forgot your password?" }));
    const btn = h("button", { type: "submit", class: "btn-amber btn-wide", text: "Log in" });
    const form = h("form", { class: "form", attrs: { novalidate: "" } }, msg, field("email", "Email", email), pass.node, btn);
    linkNote = h("p", { class: "note", hidden: true, attrs: { role: "status" } });
    form.addEventListener("submit", act(btn, msg, async () => {
      if (!email.value.trim() || !pass.input.value) { msg.textContent = "Type your email and password."; return; }
      await Cloud.logIn(email.value.trim(), pass.input.value);
    }));
    drawAuthFrame(STUDENT_SIDE, modeTabs("login"),
      h("h1", { text: "Welcome back" }),
      h("p", { class: "auth-sub", text: "Log in to pick up where you left off." }),
      linkNote,
      form, googleButton(msg),
      h("p", { class: "auth-switch" }, "New to Commit2Code? ", h("a", { href: "#signup", text: "Create an account" })),
      guestLink());
  }

  function drawForgot() {
    const msg = errorBox();
    const done = h("p", { class: "note", hidden: true, attrs: { role: "status" } });
    const email = textInput("email", { type: "email", placeholder: "you@school.org", autocomplete: "email" });
    const btn = h("button", { type: "submit", class: "btn-amber btn-wide", text: "Send reset email" });
    const form = h("form", { class: "form", attrs: { novalidate: "" } }, msg, field("email", "Email", email), btn, done);
    form.addEventListener("submit", act(btn, msg, async () => {
      const to = email.value.trim();
      if (!to) { msg.textContent = "Type the email you signed up with."; return; }
      await Cloud.resetPassword(to);
      done.hidden = false;
      done.textContent = "If an account uses " + to + ", a reset link is on its way. Check the spam folder too.";
    }));
    drawAuthFrame(STUDENT_SIDE,
      h("h1", { text: "Reset your password" }),
      h("p", { class: "auth-sub", text: "We'll email you a link to pick a new one." }),
      form, h("p", { class: "auth-switch" }, h("a", { href: "#login", text: "Back to log in" })));
  }

  let verifyTimer = null;
  function drawVerify() {
    const msg = errorBox();
    const sent = h("p", { class: "form-help", attrs: { role: "status" } });
    const btn = h("button", { type: "button", class: "btn-amber btn-wide", text: "I've clicked the link" });
    btn.addEventListener("click", act(btn, msg, async () => {
      if (!(await Cloud.checkVerified())) msg.textContent = "Not yet. Open the email and click the link in it, then try again.";
    }));
    const again = h("button", { type: "button", class: "link", text: "Send it again" });
    again.addEventListener("click", act(again, msg, async () => { await Cloud.sendVerification(); sent.textContent = "Sent again. Only the newest link works."; }));
    drawAuthFrame(STUDENT_SIDE,
      h("h1", { text: "Check your email" }),
      h("p", { class: "auth-sub" }, "We sent a link to ", h("strong", { text: S.user.email }), ". Click it to finish making your account."),
      h("div", { class: "form" }, msg, btn),
      h("p", { class: "auth-switch" }, "No email? Look in the spam folder, or ", again, "."), sent,
      h("p", { class: "auth-switch" }, h("a", { href: "#dashboard", text: "Keep going as a guest for now" })),
      h("p", { class: "auth-foot" }, "Wrong email? ", h("button", { type: "button", class: "link", text: "Log out", onclick: logOut }), " and sign up again, or ",
        h("a", { href: "#account", text: "delete this account" }), "."));
    if (S.link === "failed") msg.textContent = "That link has expired or was already used. Press Send it again to get a new one.";
    // Notices by itself when the link is clicked in another tab.
    clearInterval(verifyTimer);
    let tries = 0;
    verifyTimer = setInterval(() => {
      if (S.status !== "unverified" || ++tries > 60) { clearInterval(verifyTimer); return; }
      if (document.visibilityState === "visible") Cloud.checkVerified().catch(() => {});
    }, 5000);
  }

  function drawAuth() {
    const [at, sub] = page();
    if (!["signup", "login", "forgot"].includes(at)) { authKey = null; return; }
    const next = session.get("c2c-next");
    // The owner's account doesn't need a profile to open the admin page.
    // Someone we already know doesn't wait here: their page fills in as it loads.
    if (S.status === "ready" || (S.status === "loading" && S.profile) || (next === "#admin" && ["unverified", "needs-profile"].includes(S.status))) {
      session.remove("c2c-next");
      authKey = null;
      location.replace(next || homePage());
      return;
    }
    const key = S.status === "unverified" ? "verify" : S.status === "needs-profile" ? "finish" : S.status === "loading" ? "loading" : S.status === "error" ? "error" : at + "/" + (sub || "");
    if (key === authKey || (authKey === "young" && at === "signup")) return;
    authKey = key;
    if (key === "verify") drawVerify();
    else if (key === "finish") drawSignUp(true);
    else if (key === "loading") drawAuthFrame(STUDENT_SIDE, h("h1", { text: "Loading your account…" }));
    else if (key === "error") {
      drawAuthFrame(STUDENT_SIDE, h("h1", { text: "Your account didn't load" }), h("p", { class: "auth-sub", text: S.message }),
        h("button", { type: "button", class: "btn-amber btn-wide", text: "Try again", onclick: () => Cloud.connect().then(Cloud.retry).catch(() => {}) }));
    } else if (at === "signup") {
      role = sub === "teacher" ? "teacher" : "student";
      drawSignUp(false);
    } else if (at === "forgot") drawForgot();
    else { drawLogIn(); drawLinkNote(); }
  }

  // A new account's page opens before the account is made. If that didn't work
  // out, go back to the step that needs them.
  let wasNew = S.isNew;
  function backToSignUp() {
    const stuck = wasNew && !S.isNew && ["unverified", "needs-profile"].includes(S.status);
    wasNew = S.isNew;
    if (stuck && ["dashboard", "classes"].includes(page()[0])) go(S.status === "unverified" ? "#login" : "#signup");
  }

  // -------------------------------------------------------------- dashboard
  const dash = document.getElementById("dashboard-app");
  let playerName = null; // what's typed in "Your name in the game"
  let roomCode = "";

  function nextExercise(progress) {
    for (const l of C2C.LESSONS) {
      const ex = l.exercises.find((e) => !(progress[e.id] || {}).done);
      if (ex) return { lesson: l, ex: ex };
    }
    return null;
  }

  function lessonRow(l, progress) {
    const total = l.exercises.length;
    const done = l.exercises.filter((e) => (progress[e.id] || {}).done).length;
    const started = l.exercises.some((e) => progress[e.id]);
    const label = l.soon ? "Coming soon" : done === total ? "Done" : started ? "In progress" : "Not started";
    return h("li", {},
      h("span", { class: "lesson-name", text: l.name }),
      l.soon ? null : h("span", { class: "boxes", attrs: { role: "img", "aria-label": done + " of " + total + " exercises done" } },
        l.exercises.map((e, i) => h("span", { class: i < done ? "on" : "" }))),
      h("span", { class: "lesson-status" + (started ? "" : " soft"), text: label }),
      l.soon ? h("span", { class: "lesson-go" }) : h("a", { class: "lesson-go", href: "#" + l.id, text: done === total ? "Review" : started ? "Continue" : "Start", attrs: { "aria-label": (done === total ? "Review " : started ? "Continue " : "Start ") + l.name } }));
  }

  function joinGameCard() {
    const code = textInput("room", { class: "form-input room-input", maxLength: 5, placeholder: "ABCDE", autocapitalize: "characters", spellcheck: false, value: roomCode });
    const name = textInput("player", { maxLength: 24, autocomplete: "nickname", value: playerName === null ? (isMember() ? S.profile.displayName : "") : playerName });
    const msg = h("p", { class: "amber-msg", attrs: { role: "status" } });
    code.addEventListener("input", () => { code.value = roomCode = Cloud.cleanCode(code.value); msg.textContent = ""; });
    name.addEventListener("input", () => { playerName = name.value; });
    return h("section", { class: "side-amber", attrs: { "aria-labelledby": "games-h" } },
      h("h2", { id: "games-h", text: "Join a live game" }),
      h("p", { text: "Type the code from the big screen." }),
      h("form", { class: "form", attrs: { novalidate: "" }, onsubmit: (e) => {
        e.preventDefault();
        if (code.value.length !== 5) { msg.textContent = "The game code has 5 letters and numbers. Check the big screen."; code.focus(); return; }
        if (!name.value.trim()) { msg.textContent = "Add your name so your team can find you on the scoreboard."; name.focus(); return; }
        // The join page picks this up, the same way it does after a refresh.
        session.set("c2c-live-player", JSON.stringify({ code: code.value, name: name.value.replace(/\s+/g, " ").trim() }));
        roomCode = "";
        location.hash = "#join/" + code.value;
      } }, field("room", "Room code", code), field("player", "Your name in the game", name),
      h("button", { type: "submit", class: "btn-ink btn-wide", text: "Join game" }), msg));
  }

  function joinClassCard() {
    if (S.status !== "ready" || isTeacher()) return null;
    const code = textInput("join-class-code", { class: "form-input form-code", maxLength: 6, placeholder: "Q7HMXA", autocapitalize: "characters", spellcheck: false });
    const name = textInput("join-class-name", { maxLength: 40, placeholder: "Maya R.", value: S.profile.displayName === S.profile.username ? "" : S.profile.displayName });
    code.addEventListener("input", () => { code.value = Cloud.cleanCode(code.value); });
    const msg = errorBox();
    const btn = h("button", { type: "submit", class: "btn-line", text: "Join class" });
    const form = h("form", { class: "form", attrs: { novalidate: "" } },
      field("join-class-code", "Class code", code), field("join-class-name", "Your name for the class", name, "Only your teacher sees this."), msg, btn);
    form.addEventListener("submit", act(btn, msg, () => Cloud.joinClass(code.value, name.value)));
    const leaveMsg = errorBox();
    return h("section", { class: "side-box", attrs: { "aria-labelledby": "class-h" } },
      h("h2", { id: "class-h", text: S.classes.length ? "Your classes" : "Join a class" }),
      S.classes.length ? h("ul", { class: "class-list" }, S.classes.map((c) => h("li", {}, h("span", { text: c.name + (c.archived ? " (archived)" : "") }),
        h("button", { type: "button", class: "link", text: "Leave", attrs: { "aria-label": "Leave " + c.name }, onclick: (e) => {
          if (window.confirm("Leave " + c.name + "? Your teacher won't see your progress any more. Your own work stays.")) act(e.target, leaveMsg, () => Cloud.leaveClass(c.id))();
        } })))) : h("p", { text: "Your teacher can see which exercises you finish, but not your code or your email." }),
      leaveMsg,
      S.classes.length ? h("details", {}, h("summary", { text: "Join another class" }), form) : form);
  }

  // The project they're in the middle of, or the first one they haven't finished.
  function projectCard() {
    const open = C2C.PROJECTS.filter((p) => !p.soon);
    const status = C2C.projectStatus;
    const p = open.find((x) => status(x).started && !status(x).complete) || open.find((x) => !status(x).complete) || open[0];
    const s = status(p);
    return h("section", { class: "side-box", attrs: { "aria-labelledby": "projects-h" } },
      h("h2", { id: "projects-h", text: "Projects" }),
      h("p", {}, h("strong", { text: p.name + ". " }), s.started ? s.label + "." : p.blurb),
      h("a", { class: "btn-line", href: s.started ? s.href : "#projects/" + p.id, text: s.complete ? "Open " + p.name : s.started ? "Keep building" : "See the project" }));
  }

  // A team game or live game they stepped away from without finishing.
  function gameStrip(game) {
    return h("div", { class: "from-game" },
      h("p", {}, h("strong", { text: game.name + " is still going. " }), "You can pick up where you left off."),
      h("a", { class: "btn-ink", href: game.href, text: "Back to the game" }));
  }

  let dashKey = "";
  function drawDashboard() {
    const at = page();
    if (at[0] !== "dashboard") { dashKey = ""; return; }
    // Redraw only when something on the page changed, so typing isn't lost.
    const progress = Store.progress();
    const game = C2C.Live.Join.inProgress() || C2C.Games.inProgress();
    const key = JSON.stringify([game, progress, C2C.PROJECTS.map((p) => C2C.projectStatus(p).label), S.status, S.profile, S.classes]);
    if (key === dashKey) return;
    dashKey = key;

    const next = nextExercise(progress);
    const started = Object.keys(progress).length > 0;
    const lesson = next ? next.lesson : C2C.LESSONS[0];
    const doneIn = lesson.exercises.filter((e) => (progress[e.id] || {}).done).length;
    const name = isMember() ? S.profile.displayName.split(" ")[0] : "";
    const lede = !next ? ["You've finished every exercise. Try the solo games, or build something in the Playground."]
      : started ? ["You're working on " + lesson.name + ". Next up is ", h("strong", { text: next.ex.name }), "."]
        : ["Every lesson and exercise is open. Most people start with ", h("strong", { text: "Print & Input" }), "."];
    dash.replaceChildren(
      game ? gameStrip(game) : "",
      h("section", { class: "dash-top" },
        h("div", {}, h("h1", { text: isMember() ? "Hi, " + (/^(mr|ms|mrs|mx|dr)\.?$/i.test(name) ? S.profile.displayName : name) + "." : "Welcome, guest." }), h("p", { class: "lede" }, lede)),
        next ? h("a", { class: "btn-amber btn-lg", href: "#" + lesson.id + "/" + next.ex.id, text: (started ? "Continue " : "Start with ") + next.ex.name }) : h("a", { class: "btn-amber btn-lg", href: "#solo", text: "Play on your own" })),
      h("div", { class: "dash-cols" },
        h("div", { class: "dash-main" },
          h("section", { attrs: { "aria-labelledby": "lessons-h" } },
            h("div", { class: "head-row" }, h("h2", { id: "lessons-h", text: "Lessons" }), S.status === "ready" ? null : h("p", { class: "small", text: "Saved in this browser only" })),
            h("ol", { class: "lesson-rows" }, C2C.LESSONS.map((l) => lessonRow(l, progress)))),
          h("section", { class: "practice", attrs: { "aria-labelledby": "practice-h" } },
            h("h2", { id: "practice-h", text: lesson.name + " practice" }),
            h("p", { text: doneIn + " of " + lesson.exercises.length + " done. Each one checks your code when you press Run." }),
            h("ol", { class: "practice-rows" }, lesson.exercises.map((e) => {
              const done = !!(progress[e.id] || {}).done;
              const isNext = next && next.ex.id === e.id;
              return h("li", {}, h("span", { class: "tick" + (done ? " on" : "") }, done ? checkIcon() : null),
                h("a", { class: isNext ? "is-next" : "", href: "#" + lesson.id + "/" + e.id, text: e.name }, done ? h("span", { class: "sr-only", text: " (done)" }) : null),
                isNext ? h("span", { class: "small", text: "Next" }) : null);
            })))),
        h("div", { class: "dash-side" },
          joinGameCard(),
          joinClassCard(),
          h("section", { class: "side-box", attrs: { "aria-labelledby": "playground-h" } },
            h("h2", { id: "playground-h", text: "Playground" }),
            h("p", { text: "A blank page for your own Python. Try anything, and it saves as you type." }),
            h("a", { class: "btn-line", href: "#playground", text: "Open the Playground" })),
          projectCard())));
  }

  // ------------------------------------------------------- account settings
  const account = document.getElementById("account-app");
  let accountDrawn = false;
  let leaving = false; // their account is being deleted, or was just now

  function deleteSection() {
    const password = Cloud.usesPassword();
    const pass = passwordField("delete-password", false);
    const msg = errorBox();
    const busy = h("p", { class: "form-help", attrs: { role: "status" } });
    const openBtn = h("button", { type: "button", class: "btn-line", text: "Delete my account" });
    const btn = h("button", { type: "submit", class: "btn-red", text: "Delete it for good" });
    const cancel = h("button", { type: "button", class: "btn-line", text: "Keep my account" });
    const teacher = isTeacher();
    const form = h("form", { class: "form", hidden: true, attrs: { novalidate: "" } },
      h("p", { text: "This can't be undone. It deletes:" }),
      h("ul", {}, [
        "Your login, email, name" + (teacher ? "" : ", username") + " and account settings",
        "Your code, projects, finished exercises and game scores",
        teacher ? "Every class you made, with its join code, student list and leaderboard" : "Your place in any class, and your leaderboard scores",
      ].map((t) => h("li", { text: t }))),
      teacher ? h("p", { text: "Your students keep their own accounts and work." }) : null,
      password ? pass.node : null, msg, h("div", { class: "form-buttons" }, btn, cancel), busy);
    const show = (open) => {
      form.hidden = !open;
      openBtn.hidden = open;
      msg.textContent = "";
      pass.input.value = "";
      if (!open) openBtn.focus();
      else if (password) pass.input.focus();
      else btn.focus();
    };
    openBtn.addEventListener("click", () => show(true));
    cancel.addEventListener("click", () => show(false));
    form.addEventListener("submit", act(btn, msg, async () => {
      cancel.disabled = true;
      busy.textContent = "Deleting… Keep this page open.";
      leaving = true;
      try {
        await Cloud.deleteAccount(pass.input.value);
      } catch (e) {
        leaving = false;
        throw e;
      } finally {
        cancel.disabled = false;
        busy.textContent = "";
      }
    }));
    return h("section", { class: "delete-account", attrs: { "aria-labelledby": "delete-h" } },
      h("h2", { id: "delete-h", text: "Delete your account" }), openBtn, form);
  }

  function drawAccount() {
    if (page()[0] !== "account") {
      accountDrawn = false;
      if (S.status === "guest") leaving = false;
      return;
    }
    if (S.status === "guest" && leaving) {
      accountDrawn = false;
      account.replaceChildren(h("h1", { text: "Your account is deleted" }),
        h("p", { class: "lede", text: "Everything saved with it is gone too. You can still use every lesson and game as a guest." }),
        h("p", {}, h("a", { class: "btn-amber", href: "#dashboard", text: "Continue as guest" })));
      return;
    }
    if (S.status === "guest") { location.replace("#login"); return; }
    // Someone who never finished signing up can still delete what they started.
    if (S.status === "unverified" || S.status === "needs-profile") {
      if (accountDrawn) return;
      accountDrawn = true;
      account.replaceChildren(h("h1", { text: "Your account" }),
        h("p", { class: "lede", text: "Signed in as " + S.user.email + ". You haven't finished signing up." }),
        h("div", { class: "settings" }, deleteSection()));
      return;
    }
    if (S.status !== "ready") { accountDrawn = false; account.replaceChildren(h("p", { class: "lede", text: S.status === "loading" ? "Loading your account…" : "Your account isn't ready yet." })); return; }
    if (accountDrawn) return;
    accountDrawn = true;
    const form = (id, label, value, help, extraClass, save) => {
      const input = textInput(id, { value: value || "", maxLength: id === "set-username" ? 15 : 40, class: "form-input " + extraClass, spellcheck: false });
      const msg = errorBox();
      const ok = h("p", { class: "form-help", attrs: { role: "status" } });
      const btn = h("button", { type: "submit", class: "btn-ink", text: "Save" });
      const f = h("form", { class: "form", attrs: { novalidate: "" } }, field(id, label, h("div", { class: "form-joined" }, input, btn), help), msg, ok);
      f.addEventListener("submit", act(btn, msg, async () => { ok.textContent = ""; await save(input.value); ok.textContent = "Saved."; }));
      return f;
    };
    account.replaceChildren(
      h("h1", { text: "Your account" }),
      h("p", { class: "lede", text: "Signed in as " + S.profile.email + ". Only you and the site owner can see your email." }),
      h("div", { class: "settings" },
        form("set-username", "Username", S.profile.username, "Shown on leaderboards. 3 to 15 letters, numbers or _. Don't use your real name.", "mono", (v) => Cloud.changeUsername(Cloud.cleanUsername(v))),
        form("set-name", isTeacher() ? "Name your students see" : "Name your teachers see", S.profile.displayName, null, "", Cloud.changeDisplayName),
        (() => {
          const msg = errorBox();
          const ok = h("p", { class: "form-help", attrs: { role: "status" } });
          const btn = h("button", { type: "button", class: "btn-line", text: "Email me a link to change my password" });
          btn.addEventListener("click", act(btn, msg, async () => { await Cloud.resetPassword(S.profile.email); ok.textContent = "Sent to " + S.profile.email + "."; }));
          return h("div", { class: "form" }, btn, msg, ok);
        })(),
        deleteSection()));
  }

  // ------------------------------------------------------------ class page
  const classRoot = document.getElementById("class-app");
  const T = { loaded: null, classes: [], at: null, members: {}, removed: {}, note: "" };

  async function loadTeacher(uid) {
    T.loaded = uid;
    try {
      T.classes = await Cloud.Teacher.list();
      if (!T.classes.some((c) => c.id === T.at)) T.at = T.classes.length ? T.classes[0].id : null;
      // The list shows how many students each class has, so load them all.
      const all = await Promise.all(T.classes.map((c) => Cloud.Teacher.members(c.id)));
      T.classes.forEach((c, i) => { T.members[c.id] = all[i].students; T.removed[c.id] = all[i].removed; });
      T.problem = "";
    } catch (e) {
      T.problem = Cloud.friendly(e);
    }
    drawClass(true);
  }

  function newClassForm(first) {
    const name = textInput("class-name", { maxLength: 40, placeholder: "Period 2 Python" });
    const msg = errorBox();
    const btn = h("button", { type: "submit", class: "btn-ink", text: "Make class" });
    const form = h("form", { class: "form", hidden: !first, attrs: { novalidate: "" } }, field("class-name", "Class name", name), msg, btn);
    form.addEventListener("submit", act(btn, msg, async () => {
      await Cloud.whenReady();
      T.at = await Cloud.Teacher.create(name.value);
      T.note = "";
      await loadTeacher(S.user.uid);
    }));
    return { form: form, focus: () => name.focus() };
  }

  function studentRow(cls, m) {
    // Students' browsers write this record, so don't trust that every part is filled in right.
    const p = m.progress || {};
    const done = Math.min(Number(p.done) || 0, C2C.TOTAL_EXERCISES);
    const tries = p.exercises || {};
    const removeBtn = h("button", { type: "button", class: "link link-red", text: "Remove from class", attrs: { "aria-label": "Remove " + m.displayName + " from class" } });
    removeBtn.addEventListener("click", () => {
      if (!window.confirm("Remove " + m.displayName + " from " + cls.name + "? They can't join again unless you let them back in. They keep their account and progress.")) return;
      act(removeBtn, null, async () => {
        try {
          const keptOut = await Cloud.Teacher.removeStudent(cls.id, m.uid);
          T.members[cls.id] = T.members[cls.id].filter((x) => x.uid !== m.uid);
          if (keptOut) T.removed[cls.id].push(m);
          T.note = m.displayName + " was removed from " + cls.name + (keptOut ? "." : ". Make a new code so they can't join again.");
        } catch (e) { T.note = Cloud.friendly(e); }
        drawClass(true);
      })();
    });
    const detail = C2C.LESSONS.map((l) => ({ l: l, list: l.exercises.filter((e) => tries[e.id]) })).filter((x) => x.list.length);
    return h("tr", {},
      h("td", { class: "cell-name", text: m.displayName }),
      h("td", { text: C2C.millis(m.joinedAt) ? day(C2C.millis(m.joinedAt)) : "" }),
      h("td", { text: C2C.millis(m.updatedAt) ? ago(C2C.millis(m.updatedAt)) : "" }),
      h("td", { class: "cell-progress" },
        h("div", { class: "bar-row" }, h("span", { class: "bar" }, h("span", { attrs: { style: "width:" + Math.round(done / C2C.TOTAL_EXERCISES * 100) + "%" } })), h("span", { class: "bar-num", text: done + " of " + C2C.TOTAL_EXERCISES })),
        detail.length ? h("details", { class: "tries" }, h("summary", { text: "On " + String(p.topic || detail[detail.length - 1].l.name) }),
          detail.map(({ l, list }) => h("p", {}, h("b", { text: l.name + ": " }), list.map((e) => e.name + (tries[e.id].done ? " ✓" : "") + " (" + tries[e.id].attempts + (tries[e.id].attempts === 1 ? " try)" : " tries)")).join(", "))))
          : h("span", { class: "small", text: "Not started" })),
      h("td", { class: "cell-action" }, removeBtn));
  }

  function removedList(cls) {
    const list = T.removed[cls.id] || [];
    if (!list.length) return null;
    return h("details", { class: "removed-list" }, h("summary", { text: "Removed students (" + list.length + ")" }),
      h("ul", { class: "class-list" }, list.map((m) => {
        const btn = h("button", { type: "button", class: "link", text: "Let back in", attrs: { "aria-label": "Let " + m.displayName + " back in" } });
        btn.addEventListener("click", act(btn, null, async () => {
          try {
            await Cloud.Teacher.letBackIn(cls.id, m.uid);
            T.removed[cls.id] = list.filter((x) => x.uid !== m.uid);
            T.note = m.displayName + " can join again with the class code.";
          } catch (e) { T.note = Cloud.friendly(e); }
          drawClass(true);
        }));
        return h("li", {}, h("span", { text: m.displayName }), btn);
      })));
  }

  let classKey = "";
  function drawClass(force) {
    if (page()[0] !== "classes") { classKey = ""; T.loaded = null; return; }
    // A brand new teacher has no classes to wait for. The page stays as it is
    // when the account is ready, so a class name they're typing isn't lost.
    const fresh = S.isNew && isTeacher() && ["loading", "ready"].includes(S.status);
    const key = fresh ? "new" + S.profile.uid : S.status + (S.profile ? S.profile.kind + S.profile.uid : "");
    if (fresh && S.status === "ready" && key === classKey && !T.loaded) Object.assign(T, { loaded: S.user.uid, owner: S.user.uid, classes: [], members: {}, removed: {}, at: null, note: "", problem: "" });
    if (S.status === "ready" && isTeacher() && T.loaded !== S.user.uid) {
      if (T.owner !== S.user.uid) Object.assign(T, { owner: S.user.uid, classes: [], members: {}, removed: {}, at: null, note: "" });
      loadTeacher(S.user.uid);
      if (!T.classes.length) { classRoot.replaceChildren(h("p", { class: "lede", text: "Loading your classes…" })); return; }
    } else if (!force && key === classKey) return;
    classKey = key;

    if (!isTeacher() || (S.status !== "ready" && !fresh)) {
      const [head, text, link] = S.status === "loading" ? ["My classes", "Loading your account…", null]
        : S.status === "ready" ? ["This page is for teachers", "Your account is a student account. To join a class, type its code on your dashboard.", ["#dashboard", "Go to your dashboard"]]
          : S.status === "guest" ? ["My classes", "Log in to see your classes, or make a free teacher account.", ["#signup/teacher", "Make a teacher account"]]
            : ["My classes", "Finish signing up to make a class.", ["#login", "Finish signing up"]];
      classRoot.replaceChildren(h("h1", { text: head }), h("p", { class: "lede", text: text }), link ? h("p", {}, h("a", { class: "btn-amber", href: link[0], text: link[1] })) : null);
      return;
    }
    if (T.problem) {
      classRoot.replaceChildren(h("h1", { text: "My classes" }), h("p", { class: "lede", text: T.problem }), h("p", {}, h("button", { type: "button", class: "btn-ink", text: "Try again", onclick: () => loadTeacher(S.user.uid) })));
      return;
    }
    const cls = T.classes.find((c) => c.id === T.at);
    const maker = newClassForm(!cls);
    if (!cls) {
      classRoot.replaceChildren(h("h1", { text: "Make your first class" }), h("p", { class: "lede", text: "You'll get a join code to share with your students. You can also run a live game without a class." }),
        h("div", { class: "settings" }, maker.form, h("p", {}, h("a", { class: "btn-line", href: "#games/host", text: "Start a live game" }))));
      return;
    }
    const members = T.members[cls.id];
    const copyBtn = h("button", { type: "button", class: "btn-ink", text: "Copy code", onclick: async () => {
      try { await navigator.clipboard.writeText(cls.joinCode); copyBtn.textContent = "Copied"; } catch (e) { copyBtn.textContent = "Select the code to copy it"; }
      setTimeout(() => { copyBtn.textContent = "Copy code"; }, 2500);
    } });
    const change = (fn) => async (e) => {
      const btn = e.currentTarget;
      await act(btn, null, async () => {
        try { await fn(); } catch (err) { T.note = Cloud.friendly(err); }
        drawClass(true);
      })();
    };
    const codeBtn = h("button", { type: "button", class: "btn-line", text: "Make a new code", onclick: change(async () => {
      cls.joinCode = await Cloud.Teacher.newCode(cls);
      T.note = "New code made. The old code stops working, and students already in the class stay in it.";
    }) });
    const renameBtn = h("button", { type: "button", class: "link", text: "Rename", onclick: change(async () => {
      const name = window.prompt("New name for this class", cls.name);
      if (name === null || !name.trim()) return;
      await Cloud.Teacher.rename(cls.id, name);
      cls.name = name.replace(/\s+/g, " ").trim().slice(0, 40);
    }) });
    const archiveBtn = h("button", { type: "button", class: "link", text: cls.archived ? "Reopen class" : "Archive class", onclick: change(async () => {
      if (!cls.archived && !window.confirm("Archive " + cls.name + "? New students can't join while it's archived. You can reopen it any time.")) return;
      await Cloud.Teacher.archive(cls.id, !cls.archived);
      cls.archived = !cls.archived;
      T.note = cls.archived ? "Class archived. New students can't join." : "Class reopened. The join code works again.";
    }) });
    classRoot.replaceChildren(h("div", { class: "class-cols" },
      h("nav", { class: "class-nav", attrs: { "aria-label": "Your classes" } },
        h("h2", { text: "Your classes" }),
        h("ul", {}, T.classes.map((c) => {
          const n = (T.members[c.id] || []).length;
          return h("li", {}, h("button", { type: "button", attrs: { "aria-current": c.id === cls.id ? "page" : null }, onclick: () => { T.at = c.id; T.note = ""; drawClass(true); } },
            h("b", { text: c.name }), h("span", { text: (T.members[c.id] ? n + (n === 1 ? " student" : " students") : "…") + (c.archived ? ", archived" : "") })));
        })),
        h("button", { type: "button", class: "btn-line btn-wide", text: "New class", onclick: () => { maker.form.hidden = !maker.form.hidden; if (!maker.form.hidden) maker.focus(); } }),
        maker.form,
        h("a", { class: "btn-amber btn-wide", href: "#games/host", text: "Start a live game" })),
      h("section", { class: "class-main" },
        h("h1", { text: cls.name }),
        h("p", { class: "class-tools" }, renameBtn, archiveBtn),
        cls.archived ? h("p", { class: "note", text: "This class is archived, so its join code is off." }) : h("div", { class: "code-box" },
          h("div", {},
            h("p", { class: "code-label", text: "Join code" }),
            h("p", { class: "code-big", text: cls.joinCode }),
            h("p", { text: "Students type this under Join a class on their dashboard. Anyone with the code can join, so share it only with your students." })),
          h("div", { class: "code-actions" }, copyBtn, codeBtn)),
        T.note ? h("p", { class: "note", text: T.note, attrs: { role: "status" } }) : null,
        h("h2", { class: "students-h", text: "Students" }),
        !members ? h("p", { text: "Loading…" }) : !members.length ? h("p", { class: "empty", text: ((T.removed[cls.id] || []).length ? "No one is in this class right now." : "No one has joined yet.") + " Share the join code above with your students." }) : h("div", { class: "table-wrap" }, h("table", { class: "students" },
          h("thead", {}, h("tr", {}, ["Name", "Joined class", "Last active", "Progress"].map((t) => h("th", { text: t, attrs: { scope: "col" } })), h("th", {}, h("span", { class: "sr-only", text: "Actions" })))),
          h("tbody", {}, members.map((m) => studentRow(cls, m))))),
        removedList(cls),
        h("p", { class: "small", text: "You see only students who joined this class, and only their display name and progress. Their email address stays private. Removing a student takes them out of the class and stops them from joining again, but keeps their account and progress." }))));
  }

  // --------------------------------------------------------------- updates
  function drawAll() {
    // Someone with an account goes straight to their own page.
    if (!location.hash && isMember()) { location.replace(homePage()); return; }
    drawHeader();
    drawSaveNote();
    drawAuth();
    drawDashboard();
    drawAccount();
    drawClass();
  }
  window.addEventListener("hashchange", drawAll);
  C2C.on("cloud", () => { backToSignUp(); drawAll(); drawLinkNote(); });
  C2C.on("store", drawDashboard);
  drawAll();
})();
