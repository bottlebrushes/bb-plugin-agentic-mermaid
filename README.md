# Beautiful Diagrams for bb

Formerly Agentic Mermaid. Renders bb's Mermaid diagrams with [agentic-mermaid](https://github.com/adewale/agentic-mermaid), a maintained fork of beautiful-mermaid.

![Charts and data: pie, XY chart, quadrant, radar, sankey, treemap, packet](screenshots/gallery-charts.png)
![Live visuals from an openui block: a stats strip, rows with compact charts, a line chart and donut, and cards whose sliders, toggles and choices recompute their values](screenshots/gallery-live.png)
![Dragging a slider in an openui block: projected p95 and cache nodes recompute, and the note turns from within to over the target](screenshots/explore-openui.webp)
![Exploring a sankey: hover and click a stage or a flow to light up its connections](screenshots/explore-sankey.webp)
![Plans, boards and root causes: gantt, timeline, kanban, fishbone](screenshots/gallery-planning.png)
![Exploring a mindmap: click a branch to light it up, or the root to see everything it holds](screenshots/explore-mindmap.webp)
![Systems and structure: class, entity relationship, architecture, C4, block, mindmap](screenshots/gallery-structure.png)
![Flows and processes: flowchart, sequence, state, user journey, requirement](screenshots/gallery-flows.png)
![A flowchart in an agent's reply, in the framed view](screenshots/diagram.png)
![Exploring a flowchart: Server pinned with its neighbours lit and its connections listed](screenshots/explore.png)
![The source view](screenshots/source.png)

- **Chat replies:** each ```` ```mermaid ```` block in an assistant message renders in a frame (bb's code-fence plugin slot): a header with the diagram type, Diagram/Source toggle, Copy, SVG and PNG export and a full-screen view, over a dot-grid body. While a reply streams, and for diagrams agentic-mermaid can't draw, bb's own block shows instead.
- **Markdown file previews and Docs documents** (the `::docs` card and the Docs tab) render through the same renderer, with bb's own block chrome there: the source toggle, copy, and the pan/zoom dialog.

| Diagram | Renderer |
|---|---|
| flowchart, state, sequence, class, ER, gantt, pie, mindmap, timeline, journey, quadrant, xychart, architecture, radar, sankey, C4, requirement, block, packet, kanban, treemap, ishikawa (fishbone) | agentic-mermaid |
| gitGraph | bb's stock Mermaid (agentic-mermaid misplaces merges in a top-to-bottom git graph) |
| anything agentic-mermaid can't render (zenuml, …) or fails to parse | bb's stock Mermaid |

Kanban boards wrap their columns into rows that fit the chat column (`kanban.maxWidth`).

**Live visuals** (`openui/`): ```` ```openui ```` blocks hold [OpenUI Lang](https://www.openui.com/docs/openui-lang) programs, rendered as they stream by OpenUI's runtime (`@openuidev/react-lang`) with this plugin's own components — the split ChatGPT's Intelligent UI uses: the model composes, the app owns the look. The catalog (`openui/schema.ts`) has layouts (Stack, Card, Grid, Rows/Row), content (Heading, Text, Stat, Badge, Callout, Table, Progress), charts (LineChart with uncertainty bands and dashed baselines, BarChart, Donut, Sparkline; `compact` makes thumbnails for rows and small multiples), controls bound to `$variables` (Slider, Toggle, Choice) and Button, plus `@Format` for display numbers. Interactions run in the browser; `@ToAssistant` sends the reader's pick to the thread as their next message, and control positions survive scrolling. Colors come from bb's tokens (`--primary`, `--success`, `--warning`, `--destructive`, `--pr-merged`, `--attention` for series and tones). The runtime is a dynamic import, so bb fetches it only when a reply holds a block. Agents learn the language from the `openui` skill (`skills/openui/SKILL.md`), generated from the catalog by `npm run skill:openui`; thread instructions only describe what blocks can draw and point at it.

**Explorable** (`interactive.ts`): chat diagrams render in a shadow root, and every diagram with relations becomes explorable from agentic-mermaid's SVG semantics (`data-id` and `data-label` on nodes, `data-from`/`data-to` on relations and their labels). Hover or focus a node or relation to light it up with its neighbours; click to pin and list its connections under the diagram; Escape or a click on empty space clears it.

Colors come from bb's design tokens (`--foreground`, `--muted-foreground`, `--primary`, `--surface-recessed-solid`), so diagrams follow the active theme and switch between light and dark without re-rendering.

Every diagram is laid out top-to-bottom, because bb's chat column is narrow and scrolls vertically and a left-right diagram gets shrunk until unreadable. Before rendering, `flowchart`/`graph` headers and `direction` statements (subgraphs, state, class, ER) change `LR` to `TB` and `RL` to `BT`, and `gitGraph` gets `TB:`. The source view still shows what the agent wrote. Sequence, gantt, timeline, journey, and the other families have no direction setting and are unchanged.

## Install

```sh
cd bb-plugin-beautiful-diagrams
npm install
bb plugin install . --yes
```

After changing `openui/schema.ts`, run `npm run skill:openui` to regenerate the agents' guide.

Reload open bb windows afterwards. To turn it off, run `bb plugin disable beautiful-diagrams`; diagrams go back to bb's renderer on the next page load.

## How it works

Chat uses bb's `experimental_codeFenceRenderer` slot (`diagram-fence.tsx`). File previews and Docs have no plugin slot, so the plugin works through bb internals there:

- **Chat frame** (`diagram-fence.tsx`): renders the vertical layout through the same agentic-mermaid renderer. Export and full screen resolve bb's color tokens in the SVG so the file stands alone.
- **Renderer swap** (`mermaid-renderer.ts`): bb lazily imports one hashed Mermaid module (`/assets/mermaid.core-<hash>.js`) and calls its `render(id, source)` for each diagram. The content script finds that URL in bb's bundle, imports the same module (ES modules are singletons per URL), and replaces `render`. Unwanted or failed renders call the original.
- **Pre-load diagrams** (`stock-diagrams.ts`): on a page load bb draws visible diagrams before plugin bundles arrive, and caches them per page. A `MutationObserver` finds those stock SVGs, reads the block's Mermaid source from its React state, and swaps in the agentic-mermaid SVG through the block's own state setter.
- **Docs** (`docs-diagrams.ts`): Docs is a Tiptap editor inside the builtin Docs plugin and does not use bb's chat Markdown. Tiptap exposes each editor on its root element, so the plugin installs a ProseMirror node view for `mermaid` code blocks in Docs editors. A node view only changes the display: the document, and the Markdown Docs autosaves, keeps the Mermaid source. The block shows the diagram; clicking it (or moving the cursor into it) in an editable document shows the source above a live preview. Other code blocks keep Docs' rendering.
- **Lazy renderer** (`server.ts`, `renderer-route.ts`): bb's plugin bundler inlines dynamic imports, which would add about 2.5 MB to every bb page load. Instead the backend serves agentic-mermaid's code-split browser build from `/api/v1/plugins/agentic-mermaid/http/agentic-mermaid/<version>/`, and the browser downloads only the diagram families a conversation uses.
- **Isolation**: agentic-mermaid's SVG `<style>` rules are unscoped and would restyle every SVG in bb, so each rule is prefixed with the diagram's id. Marker and def ids are namespaced per diagram. Rendering runs in agentic-mermaid's `strict` security mode (no external fetches; labels are escaped).

Because it depends on bb internals, a bb update can break it. If the Mermaid module can't be found, or the React state doesn't have the expected shape, the plugin does nothing and bb's stock renderer stays in place. If a Docs editor stops exposing its Tiptap instance, Docs goes back to showing Mermaid as code. `gallery.md` contains one diagram of every type; open it in bb's file preview to check rendering after an upgrade.

## Known gaps

- Pie charts use agentic-mermaid's fixed blue palette instead of the theme accent.
- `crit` gantt tasks draw in the foreground color rather than a warning color.
- In dark themes, bb's stock git graph draws black branch lines.

## Development

```sh
npm run typecheck
bb plugin build && bb plugin reload beautiful-diagrams
```
