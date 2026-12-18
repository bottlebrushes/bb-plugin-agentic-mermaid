## Diagrams that look designed

Every ```` ```mermaid ```` block in an agent's reply opens in a clean frame: the diagram drawn by [agentic-mermaid](https://github.com/adewale/agentic-mermaid) on a quiet dot grid, with outlined boxes, participants and groups, and edges that route around nodes at right angles.

- **Diagram / Source** — flip to the Mermaid source, syntax-highlighted.
- **Copy** — the source, ready to paste.
- **SVG / PNG** — export the diagram exactly as you see it, colors included.
- **Full screen** — open it large.

## Explore any diagram

Hover or tab to a box and it lights up with everything it connects to while the rest dims. Click it to pin that view and list its connections under the diagram, labels included. It works for flowcharts, sequences, state machines, class and entity diagrams, architecture, C4, block, requirement, mindmap, sankey and fishbone diagrams, from the diagram itself: nothing extra for the agent to write.

## Live visuals, in your theme

Agents can also compose a live interface right in the reply, the way ChatGPT's Intelligent UI does: a strip of stats, a list where each item gets its own small chart, line charts with uncertainty bands and dashed targets, bars, donuts and sparklines, and sliders, toggles and choices that recompute the numbers and charts as you move them. Buttons send your pick back to the agent as your next message.

It is built on the open [OpenUI](https://www.openui.com) language: the agent writes a short OpenUI program, and Beautiful Diagrams draws every part with its own components in your theme's colors. It renders as the reply streams, works offline, and loads only when a reply uses it.

## 22 diagram types

- **Charts and data:** pie, XY chart, quadrant, radar, sankey, treemap, packet.
- **Plans, boards and root causes:** gantt, timeline, kanban, fishbone (Ishikawa).
- **Systems and structure:** class, entity relationship, architecture, C4, block, mindmap.
- **Flows and processes:** flowchart, sequence, state, user journey, requirement.

Git graphs and diagrams with syntax errors keep bb's own renderer, so nothing goes blank.

## Agents draw without being asked

With **Ask agents to draw diagrams** on (the default), agents answer flows, request paths, state machines, data models, funnels and incident causes with a diagram instead of a numbered list, and reach for a live visual when the reader would want to compare or vary numbers. Turn it off in the plugin's settings.

## Made for the chat column

Left-to-right diagrams are laid out top-to-bottom, so a wide flowchart stays readable in bb's narrow, vertically scrolling chat instead of shrinking to a sliver. Kanban boards wrap their columns into rows, and C4 diagrams place two shapes per row. The source keeps what the agent wrote.

## Follows your theme

Colors come from your active bb theme's text, accent and surface colors, and switch with light and dark mode.

## Everywhere you see Mermaid

The same renderer draws diagrams in Markdown file previews and in Docs documents. In Docs, click a diagram to edit its source with a live preview.

## Requirements

- bb 0.52 or later. No account, API key or external service; rendering makes no network requests and escapes labels.
- File previews and Docs rely on bb internals; if a bb release changes them, those surfaces fall back to bb's own renderer. Chat uses bb's plugin API.
- Pie charts use agentic-mermaid's own palette rather than your theme's accent.
