// Appended to thread instructions (server.ts). Agents treat a lone "use mermaid
// for flows" hint as optional and fall back to numbered lists, so this names the
// situations that call for a diagram and asks for one unprompted.
export const AGENT_INSTRUCTIONS = `# Diagrams in bb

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

Composed visuals, or a figure the reader would want to vary? A \`\`\`openui fence: bb renders native components in the reader's theme as the reply streams — layouts (stacks, cards, grids, rows with a small chart beside each item), stats, badges, callouts, tables, progress bars, line charts (bands, dashed baselines), bar, donut and sparkline charts, sliders, toggles and choices bound to variables that recompute text, stats and charts live as the reader moves them, and buttons that send the reader's pick back as their next message. Read the openui skill for its language before writing one. Prefer it to a hand-written HTML page (an \`\`\`interactive fence or similar) whenever these components cover what the reader needs: it streams, matches the theme and stays consistent. Structure and flows stay in mermaid.
`;
