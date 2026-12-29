// Commit2Code accounts: signing in, saving work to the student's account,
// classes, leaderboards and the owner's admin tools. Uses Firebase.
// The security rules (firestore.rules, database.rules.json) decide who can read
// or change what. Nothing secret lives in this file.
(function () {
  "use strict";

  const C2C = window.C2C;
  const Store = C2C.Store;

  // Google sign-in is ready but off. To turn it on, first enable Google in the
  // Firebase console (Authentication > Sign-in method), then set this to true.
  const FEATURES = { googleSignIn: false };

  const FIREBASE_CONFIG = {
    apiKey: "AIzaSyDrZhJSHfbA7PAfTuAX2RhCn39ooOlyaUs",
    authDomain: "commit2code-games.firebaseapp.com",
    databaseURL: "https://commit2code-games-default-rtdb.firebaseio.com",
    projectId: "commit2code-games",
    storageBucket: "commit2code-games.firebasestorage.app",
    messagingSenderId: "551122879284",
    appId: "1:551122879284:web:ce5daec504294971b7db61",
  };
  const SDK = "https://www.gstatic.com/firebasejs/10.12.2/firebase-";
  const EMULATOR = C2C.isLocal && new URLSearchParams(location.search).has("emulator"); // for local testing only

  const AUTH_KEY = "c2c-auth"; // the id of the account signed in here, so it loads right away
  const PENDING_KEY = "c2c-pending-"; // sign-up answers, kept until the email is verified
  const AUTOSAVE_MS = 30000;
  const WRITE_TIMEOUT_MS = 15000;
  const MAX_CODE = 20000;
  const MAX_PROJECT = 50000;
  const CODE_CHARS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  const CONNECT_ERROR = "Couldn't connect. Check the internet and try again. If this keeps happening, the network may be blocking Google's Firebase service.";

  // ------------------------------------------------------------- connecting
  function loadScript(src) {
    return new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = src;
      s.onload = resolve;
      s.onerror = () => reject(new Error("Couldn't load " + src));
      document.head.appendChild(s);
    });
  }

  let connecting = null;
  let serverOffset = 0;
  // Firebase loads only when it's needed, so lessons stay fast for guests.
  function connect() {
    if (connecting) return connecting;
    connecting = loadScript(SDK + "app-compat.js")
      .then(() => Promise.all(["auth", "firestore", "database"].map((n) => loadScript(SDK + n + "-compat.js"))))
      .then(async () => {
        const fb = window.firebase;
        if (!fb.apps.length) {
          fb.initializeApp(FIREBASE_CONFIG);
          if (EMULATOR) {
            fb.auth().useEmulator("http://127.0.0.1:9099", { disableWarnings: true });
            fb.firestore().useEmulator("127.0.0.1", 8080);
            fb.database().useEmulator("127.0.0.1", 9000);
          }
        }
        fb.database().ref(".info/serverTimeOffset").on("value", (snap) => { serverOffset = snap.val() || 0; });
        await new Promise((resolve) => {
          let first = true;
          fb.auth().onAuthStateChanged(async (user) => {
            if (first) {
              first = false;
              if (link && link.code) user = await openLink();
              resolve();
            }
            onUser(user);
          });
        });
        return fb;
      });
    connecting.catch(() => { connecting = null; });
    return connecting;
  }

  const db = () => window.firebase.firestore();
  const auth = () => window.firebase.auth();
  const NOW = () => window.firebase.firestore.FieldValue.serverTimestamp();
  const REMOVE = () => window.firebase.firestore.FieldValue.delete();

  // Guests get a nameless account in the background. It's needed to join game
  // rooms, check usernames and see leaderboards.
  async function anyUser() {
    const fb = await connect();
    return fb.auth().currentUser || (await fb.auth().signInAnonymously()).user;
  }

  // ---------------------------------------------------------- account state
  // status: "guest"          no account signed in
  //         "loading"        signed in, still fetching the account
  //         "unverified"     waiting for the email link to be clicked
  //         "needs-profile"  verified, but no student/teacher choice yet
  //         "ready"          work saves to the account
  //         "error"          signed in, but the account couldn't be loaded
  const cached = C2C.storage.json(C2C.USER_KEY);
  const link = C2C.emailLink; // set when they just came from the link in our email
  // Their sign-up answers are enough to show the dashboard while the account is made.
  const early = (uid, a) => ({ uid: uid, kind: a.kind, displayName: a.displayName || a.username, username: a.username || "" });
  const state = {
    status: cached || (link && link.uid) ? "loading" : "guest",
    user: null,
    profile: cached || (link && link.answers ? early(link.uid, link.answers) : null),
    isNew: !!(link && link.answers), // the account is being made right now
    link: !link ? "" : link.code ? "checking" : "verified", // or "failed"
    classes: [], // the classes this account joined
    blocked: false,
    save: "idle", // idle | saving | saved | failed
    message: "",
  };
  function setState(changes) {
    Object.assign(state, changes);
    C2C.emit("cloud", state);
  }

  // Verifies the email with the code from the link. Returns the signed-in user, if any.
  async function openLink() {
    const code = link.code;
    link.code = null;
    try {
      await auth().applyActionCode(code);
      state.link = "verified";
    } catch (e) {
      state.link = "failed"; // expired, or already used
    }
    const user = auth().currentUser;
    if (user && !user.isAnonymous) await user.reload().catch(() => { /* onUser shows any problem */ });
    return auth().currentUser;
  }

  let turn = 0;
  async function onUser(user) {
    const mine = ++turn;
    const current = () => mine === turn;
    if (!user || user.isAnonymous) {
      C2C.storage.remove(AUTH_KEY);
      C2C.storage.remove(C2C.USER_KEY);
      if (Store.uid) Store.use(null);
      setState({ status: "guest", user: user, profile: null, isNew: false, classes: [], blocked: false, save: "idle", message: "" });
      return;
    }
    C2C.storage.set(AUTH_KEY, user.uid);
    if (Store.uid && Store.uid !== user.uid) { Store.use(null); state.profile = null; }
    const pending = C2C.storage.json(PENDING_KEY + user.uid);
    if (!user.emailVerified) { setState({ status: "unverified", user: user, profile: null, isNew: false }); return; }
    if (!state.profile) {
      const known = C2C.storage.json(C2C.USER_KEY); // saved by another tab
      if (known && known.uid === user.uid) state.profile = known;
      else if (pending) Object.assign(state, { profile: early(user.uid, pending), isNew: true });
    }
    setState({ status: "loading", user: user });
    const unfinished = (message) => setState({ status: "needs-profile", profile: null, isNew: false, message: message });
    try {
      const token = await user.getIdTokenResult();
      if (!token.claims.email_verified) await user.getIdToken(true);
      if (!current()) return;
      const snap = await db().doc("users/" + user.uid).get();
      if (!current()) return;
      let profile = snap.data();
      if (!profile) {
        if (!pending) { unfinished(""); return; }
        const problem = await createProfile(user, pending);
        if (!current()) return;
        if (problem) { unfinished(problem); return; }
        profile = (await db().doc("users/" + user.uid).get()).data();
        await start(user, profile, current);
        if (pending.classCode && current()) {
          await joinClass(pending.classCode, pending.displayName).catch((e) => setState({ message: e.message }));
        }
        return;
      }
      state.isNew = false;
      C2C.storage.remove(PENDING_KEY + user.uid);
      await start(user, profile, current);
    } catch (e) {
      if (current()) setState({ status: "error", message: friendly(e) });
    }
  }

  function cacheProfile(uid, profile) {
    const p = { uid: uid, kind: profile.kind, displayName: profile.displayName, username: profile.username || "", email: profile.email };
    C2C.storage.set(C2C.USER_KEY, JSON.stringify(p));
    return p;
  }

  // The account is good to go: load its work and keep saving to it.
  async function start(user, profile, current) {
    const [progress, blocked] = await Promise.all([
      db().doc("progress/" + user.uid).get(),
      db().doc("blocked/" + user.uid).get(),
    ]);
    if (!current()) return;
    const firstTime = !progress.exists;
    if (firstTime && Store.uid !== user.uid) Store.adoptGuestWork(user.uid);
    const p = cacheProfile(user.uid, profile);
    if (Store.uid !== user.uid) Store.use(user.uid);
    await pull(user.uid, progress);
    if (!current()) return;
    if (firstTime && !blocked.exists) {
      // Marks the account as used, so work from the next guest here isn't added to it.
      await db().doc("progress/" + user.uid).set({ exercises: {}, updatedAt: NOW() });
      if (!current()) return;
    }
    setState({ status: "ready", profile: p, blocked: blocked.exists, message: "" });
    await loadClasses().catch(() => { /* shown again on the next visit */ });
    flush();
  }

  // ------------------------------------------------------------ saving work
  // Brings in what changed on other computers since the last visit.
  async function pull(uid, progressSnap) {
    const meta = Store.meta();
    let codeQuery = db().collection("progress/" + uid + "/code");
    if (meta.codeAt) codeQuery = codeQuery.where("updatedAt", ">", window.firebase.firestore.Timestamp.fromMillis(meta.codeAt));
    let projectQuery = db().collection("progress/" + uid + "/projects");
    if (meta.projectsAt) projectQuery = projectQuery.where("updatedAt", ">", window.firebase.firestore.Timestamp.fromMillis(meta.projectsAt));
    const [codeSnap, statsSnap, projectSnap] = await Promise.all([codeQuery.get(), db().doc("gameStats/" + uid).get(), 
      projectQuery.get().catch(() => [])]); // a problem with projects shouldn't stop the rest from loading
    if (Store.uid !== uid) return;
    const code = {};
    let codeAt = meta.codeAt || 0;
    codeSnap.forEach((d) => {
      code[d.id] = d.data().code;
      const at = d.data().updatedAt;
      if (at) codeAt = Math.max(codeAt, at.toMillis());
    });
    const projects = {};
    let projectsAt = meta.projectsAt || 0;
    projectSnap.forEach((d) => {
      const p = d.data();
      projects[d.id] = { code: p.code, hints: p.hintsOpened, complete: p.complete };
      if (p.updatedAt) projectsAt = Math.max(projectsAt, p.updatedAt.toMillis());
    });
    const stats = statsSnap.data();
    if (stats) delete stats.updatedAt;
    Store.putRemote({ progress: progressSnap.exists ? progressSnap.data().exercises : {}, code: code, projects: projects, stats: stats || null });
    Store.setMeta({ codeAt: codeAt, projectsAt: projectsAt, pulled: true });
  }

  // Firestore waits forever when the internet drops, so stop waiting ourselves.
  function withTimeout(promise) {
    return Promise.race([promise, new Promise((_, reject) => setTimeout(() => {
      const e = new Error("timeout");
      e.code = "unavailable";
      reject(e);
    }, WRITE_TIMEOUT_MS))]);
  }

  let flushing = null;
  let deleting = false; // while an account is being deleted, nothing new is saved to it
  function flush() {
    if (flushing) return flushing;
    if (deleting) return Promise.resolve(false);
    if (state.status !== "ready" || state.blocked || !Store.hasUnsaved()) return Promise.resolve(true);
    flushing = save().finally(() => { flushing = null; });
    return flushing;
  }

  async function save() {
    const uid = state.user.uid;
    const dirty = Store.dirty();
    const progress = Store.progress();
    const stats = Store.stats();
    const batch = db().batch();
    const sentCode = {};
    const tooLong = [];
    Object.keys(dirty.code).forEach((id) => {
      const code = Store.getCode(id);
      if (code === null) return;
      if (code.length > MAX_CODE) { tooLong.push(id); return; }
      sentCode[id] = code;
      batch.set(db().doc("progress/" + uid + "/code/" + id), { code: code, updatedAt: NOW() });
    });
    const sentEx = {};
    Object.keys(dirty.ex).forEach((id) => { if (progress[id]) sentEx[id] = progress[id]; });
    const exChanged = Object.keys(sentEx).length > 0;
    if (exChanged) batch.set(db().doc("progress/" + uid), { exercises: sentEx, updatedAt: NOW() }, { merge: true });
    if (dirty.stats) batch.set(db().doc("gameStats/" + uid), Object.assign({}, stats, { updatedAt: NOW() }), { merge: true });

    const built = Store.projects();
    const sentProjects = Object.keys(dirty.projects).filter((id) => {
      if (!built[id] || built[id].code === undefined) return false;
      if (built[id].code.length > MAX_PROJECT) { tooLong.push(id); return false; }
      return true;
    });

    const inBatch = exChanged || dirty.stats || Object.keys(sentCode).length > 0;
    if (!inBatch && !sentProjects.length) {
      setState({ save: tooLong.length ? "too-long" : "saved" });
      return true;
    }
    setState({ save: "saving" });
    try {
      if (inBatch) await withTimeout(batch.commit());
      for (const id of sentProjects) await withTimeout(saveProject(uid, id, built[id]));
    } catch (e) {
      if (e.code === "permission-denied") {
        const blocked = await db().doc("blocked/" + uid).get().catch(() => null);
        if (blocked && blocked.exists) { setState({ blocked: true, save: "failed" }); return false; }
      }
      setState({ save: "failed" });
      return false;
    }
    if (Store.uid !== uid) return true;
    // Anything that changed while saving stays on the list for next time.
    const left = Store.dirty();
    const now = Store.progress();
    Object.keys(sentCode).forEach((id) => { if (Store.getCode(id) === sentCode[id]) delete left.code[id]; });
    Object.keys(sentEx).forEach((id) => { if (JSON.stringify(now[id]) === JSON.stringify(sentEx[id])) delete left.ex[id]; });
    const builtNow = Store.projects();
    sentProjects.forEach((id) => {
      if (JSON.stringify(builtNow[id]) === JSON.stringify(built[id])) delete left.projects[id];
      if (built[id].complete) Store.projectSaved(id);
    });
    if (dirty.stats && JSON.stringify(Store.stats()) === JSON.stringify(stats)) left.stats = false;
    Store.setDirty(left);
    setState({ save: tooLong.length ? "too-long" : "saved" });
    if (exChanged) await shareWithClasses(uid);
    return true;
  }

  // The rules never let a finished project go back to unfinished. So when it isn't
  // finished here, leave that part alone: it may be finished on another computer.
  async function saveProject(uid, id, p) {
    const ref = db().doc("progress/" + uid + "/projects/" + id);
    const data = { code: p.code, hintsOpened: p.hints, updatedAt: NOW() };
    if (p.complete) {
      await ref.set(Object.assign(data, { complete: true }, p.completeSaved ? {} : { completedAt: NOW() }), { merge: true });
      return;
    }
    try {
      await ref.update(data);
    } catch (e) {
      if (e.code !== "not-found" && e.code !== "permission-denied") throw e;
      await ref.set(Object.assign(data, { complete: false })); // the first save of this project
    }
  }

  // Teachers can't open a student's records, so each class gets a short summary.
  async function shareWithClasses(uid) {
    let removed = false;
    await Promise.all(state.classes.map((c) =>
      withTimeout(db().doc("classes/" + c.id + "/members/" + uid).update({ progress: Store.summary(), updatedAt: NOW() }))
        .catch((e) => { if (e.code === "not-found" || e.code === "permission-denied") removed = true; })));
    if (removed) await loadClasses().catch(() => {});
  }

  C2C.on("store", (e) => {
    // Save soon after a run or a finished game. Typing waits for the timer.
    if (e.run || e.stats || (e.project && !e.typing)) setTimeout(flush, 400);
  });
  setInterval(flush, AUTOSAVE_MS);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") flush(); });
  window.addEventListener("online", flush);

  // --------------------------------------------------- signing up and in
  function fail(text) {
    const e = new Error(text);
    e.friendly = true;
    return e;
  }
  function friendly(e) {
    if (e && e.friendly) return e.message;
    const code = (e && e.code) || "";
    if (/email-already-in-use|credential-already-in-use/.test(code)) return "An account already uses that email. Log in instead, or reset your password.";
    if (/invalid-email|missing-email/.test(code)) return "That doesn't look like an email address. Check for typos.";
    if (/weak-password|password-does-not-meet/.test(code)) return "Pick a longer password. Use at least 8 characters.";
    if (/wrong-password|invalid-credential|user-not-found|invalid-login/.test(code)) return "That email and password don't match. Check for typos, or reset your password.";
    if (/user-disabled/.test(code)) return "This account has been turned off.";
    if (/too-many-requests/.test(code)) return "Too many tries. Wait a few minutes and try again.";
    if (/permission-denied/i.test(code)) return "That isn't allowed for this account.";
    if (/network|unavailable/.test(code) || /Couldn't load/.test(e && e.message)) return CONNECT_ERROR;
    return "Something went wrong. Try again in a minute.";
  }

  const cleanUsername = (s) => String(s || "").trim().toLowerCase();
  const usernameOk = (s) => /^[a-z0-9_]{3,15}$/.test(s);
  async function usernameFree(name) {
    await anyUser();
    const snap = await db().doc("usernames/" + name).get();
    return !snap.exists || (state.user && snap.data().uid === state.user.uid);
  }

  // answers: { kind, username, displayName, classCode }
  function rememberAnswers(uid, answers) {
    C2C.storage.set(PENDING_KEY + uid, JSON.stringify(answers));
  }

  async function signUp(email, password, answers) {
    const fb = await connect();
    const guest = fb.auth().currentUser;
    const credential = fb.auth.EmailAuthProvider.credential(email, password);
    // Upgrading the guest account keeps the same id, so a game they're in keeps going.
    const user = guest && guest.isAnonymous
      ? (await guest.linkWithCredential(credential)).user
      : (await fb.auth().createUserWithEmailAndPassword(email, password)).user;
    rememberAnswers(user.uid, answers);
    await sendVerification(user).catch(() => { /* they can press Send it again */ });
    await onUser(user);
  }

  async function sendVerification(user) {
    const u = user || auth().currentUser;
    try {
      await u.sendEmailVerification({ url: location.origin + location.pathname + (EMULATOR ? "?emulator&verified" : "?verified") });
    } catch (e) {
      if (!/continue-uri/.test(e.code || "")) throw e;
      await u.sendEmailVerification(); // this address isn't on the console's allowed list
    }
  }

  // After the link in the email is clicked (often in another tab).
  async function checkVerified() {
    const user = auth().currentUser;
    if (!user) return false;
    await user.reload();
    if (!auth().currentUser.emailVerified) return false;
    await user.getIdToken(true);
    await onUser(auth().currentUser);
    return true;
  }

  async function logIn(email, password) {
    const fb = await connect();
    await fb.auth().signInWithEmailAndPassword(email, password);
  }

  async function googleSignIn() {
    if (!FEATURES.googleSignIn) return;
    const fb = await connect();
    const provider = new fb.auth.GoogleAuthProvider();
    const guest = fb.auth().currentUser;
    if (guest && guest.isAnonymous) {
      try {
        await onUser((await guest.linkWithPopup(provider)).user);
        return;
      } catch (e) {
        if (!/already-in-use/.test(e.code || "") || !e.credential) throw e;
        await fb.auth().signInWithCredential(e.credential); // they already have an account
        return;
      }
    }
    await fb.auth().signInWithPopup(provider);
  }

  async function resetPassword(email) {
    const fb = await connect();
    try {
      await fb.auth().sendPasswordResetEmail(email);
    } catch (e) {
      if (!/user-not-found/.test(e.code || "")) throw e; // don't reveal who has an account
    }
  }

  async function logOut() {
    const uid = Store.uid;
    await flush().catch(() => false);
    await connect();
    await auth().signOut();
    // Work that couldn't be saved stays here for the next time this account logs in.
    if (uid && !Store.hasUnsaved(uid)) Store.clearAccount(uid);
  }

  // ------------------------------------------------- deleting an account
  // Firestore has no "delete everything under here", so each record is listed and
  // removed. Every step is safe to repeat, so pressing the button again after a
  // dropped connection finishes the job.
  async function deleteRefs(refs) {
    for (let i = 0; i < refs.length; i += 400) { // one batch holds up to 500
      const batch = db().batch();
      refs.slice(i, i + 400).forEach((ref) => batch.delete(ref));
      await withTimeout(batch.commit());
    }
  }
  // Always asks the server: a saved copy could be missing records.
  const refsIn = async (query) => (await query.get({ source: "server" })).docs.map((d) => d.ref);

  // A class goes with its teacher: the code first, so no one joins halfway through.
  async function deleteClass(cls) {
    const path = "classes/" + cls.id;
    const code = db().doc("joinCodes/" + cls.data().joinCode);
    const boards = await Promise.all((window.C2C_GAMES.GOLF || []).map((p) => refsIn(db().collection(path + "/golf/" + p.id + "/entries"))));
    await withTimeout(code.delete()).catch((e) => {
      if (e.code !== "permission-denied") throw e; // already gone, from an earlier try
    });
    await deleteRefs(boards.flat());
    await deleteRefs(await refsIn(db().collection(path + "/members")));
    await withTimeout(cls.ref.delete());
  }

  // Closes any live game rooms this account opened, with the players' names in them.
  async function deleteRooms(uid) {
    const rtdb = window.firebase.database();
    const slots = (await withTimeout(rtdb.ref("hosts/" + uid).once("value"))).val() || {};
    const updates = {};
    await Promise.all(Object.keys(slots).map(async (slot) => {
      const host = (await withTimeout(rtdb.ref("rooms/" + slots[slot] + "/host").once("value"))).val();
      updates["hosts/" + uid + "/" + slot] = null;
      if (host === uid) updates["rooms/" + slots[slot]] = null;
    }));
    if (Object.keys(updates).length) await withTimeout(rtdb.ref().update(updates));
  }

  // The admin page only works for one account id, so losing it can't be undone.
  async function isOwner() {
    try {
      await db().collection("users").limit(1).get({ source: "server" });
      return true;
    } catch (e) {
      if (e.code === "permission-denied") return false;
      throw e;
    }
  }

  const usesPassword = () => !!state.user && state.user.providerData.some((p) => p.providerId === "password");

  // Removes everything saved for this account, then the login itself.
  async function deleteAccount(password) {
    const fb = await connect();
    const user = auth().currentUser;
    if (!user || user.isAnonymous) throw fail("Log in first.");
    const uid = user.uid;
    // Firebase only deletes a login right after its password is typed. Checking
    // first also means a wrong password leaves everything as it was.
    if (usesPassword()) {
      if (!password) throw fail("Type your password.");
      try {
        await user.reauthenticateWithCredential(fb.auth.EmailAuthProvider.credential(user.email, password));
      } catch (e) {
        if (/wrong-password|invalid-credential|invalid-login/.test(e.code || "")) throw fail("That password isn't right. Nothing was deleted.");
        throw e;
      }
    } else {
      await user.reauthenticateWithPopup(new fb.auth.GoogleAuthProvider());
    }
    if (await isOwner()) throw fail("This is the site owner's account. Deleting it would lock you out of the admin page for good.");

    deleting = true;
    try {
      if (flushing) await flushing.catch(() => {});
      const [profile, stats, taught, joined] = await Promise.all([
        db().doc("users/" + uid).get({ source: "server" }),
        db().doc("gameStats/" + uid).get({ source: "server" }),
        db().collection("classes").where("teacherUid", "==", uid).get({ source: "server" }),
        db().collectionGroup("members").where("uid", "==", uid).get({ source: "server" }).then((s) => s.docs),
      ]);
      const puzzles = Array.from(new Set((window.C2C_GAMES.GOLF || []).map((p) => p.id)
        .concat(Object.keys((stats.data() || {}).golf || {}), Object.keys(Store.stats().golf))));
      const boards = ["golfBoards/"].concat(joined.map((d) => d.ref.parent.parent.path + "/golf/"));
      // The rules only let go of a "removed" record together with the profile.
      const kept = joined.filter((d) => d.data().removed).map((d) => d.ref);

      await deleteRooms(uid);
      for (const cls of taught.docs) await deleteClass(cls);
      await deleteRefs(boards.flatMap((b) => puzzles.map((id) => db().doc(b + id + "/entries/" + uid))));
      await deleteRefs(joined.filter((d) => !d.data().removed).map((d) => d.ref));
      // The profile goes before the saved work. Without a profile, the rules stop
      // other computers that are still logged in from saving that work again.
      if (profile.exists) {
        const name = profile.data().username;
        await deleteRefs([profile.ref].concat(name ? [db().doc("usernames/" + name)] : [], kept));
      } else await deleteRefs(kept);
      await deleteRefs(await refsIn(db().collection("progress/" + uid + "/code")));
      await deleteRefs(await refsIn(db().collection("progress/" + uid + "/projects")));
      await deleteRefs([db().doc("progress/" + uid), db().doc("gameStats/" + uid)]);
      await withTimeout(user.delete());
    } catch (e) {
      throw fail("Your account isn't fully deleted yet. Check the internet, then try again to finish. If it keeps happening, email hello@commit2code.org.");
    } finally {
      deleting = false;
    }
    if (Store.uid === uid) Store.use(null);
    Store.clearAccount(uid);
    C2C.storage.remove(PENDING_KEY + uid);
  }

  // Someone under 13 who got as far as an account (only possible with Google).
  async function dropAccount() {
    const user = auth().currentUser;
    if (user) await user.delete().catch(() => auth().signOut());
  }

  // Writes the profile and claims the username together. Returns a problem to show, or "".
  async function createProfile(user, answers) {
    const profile = { kind: answers.kind, displayName: answers.displayName || answers.username, email: user.email, createdAt: NOW() };
    const batch = db().batch();
    if (answers.username) {
      const owner = await db().doc("usernames/" + answers.username).get();
      if (owner.exists && owner.data().uid === user.uid) return ""; // another tab just made this account
      if (owner.exists) return answers.username + " was just taken. Pick another username.";
      profile.username = answers.username;
      batch.set(db().doc("usernames/" + answers.username), { uid: user.uid });
    }
    batch.set(db().doc("users/" + user.uid), profile);
    await batch.commit();
    C2C.storage.remove(PENDING_KEY + user.uid);
    return "";
  }
  // For buttons pressed while the account is still being made.
  function whenReady() {
    return new Promise((resolve, reject) => {
      let waiting = true;
      const check = () => {
        if (!waiting || state.status === "loading") return;
        waiting = false;
        if (state.status === "ready") resolve();
        else reject(fail(state.message || "Your account isn't ready yet."));
      };
      C2C.on("cloud", check);
      check();
    });
  }
  async function finishProfile(answers) {
    rememberAnswers(state.user.uid, answers);
    await onUser(state.user);
  }

  async function changeUsername(name) {
    if (!usernameOk(name)) throw fail("Use 3 to 15 letters, numbers or _. No spaces.");
    if (name === state.profile.username) return;
    if (!(await usernameFree(name))) throw fail(name + " is taken. Try another one.");
    const uid = state.user.uid;
    const batch = db().batch();
    batch.update(db().doc("users/" + uid), { username: name });
    batch.set(db().doc("usernames/" + name), { uid: uid });
    if (state.profile.username) batch.delete(db().doc("usernames/" + state.profile.username));
    await batch.commit();
    setState({ profile: cacheProfile(uid, Object.assign({}, state.profile, { username: name })) });
    const golf = Store.stats().golf;
    await Promise.all(Object.keys(golf).map((id) => postGolf(id, golf[id])));
  }

  async function changeDisplayName(name) {
    const clean = cleanName(name);
    if (!clean) throw fail("Type a name first.");
    const uid = state.user.uid;
    await db().doc("users/" + uid).update({ displayName: clean });
    await Promise.all(state.classes.map((c) => db().doc("classes/" + c.id + "/members/" + uid).update({ displayName: clean, updatedAt: NOW() })));
    setState({ profile: cacheProfile(uid, Object.assign({}, state.profile, { displayName: clean })) });
  }
  const cleanName = (s) => String(s || "").replace(/\s+/g, " ").trim().slice(0, 40);

  // -------------------------------------------------- classes, student side
  async function loadClasses() {
    const uid = state.user.uid;
    const snap = await db().collectionGroup("members").where("uid", "==", uid).get();
    const ids = snap.docs.filter((d) => !d.data().removed).map((d) => d.ref.parent.parent.id);
    const classes = await Promise.all(ids.map((id) => db().doc("classes/" + id).get().catch(() => null)));
    if (!state.user || state.user.uid !== uid) return;
    setState({ classes: classes.filter((c) => c && c.exists).map((c) => ({ id: c.id, name: c.data().name, archived: c.data().archived })) });
  }

  const cleanCode = (s) => String(s || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  const classCodeOk = (s) => /^[A-HJKMNP-Z2-9]{6}$/.test(s);

  async function joinClass(rawCode, rawName) {
    const code = cleanCode(rawCode);
    const name = cleanName(rawName);
    if (!classCodeOk(code)) throw fail("Class codes have 6 letters and numbers. Check it with your teacher.");
    if (!name) throw fail("Type the name your teacher knows you by.");
    const uid = state.user.uid;
    const found = await db().doc("joinCodes/" + code).get();
    if (!found.exists) throw fail("No class uses the code " + code + ". Check it with your teacher.");
    const { classId, teacherUid } = found.data();
    if (teacherUid === uid) throw fail("That's your own class.");
    if (state.classes.some((c) => c.id === classId)) throw fail("You're already in that class.");
    try {
      await db().doc("classes/" + classId + "/members/" + uid).set({
        uid: uid, displayName: name, joinCode: code, joinedAt: NOW(), progress: Store.summary(), updatedAt: NOW(),
      });
    } catch (e) {
      if (e.code === "permission-denied") {
        const mine = await db().doc("classes/" + classId + "/members/" + uid).get().catch(() => null);
        if (mine && mine.exists && mine.data().removed) throw fail("Your teacher removed you from this class. Ask them to let you back in.");
        throw fail("That code doesn't work any more. Ask your teacher for the new one.");
      }
      throw e;
    }
    await loadClasses();
    if (name !== state.profile.displayName) await changeDisplayName(name).catch(() => {});
    const golf = Store.stats().golf;
    await Promise.all(Object.keys(golf).map((id) => postGolf(id, golf[id])));
  }

  async function leaveClass(classId) {
    const uid = state.user.uid;
    const golf = Store.stats().golf;
    // Take the scores off the class board too, while still allowed to.
    await Promise.all(Object.keys(golf).map((id) => db().doc("classes/" + classId + "/golf/" + id + "/entries/" + uid).delete().catch(() => {})));
    await db().doc("classes/" + classId + "/members/" + uid).delete();
    setState({ classes: state.classes.filter((c) => c.id !== classId) });
  }

  // -------------------------------------------------- classes, teacher side
  function newJoinCode() {
    const buf = new Uint8Array(24);
    window.crypto.getRandomValues(buf);
    // 248 is the largest multiple of 31 that fits, which keeps every letter equally likely.
    return Array.from(buf).filter((b) => b < 248).slice(0, 6).map((b) => CODE_CHARS[b % 31]).join("");
  }
  async function freeJoinCode() {
    for (let i = 0; i < 6; i++) {
      const code = newJoinCode();
      if (classCodeOk(code) && !(await db().doc("joinCodes/" + code).get()).exists) return code;
    }
    throw fail("Couldn't make a class code. Try again.");
  }

  const Teacher = {
    async list() {
      const snap = await db().collection("classes").where("teacherUid", "==", state.user.uid).get();
      return snap.docs.map((d) => Object.assign({ id: d.id }, d.data()))
        .sort((a, b) => (a.createdAt ? a.createdAt.toMillis() : Infinity) - (b.createdAt ? b.createdAt.toMillis() : Infinity));
    },
    async members(classId) {
      const snap = await db().collection("classes/" + classId + "/members").get();
      const all = snap.docs.map((d) => d.data()).sort((a, b) => a.displayName.localeCompare(b.displayName));
      return { students: all.filter((m) => !m.removed), removed: all.filter((m) => m.removed) };
    },
    async create(rawName) {
      const name = cleanName(rawName);
      if (!name) throw fail("Type a name for the class.");
      const code = await freeJoinCode();
      const ref = db().collection("classes").doc();
      const batch = db().batch();
      batch.set(ref, { name: name, teacherUid: state.user.uid, joinCode: code, createdAt: NOW(), archived: false });
      batch.set(db().doc("joinCodes/" + code), { classId: ref.id, teacherUid: state.user.uid });
      await batch.commit();
      return ref.id;
    },
    async newCode(cls) {
      const code = await freeJoinCode();
      const batch = db().batch();
      batch.update(db().doc("classes/" + cls.id), { joinCode: code });
      batch.set(db().doc("joinCodes/" + code), { classId: cls.id, teacherUid: state.user.uid });
      batch.delete(db().doc("joinCodes/" + cls.joinCode));
      await batch.commit();
      return code;
    },
    async rename(classId, rawName) {
      const name = cleanName(rawName);
      if (!name) throw fail("Type a name for the class.");
      await db().doc("classes/" + classId).update({ name: name });
    },
    archive: (classId, archived) => db().doc("classes/" + classId).update({ archived: archived }),
    async removeStudent(classId, uid) {
      await Promise.all((window.C2C_GAMES.GOLF || []).map((p) =>
        db().doc("classes/" + classId + "/golf/" + p.id + "/entries/" + uid).delete().catch(() => {})));
      // The record stays, marked as removed, so the class code won't let them back in.
      // Returns false if the published rules are older than this and can't do that yet.
      const ref = db().doc("classes/" + classId + "/members/" + uid);
      try {
        await ref.update({ removed: true, progress: {} });
        return true;
      } catch (e) {
        if (e.code !== "permission-denied") throw e;
        await ref.delete();
        return false;
      }
    },
    // The student has to type the class code again.
    letBackIn: (classId, uid) => db().doc("classes/" + classId + "/members/" + uid).delete(),
  };

  // ----------------------------------------------------------- leaderboards
  const golfPaths = (puzzleId) => ["golfBoards/" + puzzleId + "/entries"]
    .concat(state.classes.map((c) => "classes/" + c.id + "/golf/" + puzzleId + "/entries"));

  // Puts a best score on the site board and each class board.
  async function postGolf(puzzleId, chars) {
    if (state.status !== "ready" || state.blocked || !state.profile.username) return false;
    const entry = { username: state.profile.username, chars: chars, at: NOW() };
    const results = await Promise.all(golfPaths(puzzleId).map((path) =>
      withTimeout(db().doc(path + "/" + state.user.uid).set(entry)).then(() => true, () => false)));
    return results[0];
  }

  async function golfBoard(puzzleId, classId) {
    await anyUser();
    const path = classId ? "classes/" + classId + "/golf/" + puzzleId + "/entries" : "golfBoards/" + puzzleId + "/entries";
    const snap = await db().collection(path).orderBy("chars").limit(20).get();
    const me = auth().currentUser.uid;
    return snap.docs.map((d) => ({ username: d.data().username, chars: d.data().chars, at: d.data().at ? d.data().at.toMillis() : Date.now(), me: d.id === me }))
      .sort((a, b) => a.chars - b.chars || a.at - b.at);
  }

  // ------------------------------------------------------------- admin page
  // Only the owner's account gets answers here. The rules refuse everyone else.
  // Counting uses Firestore's REST address: this SDK version has no count().
  async function countDocs(collection, filters, parent) {
    const token = await auth().currentUser.getIdToken();
    const host = EMULATOR ? "http://127.0.0.1:8080" : "https://firestore.googleapis.com";
    const where = (filters || []).map(([field, op, value]) => ({
      fieldFilter: { field: { fieldPath: field }, op: op, value: value instanceof Date ? { timestampValue: value.toISOString() } : { stringValue: value } },
    }));
    const query = { from: [{ collectionId: collection }] };
    if (where.length) query.where = where.length === 1 ? where[0] : { compositeFilter: { op: "AND", filters: where } };
    const res = await fetch(host + "/v1/projects/" + FIREBASE_CONFIG.projectId + "/databases/(default)/documents" + (parent ? "/" + parent : "") + ":runAggregationQuery", {
      method: "POST",
      headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
      body: JSON.stringify({ structuredAggregationQuery: { structuredQuery: query, aggregations: [{ alias: "n", count: {} }] } }),
    });
    if (!res.ok) {
      const e = new Error("count failed");
      e.code = res.status === 403 ? "permission-denied" : "unavailable";
      throw e;
    }
    return Number((await res.json())[0].result.aggregateFields.n.integerValue);
  }

  const Admin = {
    count: countDocs,
    async find(rawEmail) {
      const email = String(rawEmail || "").trim().toLowerCase();
      const snap = await db().collection("users").where("email", "==", email).limit(1).get();
      if (snap.empty) return null;
      const uid = snap.docs[0].id;
      const user = Object.assign({ uid: uid }, snap.docs[0].data());
      const [blocked, taught, joined] = await Promise.all([
        db().doc("blocked/" + uid).get(),
        db().collection("classes").where("teacherUid", "==", uid).get(),
        db().collectionGroup("members").where("uid", "==", uid).get(),
      ]);
      const classes = await Promise.all(joined.docs.filter((d) => !d.data().removed).map((d) => d.ref.parent.parent.get()));
      user.blocked = blocked.exists;
      user.teaches = taught.docs.map((d) => d.data().name);
      user.joined = classes.filter((c) => c.exists).map((c) => c.data().name);
      user.lastActive = joined.docs.reduce((t, d) => Math.max(t, C2C.millis(d.data().updatedAt)), 0);
      return user;
    },
    // Both databases check their own list, so write to both.
    async setBlocked(uid, blocked) {
      const ref = window.firebase.database().ref("blocked/" + uid);
      if (blocked) {
        await db().doc("blocked/" + uid).set({ at: NOW() });
        await ref.set(true);
      } else {
        await ref.remove();
        await db().doc("blocked/" + uid).delete();
      }
    },
    // Takes a bad username off the account and off the site leaderboards.
    async clearUsername(user) {
      const batch = db().batch();
      batch.update(db().doc("users/" + user.uid), { username: REMOVE() });
      batch.delete(db().doc("usernames/" + user.username));
      (window.C2C_GAMES.GOLF || []).forEach((p) => batch.delete(db().doc("golfBoards/" + p.id + "/entries/" + user.uid)));
      await batch.commit();
    },
  };

  C2C.Cloud = {
    FEATURES, CONNECT_ERROR, state, connect, anyUser, friendly, flush,
    serverNow: () => Date.now() + serverOffset,
    serverOffset: () => serverOffset,
    signUp, logIn, googleSignIn, logOut, resetPassword, sendVerification, checkVerified,
    finishProfile, whenReady, dropAccount, deleteAccount, usesPassword, cleanUsername, usernameOk, usernameFree, changeUsername, changeDisplayName,
    joinClass, leaveClass, classCodeOk, cleanCode, Teacher, postGolf, golfBoard, Admin,
    retry: () => (auth().currentUser ? onUser(auth().currentUser) : Promise.resolve()),
  };

  // Someone who was signed in last time: load their account right away.
  if (C2C.storage.get(AUTH_KEY) || (link && link.code)) {
    connect().catch(() => setState({ status: state.profile ? "error" : "guest", message: CONNECT_ERROR }));
  }
})();
