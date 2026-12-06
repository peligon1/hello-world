// Entry point for wrangler.deploy.toml: serves the page, map and photo from the
// Worker itself instead of Workers Assets, then hands /ws and /bridge to index.js.
import worker, { Hub } from "./index.js";
import html from "../public/index.html";
import map from "../public/map.json";
import photo from "../public/house.jpg";

export { Hub };

export default {
  fetch(req, env, ctx) {
    const { pathname } = new URL(req.url);
    if (pathname === "/" || pathname === "/index.html")
      return new Response(html, { headers: { "content-type": "text/html; charset=utf-8" } });
    if (pathname === "/map.json")
      return Response.json(map, { headers: { "cache-control": "no-cache" } });
    if (pathname === "/house.jpg")
      return new Response(photo, { headers: { "content-type": "image/jpeg", "cache-control": "no-cache" } });
    if (pathname === "/ws" || pathname === "/bridge") return worker.fetch(req, env, ctx);
    return new Response("not found", { status: 404 });
  },
};
