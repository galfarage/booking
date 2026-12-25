// התראה אוטומטית לגל: בכל ערב, תורים של מחר שמגיעים אליו הביתה.
// פועל ב-Vercel Cron. ההתראה כוללת שעות בלבד, בלי שמות ופרטים אישיים.
var API_KEY = "AIzaSyAPJHtbS9WHzD9TPw1y4AOd09WSKv7YObo";
var PROJECT = "galfarage";
var ADMIN_EMAIL = "galhg52@gmail.com";
var NTFY = "https://ntfy.sh/galfarage-5ab5a306c4d3adc4";

module.exports = async function (req, res) {
  try {
    var secret = process.env.CRON_SECRET || "";
    var auth = (req.headers && req.headers.authorization) || "";
    var key = (req.query && req.query.key) || "";
    if (!secret || (auth !== "Bearer " + secret && key !== secret)) {
      res.status(401).send("unauthorized");
      return;
    }
    var pass = process.env.ADMIN_PASSWORD || "";
    if (!pass) { res.status(500).send("missing ADMIN_PASSWORD"); return; }
    var test = !!(req.query && req.query.test);

    var tomorrow = new Date(Date.now() + 24 * 3600 * 1000).toLocaleDateString("en-CA", { timeZone: "Asia/Jerusalem" });

    var lr = await fetch("https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=" + API_KEY, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: ADMIN_EMAIL, password: pass, returnSecureToken: true })
    });
    var lj = await lr.json();
    if (!lj.idToken) { res.status(500).send("login failed: " + ((lj && lj.error && lj.error.message) || "unknown") + " (password length " + pass.length + ")"); return; }

    var qr = await fetch("https://firestore.googleapis.com/v1/projects/" + PROJECT + "/databases/(default)/documents:runQuery", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + lj.idToken },
      body: JSON.stringify({
        structuredQuery: {
          from: [{ collectionId: "appts" }],
          where: { fieldFilter: { field: { fieldPath: "date" }, op: "EQUAL", value: { stringValue: tomorrow } } }
        }
      })
    });
    var rows = await qr.json();
    if (!Array.isArray(rows)) { res.status(500).send("query failed"); return; }

    var list = rows.filter(function (r) { return r.document; }).map(function (r) {
      var f = r.document.fields || {};
      function v(k) { return f[k] && f[k].stringValue ? f[k].stringValue : ""; }
      return { time: v("time"), where: v("where"), status: v("status") };
    }).filter(function (a) { return a.where === "home" && a.status !== "cancelled"; })
      .sort(function (a, b) { return a.time < b.time ? -1 : 1; });

    if (!list.length && !test) { res.status(200).send("no home appointments tomorrow"); return; }

    var pend = list.filter(function (a) { return a.status === "pending"; }).length;
    var msg = list.length
      ? "🏠 מחר באים אליך: " + list.length + (list.length === 1 ? " תור" : " תורים") + ". שעות: " + list.map(function (a) { return a.time; }).join(", ") + (pend ? " (" + pend + " עדיין ממתינים לאישור)" : "")
      : "בדיקה: אין מחר תורים אצלך בבית. ההתראה האוטומטית עובדת.";
    await fetch(NTFY, { method: "POST", body: msg });
    res.status(200).send("sent: " + msg);
  } catch (e) {
    res.status(500).send("error");
  }
};
