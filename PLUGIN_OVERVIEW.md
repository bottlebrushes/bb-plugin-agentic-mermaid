## Diagrams that look designed

Every ```` ```mermaid ```` block in an agent's reply opens in a clean frame: the diagram drawn by [agentic-mermaid](https://github.com/adewale/agentic-mermaid) on a quiet dot grid, with outlined boxes, participants and groups, and edges that route around nodes at right angles.

- **Diagram / Source** — flip to the Mermaid source, syntax-highlighted.
- **Copy** — the source, ready to paste.
- **SVG / PNG** — export the diagram exactly as you see it, colors included.
- **Full screen** — open it large.

## Made for the chat column

Left-to-right diagrams are laid out top-to-bottom, so a wide flowchart stays readable in bb's narrow, vertically scrolling chat instead of shrinking to a sliver. The source keeps what the agent wrote.

## Follows your theme

Colors come from your active bb theme's text, accent and surface colors, and switch with light and dark mode.

## Everywhere you see Mermaid

The same renderer draws diagrams in Markdown file previews and in Docs documents. In Docs, click a diagram to edit its source with a live preview.

## Diagram types

Flowchart, state, sequence, class, entity relationship, gantt, pie, mindmap, timeline, user journey, quadrant, XY chart, architecture and radar. Git graphs, other types (sankey, block, kanban, …) and diagrams with syntax errors keep bb's own renderer, so nothing goes blank.

## Requirements

- bb 0.52 or later. No account, API key or external service; rendering makes no network requests and escapes labels.
- File previews and Docs rely on bb internals; if a bb release changes them, those surfaces fall back to bb's own renderer. Chat uses bb's plugin API.
- Pie charts use agentic-mermaid's own palette rather than your theme's accent.
