import { turn } from "./rooms";
import version from "../VERSION?raw";

const sources=import.meta.glob("../release/*/PuppyBluff-*.html",{query:"?raw",import:"default",eager:true}) as unknown as Record<string,string>;
const latest=version.trim();
const editions=new Map(Object.entries(sources).map(([path,html])=>{
  const v=path.split("/").at(-2)!;
  return [v,v==="v1.0"?html:html.replace('name="match" content="internet"','name="match" content="cloud"')];
}));

import handler from "vinext/server/fetch-handler";
import { runWithConnectorBinding } from "../lib/connector-context";
import type { ConnectorBinding } from "../lib/connector-contract.mjs";

const worker = {
  fetch(request: Request, env: Cloudflare.Env, ctx: ExecutionContext<{ CONNECTORS?: ConnectorBinding }>) {
    const url=new URL(request.url);
    const path=url.pathname;
    const route=/^\/(v[0-9]+(?:\.[0-9]+){1,2})(?:\/(index\.html|turn)?)?$/.exec(path);
    if(route?.[2]==="turn" && editions.has(route[1]) && route[1]!=="v1.0"){
      return turn(request,env.DB,ctx,route[1]);
    }
    const name=route?.[1]??latest;
    if((path==="/"||path==="/index.html"||route)&&editions.has(name)){
      if(request.method!=="GET"&&request.method!=="HEAD")return new Response(null,{status:405});
      if(path!=="/"+name+"/")return new Response(null,{status:302,headers:{location:"/"+name+"/"+url.search,"cache-control":"no-store"}});
      return new Response(request.method==="HEAD"?null:editions.get(name),{headers:{
        "content-type":"text/html; charset=utf-8","cache-control":"no-cache","referrer-policy":"no-referrer",
        "x-content-type-options":"nosniff","permissions-policy":"camera=(), microphone=(), geolocation=()"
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
