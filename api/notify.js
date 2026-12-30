// ממשק התראה לגל: האתר שולח לכאן (POST בלבד), והשרת מעביר ל-ntfy
var NTFY = "https://ntfy.sh/galfarage-5ab5a306c4d3adc4";
var OK = ["🔔", "⭐", "🔄", "❌", "📋"];
module.exports = async function (req, res) {
  try {
    if (req.method !== "POST") { res.status(405).send("POST only"); return; }
    var m = typeof req.body === "string" ? req.body : (req.body && req.body.m) || "";
    m = String(m).slice(0, 300);
    if (!OK.some(function (e) { return m.indexOf(e) === 0; })) { res.status(400).send("bad"); return; }
    var r = await fetch(NTFY, {
      method: "POST",
      headers: { "Content-Type": "text/plain; charset=utf-8", "Priority": "4" },
      body: m
    });
    if (!r.ok) { res.status(502).send("ntfy " + r.status); return; }
    res.status(200).send("ok");
  } catch (e) {
    res.status(500).send("error");
  }
};
