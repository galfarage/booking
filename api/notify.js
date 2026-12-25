// ממשק התראה לגל: האתר שולח לכאן, והשרת מעביר ל-ntfy (אמין יותר מדפדפן הלקוחה)
var NTFY = "https://ntfy.sh/galfarage-5ab5a306c4d3adc4";
module.exports = async function (req, res) {
  try {
    var m = "";
    if (req.method === "POST") {
      m = typeof req.body === "string" ? req.body : (req.body && req.body.m) || "";
    } else {
      m = (req.query && req.query.m) || "";
    }
    m = String(m).slice(0, 300);
    if (!m) { res.status(400).send("empty"); return; }
    var r = await fetch(NTFY, {
      method: "POST",
      headers: { "Content-Type": "text/plain; charset=utf-8" },
      body: m
    });
    if (!r.ok) { res.status(502).send("ntfy " + r.status); return; }
    res.status(200).send("ok");
  } catch (e) {
    res.status(500).send("error");
  }
};
