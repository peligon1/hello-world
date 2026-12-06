// Routes /ws (viewers) and /bridge (Home Assistant add-on) to one Durable Object.
export default {
  fetch(req, env) {
    return env.HUB.get(env.HUB.idFromName("main")).fetch(req);
  },
};

export class Hub {
  constructor(ctx, env) { this.ctx = ctx; this.env = env; }

  async fetch(req) {
    if (req.headers.get("Upgrade") !== "websocket") return new Response("websocket only", { status: 426 });
    const isBridge = new URL(req.url).pathname === "/bridge";
    if (isBridge && req.headers.get("Authorization") !== `Bearer ${this.env.BRIDGE_TOKEN}`)
      return new Response("unauthorized", { status: 401 });

    const [client, server] = Object.values(new WebSocketPair());
    if (isBridge) for (const w of this.ctx.getWebSockets("bridge")) try { w.close(1000, "replaced"); } catch {}
    this.ctx.acceptWebSocket(server, [isBridge ? "bridge" : "viewer"]);
    this.notify();
    return new Response(null, { status: 101, webSocket: client });
  }

  // Tell the bridge how many viewers are watching so it only streams when needed.
  notify(closing) {
    const n = this.ctx.getWebSockets("viewer").filter(w => w !== closing && w.readyState === 1).length;
    for (const b of this.ctx.getWebSockets("bridge")) try { b.send(JSON.stringify({ viewers: n })); } catch {}
  }

  webSocketMessage(ws, msg) {
    if (!this.ctx.getTags(ws).includes("bridge")) return; // viewers are read-only
    for (const v of this.ctx.getWebSockets("viewer")) try { v.send(msg); } catch {}
  }
  webSocketClose(ws) { try { ws.close(); } catch {} this.notify(ws); }
  webSocketError(ws) { this.notify(ws); }
}
