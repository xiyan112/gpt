import express from "express";

const app = express();
app.use(express.json({ limit: "1mb" }));

const PORT = process.env.PORT || 3000;
const INGEST_TOKEN = process.env.INGEST_TOKEN || "";

let latestRecord = null;

app.post("/api/ingest", (req, res) => {
  if (INGEST_TOKEN) {
    const auth = req.headers.authorization || "";
    const expected = `Bearer ${INGEST_TOKEN}`;
    if (auth !== expected) {
      return res.status(401).json({ ok: false, error: "Unauthorized" });
    }
  }

  latestRecord = {
    ...req.body,
    receivedAt: new Date().toISOString(),
    clientIp: req.ip
  };

  return res.json({ ok: true });
});

app.get("/api/latest", (_req, res) => {
  res.json({ ok: true, latest: latestRecord });
});

app.get("/", (_req, res) => {
  res.type("html").send(`
<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <title>Scraper Data Viewer</title>
  <style>
    body { font-family: sans-serif; margin: 20px; }
    pre { background: #f4f4f4; padding: 12px; border-radius: 8px; }
    button { margin-bottom: 8px; }
  </style>
</head>
<body>
  <h2>最新抓取数据</h2>
  <button onclick="loadData()">刷新</button>
  <pre id="data">Loading...</pre>
  <script>
    async function loadData() {
      const res = await fetch('/api/latest');
      const json = await res.json();
      document.getElementById('data').textContent = JSON.stringify(json, null, 2);
    }
    loadData();
    setInterval(loadData, 10000);
  </script>
</body>
</html>
  `);
});

app.listen(PORT, () => {
  console.log(`Receiver server running on http://localhost:${PORT}`);
});
