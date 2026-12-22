// The owner's admin page at #admin. Hiding it isn't what protects it: the
// database rules refuse every account except the owner's.
(function () {
  "use strict";

  const C2C = window.C2C;
  const h = C2C.h;
  const Cloud = C2C.Cloud;
  const { day, act } = C2C.ui;
  const root = document.getElementById("admin-app");
  const WEEKS = 12;
  let shownFor = null; // the account the page was drawn for

  function weekStarts() {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - d.getDay()); // back to Sunday
    const list = [];
    for (let i = WEEKS - 1; i >= -1; i--) list.push(new Date(d.getFullYear(), d.getMonth(), d.getDate() - i * 7));
    return list; // the last one is next Sunday
  }

  function chart(counts, starts) {
    // Round the top of the chart up to a tidy number with a whole halfway mark.
    const top = Math.max(...counts);
    const steps = [2, 4, 10, 20, 40, 60, 100, 200, 400, 600, 1000];
    const max = steps.find((s) => s >= top) || Math.ceil(top / 1000) * 1000;
    const week = (i) => starts[i].toLocaleDateString("en-US", { month: "short", day: "numeric" });
    const words = (n) => n + (n === 1 ? " new account" : " new accounts");
    const readout = h("p", { class: "chart-readout", attrs: { "aria-live": "polite" } });
    const bars = counts.map((n, i) => h("button", { type: "button", class: "chart-bar", attrs: { "aria-label": "Week of " + week(i) + ": " + words(n) }, onmouseenter: () => pick(i), onfocus: () => pick(i) },
      h("span", { attrs: { style: "height:" + (n / max * 100) + "%" } })));
    function pick(i) {
      bars.forEach((b, j) => b.classList.toggle("on", i === j));
      readout.replaceChildren(h("strong", { text: "Week of " + week(i) }), ": " + words(counts[i]));
    }
    pick(WEEKS - 1);
    return [
      readout,
      h("div", { class: "chart" },
        h("div", { class: "chart-axis", attrs: { "aria-hidden": "true" } }, [max, max / 2, 0].map((n) => h("span", { text: String(n) }))),
        h("div", { class: "chart-plot" }, bars)),
      h("div", { class: "chart-weeks", attrs: { "aria-hidden": "true" } }, [0, 4, 8, 11].map((i) => h("span", { text: week(i) }))),
      h("details", {}, h("summary", { text: "Show as a table" }),
        h("table", { class: "plain" }, h("thead", {}, h("tr", {}, h("th", { text: "Week of" }), h("th", { text: "New accounts" }))),
          h("tbody", {}, counts.map((n, i) => h("tr", {}, h("td", { text: week(i) }), h("td", { text: String(n) })))))),
    ];
  }

  function accountCard(user, note, redraw) {
    const tag = user.blocked ? "Blocked" : user.kind === "teacher" ? "Teacher" : "Student";
    const button = (props, fn) => {
      const btn = h("button", Object.assign({ type: "button" }, props));
      btn.addEventListener("click", act(btn, null, async () => {
        let text;
        try { text = await fn(); } catch (e) { text = Cloud.friendly(e); }
        if (text) redraw(text);
      }));
      return btn;
    };
    const classes = user.teaches.length ? "Teaches " + user.teaches.length + ": " + user.teaches.join(", ") : user.joined.length ? user.joined.join(", ") : "None";
    const facts = [["Email", user.email], ["Joined", user.createdAt ? day(user.createdAt.toMillis()) : "Unknown"], ["Username", user.username || "None"], ["Classes", classes]];
    if (user.lastActive) facts.splice(2, 0, ["Last active in class", C2C.ui.ago(user.lastActive)]);
    return h("div", { class: "account-card" },
      h("div", { class: "account-top" }, h("p", { class: "account-name", text: user.displayName }), h("p", { class: "tag" + (user.blocked ? " tag-red" : ""), text: tag })),
      h("dl", {}, facts.map(([k, v]) => [h("dt", { text: k }), h("dd", { text: v })])),
      h("div", { class: "account-actions" },
        button({ class: "btn-line", text: "Send reset email" }, async () => {
          await Cloud.resetPassword(user.email);
          return "Reset email sent to " + user.email + ".";
        }),
        user.username ? button({ class: "link", text: "Clear username" }, async () => {
          if (!window.confirm("Clear the username " + user.username + "? It also comes off the site leaderboards.")) return null;
          await Cloud.Admin.clearUsername(user);
          delete user.username;
          return "Username cleared. They can pick a new one in their account settings.";
        }) : null,
        button({ class: "link link-red", text: user.blocked ? "Unblock" : "Block account" }, async () => {
          if (!user.blocked && !window.confirm("Block " + user.email + "? Their work won't save, and they can't join classes or host games.")) return null;
          await Cloud.Admin.setBlocked(user.uid, !user.blocked);
          user.blocked = !user.blocked;
          return user.blocked ? "Blocked. Their work won't save until you unblock them." : "Unblocked. Their work saves again.";
        })),
      note ? h("p", { class: "note note-amber", text: note, attrs: { role: "status" } }) : null);
  }

  function lookup() {
    const email = h("input", { id: "admin-email", type: "email", class: "form-input", placeholder: "name@school.org", autocomplete: "off" });
    const btn = h("button", { type: "submit", class: "btn-ink", text: "Find" });
    const result = h("div", { attrs: { role: "status" } });
    const msg = h("p", { class: "form-error", attrs: { role: "alert" } });
    const form = h("form", { class: "form", attrs: { novalidate: "" } },
      h("div", { class: "form-field" }, h("label", { text: "Email address", attrs: { for: "admin-email" } }), h("div", { class: "form-joined" }, email, btn),
        h("p", { class: "form-help", text: "Type the full address. Partial matches aren't shown." })), msg);
    form.addEventListener("submit", act(btn, msg, async () => {
      result.replaceChildren();
      if (!email.value.trim()) return;
      const user = await Cloud.Admin.find(email.value);
      if (!user) { result.replaceChildren(h("p", { text: "No account uses that email. Check the spelling, or ask the person which email they signed up with. Accounts show up here after the email is verified." })); return; }
      const redraw = (note) => result.replaceChildren(accountCard(user, note, redraw));
      redraw("");
    }));
    return h("section", { class: "admin-find", attrs: { "aria-labelledby": "lookup-h" } },
      h("h2", { id: "lookup-h", text: "Find an account" }), form, result,
      h("p", { class: "small", text: "Passwords are never shown. Blocking stops an account's work from saving. To shut it down completely, also disable it in the Firebase console." }));
  }

  const nothing = (text, link) => root.replaceChildren(h("h1", { text: "Site admin" }), h("p", { class: "lede", text: text }), link || null);

  async function draw() {
    if (location.hash.split("/")[0] !== "#admin") { shownFor = null; return; }
    if (shownFor === null) nothing("Loading…");
    try { await Cloud.connect(); } catch (e) { nothing(Cloud.CONNECT_ERROR); return; }
    const user = Cloud.state.user;
    if (!user || user.isAnonymous) {
      shownFor = null;
      try { window.sessionStorage.setItem("c2c-next", "#admin"); } catch (e) { /* ignore */ }
      nothing("Log in with the owner account to open this page.", h("p", {}, h("a", { class: "btn-amber", href: "#login", text: "Log in" })));
      return;
    }
    if (shownFor === user.uid) return;
    shownFor = user.uid;
    const starts = weekStarts();
    let counts;
    let weeks;
    try {
      const count = Cloud.Admin.count;
      [counts, weeks] = await Promise.all([
        Promise.all([count("users", [["kind", "EQUAL", "student"]]), count("users", [["kind", "EQUAL", "teacher"]]), count("classes")]),
        Promise.all(starts.slice(0, WEEKS).map((from, i) => count("users", [["createdAt", "GREATER_THAN_OR_EQUAL", from], ["createdAt", "LESS_THAN", starts[i + 1]]]))),
      ]);
    } catch (e) {
      if (shownFor !== user.uid) return;
      if (e.code === "permission-denied") nothing("There's nothing here for this account.");
      else { shownFor = null; nothing(Cloud.CONNECT_ERROR + " Then reload the page."); }
      return;
    }
    if (shownFor !== user.uid) return;
    const stats = [["Student accounts", counts[0]], ["Teacher accounts", counts[1]], ["Classes", counts[2]], ["New this week", weeks[WEEKS - 1]]];
    root.replaceChildren(
      h("h1", { text: "Site admin" }),
      h("p", { class: "lede", text: "Only your account can open this page. Anyone else who finds its address gets nothing back from the database. Most users are minors, so there's no list of everyone: look up one account at a time by its email." }),
      h("dl", { class: "stats" }, stats.map(([k, v]) => h("div", {}, h("dt", { text: k }), h("dd", { text: v.toLocaleString("en-US") })))),
      h("div", { class: "admin-cols" },
        h("section", { class: "admin-chart", attrs: { "aria-labelledby": "signups-h" } }, h("h2", { id: "signups-h", text: "New accounts each week" }), chart(weeks, starts)),
        lookup()));
  }

  window.addEventListener("hashchange", draw);
  let lastUid;
  C2C.on("cloud", (s) => {
    // Only a different account changes this page, not every save.
    const uid = s.user && !s.user.isAnonymous ? s.user.uid : null;
    if (s.status === "loading" || uid === lastUid) return;
    lastUid = uid;
    draw();
  });
  draw();
})();
