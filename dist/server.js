import { createRequire as __createRequire } from "node:module";
import { dirname as __pathDirname } from "node:path";
import { fileURLToPath as __fileURLToPath } from "node:url";
const require = __createRequire(import.meta.url);
var __filename = __fileURLToPath(import.meta.url);
var __dirname = __pathDirname(__filename);
var m=Object.defineProperty;var c=(e,a)=>m(e,"name",{value:a,configurable:!0});import{readdirSync as h}from"node:fs";import{readFile as g}from"node:fs/promises";import{createRequire as y}from"node:module";import{dirname as k,join as u,relative as f,sep as v}from"node:path";var o=`# Diagrams in bb

bb draws \`\`\`mermaid fences in your reply as diagrams the reader can expand, view as source, copy and export. A picture shows structure faster than a numbered list, so draw one without being asked whenever your answer explains:

- messages or calls between parties over time (auth handshakes, request paths, webhooks, protocols): sequenceDiagram
- steps with branches, retries or a pipeline (CI/CD, data flow, decision logic): flowchart
- a lifecycle or modes (order status, connection states): stateDiagram-v2
- how parts of a system connect (services, queues, stores): flowchart
- a data model: erDiagram or classDiagram; branch history: gitGraph

Rules:
- One diagram per idea, at most about 12 nodes or messages, short labels. Put it where the explanation starts.
- Prose adds what the diagram can't show (parameters, reasons, caveats); don't restate each arrow.
- Skip it for three or fewer linear steps, or anything one sentence says.
- Plain \`\`\`mermaid source only: no %%{init}%% theme directives or style/classDef colors; bb applies the theme.
`;var l="0.4.1";var r=`/agentic-mermaid/${l}`;async function w(e){(await e.settings.define({teachAgents:{type:"boolean",label:"Ask agents to draw diagrams",description:"Add a short guide to every thread's instructions asking agents to answer flows, sequences, state machines and architectures with a Mermaid diagram. Applies when a thread's agent session next starts.",default:!0}}).get()).teachAgents&&e.agents.contributeInstructions(()=>o);let p=y(import.meta.url).resolve("agentic-mermaid/package.json"),t=u(k(p),"dist","browser-lazy"),i=h(t,{recursive:!0,encoding:"utf8"}).filter(s=>s.endsWith(".js"));for(let s of i){let n=u(t,s),d=`${r}/${f(t,n).split(v).join("/")}`;e.http.route("GET",d,async()=>new Response(await g(n),{headers:{"content-type":"text/javascript; charset=utf-8","cache-control":"public, max-age=31536000, immutable"}}))}e.log.info(`serving agentic-mermaid browser build: ${i.length} files at ${r}`)}c(w,"plugin");export{w as default};
//# sourceMappingURL=server.js.map
