import { checkBurst } from "./limits";
import { turn } from "./rooms";
import version from "../../release/VERSION?raw";
import editions from "../../release/versions.json";
import game from "./generated/current.html?raw";

import handler from "vinext/server/fetch-handler";
import { runWithConnectorBinding } from "../lib/connector-context";
import type { ConnectorBinding } from "../lib/connector-contract.mjs";

const latest = version.trim();
const entry = "/" + latest + "/";

const worker = {
  fetch(request: Request, env: Cloudflare.Env, ctx: ExecutionContext<{ CONNECTORS?: ConnectorBinding }>) {
    const url = new URL(request.url);
    const path = url.pathname;
    const route = /^\/(v[0-9]+(?:\.[0-9]+){1,2})(?:\/(index\.html|turn)?)?$/.exec(path);
    const known = route && (route[1] === latest || Object.hasOwn(editions, route[1]));
    const busy = checkBurst(request, known && route[2] === "turn" ? "turn" : "page");
    if (busy) return busy;
    if (known && route[2] === "turn") {
      if (route[1] !== latest) {
        return Response.json({error: "游戏已更新，请刷新页面后重新开房"}, {
          headers: {"cache-control": "no-store"}
        });
      }
      return turn(request, env.DB, latest, env.PUPPY_RATE_KEY);
    }
    if (known || path === "/" || path === "/index.html" || path === "/default-v1.0.html") {
      if (request.method !== "GET" && request.method !== "HEAD") {
        return new Response(null, {status: 405, headers: {allow: "GET, HEAD"}});
      }
      if (path !== entry) {
        return new Response(null, {status: 302, headers: {
          location: entry + url.search, "cache-control": "no-store"
        }});
      }
      return new Response(request.method === "HEAD" ? null : game, {headers: {
        "content-type": "text/html; charset=utf-8", "cache-control": "no-cache",
        "referrer-policy": "no-referrer", "x-content-type-options": "nosniff",
        "permissions-policy": "camera=(), microphone=(), geolocation=()"
      }});
    }
    let binding = ctx.props?.CONNECTORS;
    // Local preview emulates the same request-scoped capability. This branch and
    // the auxiliary service binding are absent from production builds.
    if (import.meta.env.DEV && !binding && env.CONNECTORS) {
      const preview = env.CONNECTORS;
      const expiresAt = Date.now() + 60_000;
      binding = {
        async getContext() {
          if (Date.now() >= expiresAt) return { status: "request_context_expired" };
          return preview.getContext?.() ?? { status: "binding_unavailable" };
        },
        async invoke(connectorId, actionName, args) {
          if (Date.now() >= expiresAt) {
            return { status: "request_context_expired", message: "This request has expired. Please try again." };
          }
          return preview.invoke(connectorId, actionName, args);
        },
      };
    }
    return runWithConnectorBinding(binding, () => handler.fetch(request, env, ctx));
  },
};

export default worker;
