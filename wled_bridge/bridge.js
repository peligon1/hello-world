const WebSocket = require("ws");
const o = require("/data/options.json");
const gap = 1000 / (o.fps || 20);
let hub, wled, viewers = 0, last = 0;
let presets = {};

// Preset names live on the WLED's HTTP side; refresh them when viewers arrive.
async function loadNames() {
  try {
    const get = path => fetch(`http://${o.wled_host}${path}`, { signal: AbortSignal.timeout(5000) }).then(r => r.json());
    presets = await get("/presets.json");
  } catch (e) { console.log("names fetch failed:", e.message); }
}

// Show the active preset's name only; blank when no preset is active.
function sceneName(s) {
  return (s.ps > 0 && presets[s.ps] && presets[s.ps].n) || "";
}

const wledSend = obj => wled && wled.readyState === 1 && wled.send(JSON.stringify(obj));
// Stream pixels only while someone is watching; ask for fresh state on every change.
const apply = () => { wledSend({ lv: viewers > 0 }); if (viewers > 0) wledSend({ v: true }); };
const refresh = () => viewers > 0 ? loadNames().then(apply) : apply();

function connectWled() {
  wled = new WebSocket(`ws://${o.wled_host}/ws`);
  wled.on("open", () => { console.log("WLED connected"); refresh(); });
  wled.on("message", (d, bin) => {
    if (!hub || hub.readyState !== 1) return;
    if (bin) { const t = Date.now(); if (t - last < gap) return; last = t; }
    else {
      try { const j = JSON.parse(d.toString()); if (j.state) hub.send(JSON.stringify({ scene: sceneName(j.state) })); } catch {}
    }
    hub.send(bin ? d : d.toString(), { binary: bin });
  });
  wled.on("error", e => console.log("WLED error:", e.message));
  wled.on("close", () => setTimeout(connectWled, 3000));
}

function connectHub() {
  hub = new WebSocket(o.worker_url, { headers: { Authorization: "Bearer " + o.token } });
  hub.on("open", () => console.log("Worker connected"));
  hub.on("message", d => { try { viewers = JSON.parse(d).viewers ?? viewers; refresh(); } catch {} });
  hub.on("error", e => console.log("Worker error:", e.message));
  hub.on("close", () => { viewers = 0; apply(); setTimeout(connectHub, 3000); });
}

connectWled(); connectHub();
setInterval(() => hub && hub.readyState === 1 && hub.ping(), 30000);
