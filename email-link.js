// Links in our emails. Runs before the rest of the site, so someone who clicks
// the link to verify their email lands on their dashboard, not a waiting screen.
// cloud.js does the verifying while the dashboard is already open.
(function () {
  "use strict";

  const C2C = window.C2C;
  const FIREBASE_PAGE = "https://commit2code-games.firebaseapp.com/__/auth/action";
  const params = new URLSearchParams(location.search);
  const mode = params.get("mode");
  const code = params.get("oobCode");

  // Firebase sends every kind of email link to one address. Firebase's own page
  // still handles the others, such as picking a new password.
  if (code && mode !== "verifyEmail") {
    document.documentElement.hidden = true;
    location.replace(FIREBASE_PAGE + location.search);
    return;
  }
  // ?verified means Firebase's own page already verified the email.
  if (!code && !params.has("verified")) return;

  const uid = C2C.storage.get("c2c-auth");
  const answers = uid ? C2C.storage.json("c2c-pending-" + uid) : null;
  C2C.emailLink = { code: code, uid: uid, answers: answers };

  // Take the used link out of the address, so a refresh doesn't try it again.
  ["mode", "oobCode", "apiKey", "lang", "continueUrl", "tenantId", "verified"].forEach((k) => params.delete(k));
  const rest = params.toString();
  const page = !answers ? "#login" : answers.kind === "teacher" ? "#classes" : "#dashboard";
  history.replaceState(null, "", location.pathname + (rest ? "?" + rest : "") + page);
})();
