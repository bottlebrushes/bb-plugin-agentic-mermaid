import { createRequire as __createRequire } from "node:module";
import { dirname as __pathDirname } from "node:path";
import { fileURLToPath as __fileURLToPath } from "node:url";
const require = __createRequire(import.meta.url);
var __filename = __fileURLToPath(import.meta.url);
var __dirname = __pathDirname(__filename);
var b=Object.defineProperty;var c=(e,r)=>b(e,"name",{value:r,configurable:!0});import{readdirSync as h}from"node:fs";import{readFile as g}from"node:fs/promises";import{createRequire as v}from"node:module";import{dirname as y,join as u,relative as k,sep as f}from"node:path";var o=`# Diagrams in bb

bb draws \`\`\`mermaid fences in your reply as diagrams the reader can expand, view as source, copy and export. A picture shows structure faster than a numbered list, so draw one without being asked whenever your answer explains:

- messages or calls between parties over time (auth handshakes, request paths, webhooks, protocols): sequenceDiagram
- steps with branches, retries or a pipeline (CI/CD, data flow, decision logic): flowchart
- a lifecycle or modes (order status, connection states): stateDiagram-v2
- how parts of a system connect (services, queues, stores): flowchart
- a data model: erDiagram or classDiagram; branch history: gitGraph
- quantities flowing between stages (funnels, budgets, traffic): sankey-beta
- causes of a problem or incident: ishikawa; work by status: kanban; a system's people, containers and dependencies: C4Container

Rules:
- One diagram per idea, at most about 12 nodes or messages, short labels. Put it where the explanation starts.
- Prose adds what the diagram can't show (parameters, reasons, caveats); don't restate each arrow.
- Skip it for three or fewer linear steps, or anything one sentence says.
- Plain \`\`\`mermaid source only: no %%{init}%% theme directives or style/classDef colors; bb applies the theme.

# Live visuals in bb

Composed visuals, or a figure the reader would want to vary? A \`\`\`openui fence: bb renders native components in the reader's theme as the reply streams \u2014 layouts (stacks, cards, grids, rows with a small chart beside each item), stats, badges, callouts, tables, progress bars, line charts (bands, dashed baselines), bar, donut and sparkline charts, sliders, toggles and choices bound to variables that recompute text, stats and charts live as the reader moves them, and buttons that send the reader's pick back as their next message. Read the openui skill for its language before writing one. Prefer it to a hand-written HTML page (an \`\`\`interactive fence or similar) whenever these components cover what the reader needs: it streams, matches the theme and stays consistent. Structure and flows stay in mermaid.
`;var l="0.5.6";var a=`/agentic-mermaid/${l}`;async function w(e){(await e.settings.define({teachAgents:{type:"boolean",label:"Ask agents to draw diagrams",description:"Add a short guide to every thread's instructions asking agents to answer flows, sequences, state machines and architectures with a Mermaid diagram, and to use live openui visuals where numbers are worth comparing or varying. Applies when a thread's agent session next starts.",default:!0}}).get()).teachAgents&&e.agents.contributeInstructions(()=>o);let m=v(import.meta.url).resolve("agentic-mermaid/package.json"),s=u(y(m),"dist","browser-lazy"),n=h(s,{recursive:!0,encoding:"utf8"}).filter(t=>t.endsWith(".js"));for(let t of n){let i=u(s,t),d=`${a}/${k(s,i).split(f).join("/")}`;e.http.route("GET",d,async()=>new Response(await g(i),{headers:{"content-type":"text/javascript; charset=utf-8","cache-control":"public, max-age=31536000, immutable"}}))}e.log.info(`serving agentic-mermaid browser build: ${n.length} files at ${a}`)}c(w,"plugin");export{w as default};
//# sourceMappingURL=server.js.map
