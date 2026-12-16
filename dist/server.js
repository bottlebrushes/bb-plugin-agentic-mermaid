import { createRequire as __createRequire } from "node:module";
import { dirname as __pathDirname } from "node:path";
import { fileURLToPath as __fileURLToPath } from "node:url";
const require = __createRequire(import.meta.url);
var __filename = __fileURLToPath(import.meta.url);
var __dirname = __pathDirname(__filename);
var p=Object.defineProperty;var c=(e,t)=>p(e,"name",{value:t,configurable:!0});import{readdirSync as b}from"node:fs";import{readFile as m}from"node:fs/promises";import{createRequire as g}from"node:module";import{dirname as h,join as o,relative as y,sep as k}from"node:path";var l="0.4.1";var a=`/agentic-mermaid/${l}`;function v(e){let t=g(import.meta.url).resolve("agentic-mermaid/package.json"),s=o(h(t),"dist","browser-lazy"),i=b(s,{recursive:!0,encoding:"utf8"}).filter(r=>r.endsWith(".js"));for(let r of i){let n=o(s,r),u=`${a}/${y(s,n).split(k).join("/")}`;e.http.route("GET",u,async()=>new Response(await m(n),{headers:{"content-type":"text/javascript; charset=utf-8","cache-control":"public, max-age=31536000, immutable"}}))}e.log.info(`serving agentic-mermaid browser build: ${i.length} files at ${a}`)}c(v,"plugin");export{v as default};
//# sourceMappingURL=server.js.map
