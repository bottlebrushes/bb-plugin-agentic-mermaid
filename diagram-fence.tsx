// The chat frame for ```mermaid blocks in assistant replies (bb's code-fence slot).
// Tern-style: a header naming the diagram type with Diagram/Source, Copy, Export
// and full-screen controls, over a dot-grid body. The diagram is agentic-mermaid's,
// laid out top-to-bottom; gitGraph, families it can't draw and parse errors
// show bb's own block, whose renderer this plugin also upgrades.
import { useEffect, useMemo, useRef, useState } from "react";
import {
  experimental_ImageLightbox as ImageLightbox,
  experimental_SourceCode as SourceCode,
  type ExperimentalCodeFenceRendererProps,
} from "@get-bb/plugin-sdk/app";
import { makeInteractive } from "./interactive";
import { RENDER_OPTIONS, chatRender, diagramKeyword, verticalize } from "./mermaid-renderer";

const KIND_LABEL: Record<string, string> = {
  flowchart: "flowchart",
  "flowchart-elk": "flowchart",
  graph: "flowchart",
  sequencediagram: "sequence",
  classdiagram: "class",
  "classdiagram-v2": "class",
  statediagram: "state",
  "statediagram-v2": "state",
  erdiagram: "entity relationship",
  gantt: "gantt",
  pie: "pie",
  mindmap: "mindmap",
  timeline: "timeline",
  journey: "journey",
  quadrantchart: "quadrant",
  "xychart-beta": "xy chart",
  xychart: "xy chart",
  "architecture-beta": "architecture",
  "radar-beta": "radar",
  sankey: "sankey",
  "sankey-beta": "sankey",
  c4context: "C4 context",
  c4container: "C4 container",
  c4component: "C4 component",
  c4dynamic: "C4 dynamic",
  c4deployment: "C4 deployment",
  requirementdiagram: "requirement",
  block: "block",
  "block-beta": "block",
  packet: "packet",
  "packet-beta": "packet",
  kanban: "kanban",
  treemap: "treemap",
  "treemap-beta": "treemap",
  ishikawa: "fishbone",
};

type Rendered = { status: "loading" } | { status: "ready"; svg: string } | { status: "fallback" };

/** agentic-mermaid writes bb's tokens into the SVG verbatim; resolve them so the SVG stands alone outside bb. */
function standaloneSvg(svg: string, probeHost: HTMLElement): { markup: string; background: string } {
  const probe = document.createElement("span");
  probeHost.append(probe);
  const resolve = (value: string) => {
    probe.style.color = "";
    probe.style.color = value;
    return getComputedStyle(probe).color;
  };
  let markup = svg;
  for (const value of Object.values(RENDER_OPTIONS)) {
    if (typeof value === "string" && value.includes("var(")) markup = markup.split(value).join(resolve(value));
  }
  const background = resolve(RENDER_OPTIONS.bg);
  probe.remove();
  if (!/\sxmlns=/.test(markup.slice(0, markup.indexOf(">")))) markup = markup.replace(/<svg\b/, '<svg xmlns="http://www.w3.org/2000/svg"');
  return { markup, background };
}

/**
 * The diagram lives in a shadow root. Plugins that rewrite chat text in place
 * (LaTeX enhancers turn "(key = order_id)" into KaTeX HTML) otherwise reach
 * into the SVG's <text> and garble its labels. Theme custom properties and
 * fonts still inherit through the shadow boundary, and the SVG's id-scoped
 * styles and gradient references resolve inside it. The diagram is explorable
 * (interactive.ts).
 */
function DiagramBody({ svg }: { svg: string }) {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = host.current!;
    const root = element.shadowRoot ?? element.attachShadow({ mode: "open" });
    root.innerHTML = `<style>svg { max-width: 100%; height: auto; }</style>${svg}`;
    return makeInteractive(root);
  }, [svg]);
  return <div ref={host} className="bd-body" />;
}

function svgDataUrl(markup: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(markup)}`;
}

/** For the full-screen view: paint the theme background and draw at twice the size. */
function presentationSvg(markup: string, background: string): string {
  const end = markup.indexOf(">");
  const root = markup
    .slice(0, end)
    .replace(/\s(width|height)="([\d.]+)(px)?"/g, (_match, name: string, value: string) => ` ${name}="${Number(value) * 2}"`);
  return `${root}><rect width="100%" height="100%" fill="${background}"/>${markup.slice(end + 1)}`;
}

function download(url: string, name: string): void {
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
}

async function exportPng(markup: string, background: string, name: string): Promise<void> {
  const image = new Image();
  image.src = svgDataUrl(markup);
  await image.decode();
  const scale = 2;
  const canvas = document.createElement("canvas");
  canvas.width = image.naturalWidth * scale;
  canvas.height = image.naturalHeight * scale;
  const context = canvas.getContext("2d")!;
  context.fillStyle = background;
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  const { promise, resolve } = Promise.withResolvers<Blob | null>();
  canvas.toBlob(resolve, "image/png");
  const blob = await promise;
  if (blob === null) return;
  const url = URL.createObjectURL(blob);
  download(url, name);
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export function DiagramFence({ code, status, index, message, Original }: ExperimentalCodeFenceRendererProps) {
  const [rendered, setRendered] = useState<Rendered>({ status: "loading" });
  const [view, setView] = useState<"diagram" | "source">("diagram");
  const [expanded, setExpanded] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const frame = useRef<HTMLElement>(null);
  const id = useMemo(() => `bd-${message.id.replace(/[^\w-]/g, "")}-${index}`, [message.id, index]);
  const keyword = diagramKeyword(code);
  const fileStem = `diagram-${KIND_LABEL[keyword]?.replace(/\s+/g, "-") ?? "mermaid"}`;

  useEffect(() => {
    if (status === "streaming") return;
    const render = chatRender;
    if (render === null) {
      setRendered({ status: "fallback" });
      return;
    }
    let live = true;
    render(id, verticalize(code)).then(
      (svg) => live && setRendered(svg === null ? { status: "fallback" } : { status: "ready", svg }),
      () => live && setRendered({ status: "fallback" }),
    );
    return () => {
      live = false;
    };
  }, [code, status, id]);

  if (status === "streaming" || rendered.status === "fallback") return <Original />;

  const standalone = () => (rendered.status === "ready" && frame.current ? standaloneSvg(rendered.svg, frame.current) : null);

  return (
    <figure ref={frame} className="bd-frame" data-view={view}>
      <div className="bd-head">
        <span className="bd-kind">
          mermaid<span className="bd-dot">·</span>
          {KIND_LABEL[keyword] ?? (keyword || "diagram")}
        </span>
        <div className="bd-seg" role="tablist" aria-label="View">
          <button type="button" role="tab" aria-selected={view === "diagram"} onClick={() => setView("diagram")}>
            Diagram
          </button>
          <button type="button" role="tab" aria-selected={view === "source"} onClick={() => setView("source")}>
            Source
          </button>
        </div>
        <div className="bd-actions">
          <button
            type="button"
            className="bd-btn"
            onClick={() => {
              void navigator.clipboard.writeText(code).then(() => {
                setCopied(true);
                setTimeout(() => setCopied(false), 1200);
              });
            }}
          >
            {copied ? "Copied" : "Copy"}
          </button>
          <button
            type="button"
            className="bd-btn"
            disabled={rendered.status !== "ready"}
            onClick={() => {
              const svg = standalone();
              if (svg) download(svgDataUrl(svg.markup), `${fileStem}.svg`);
            }}
          >
            SVG
          </button>
          <button
            type="button"
            className="bd-btn"
            disabled={rendered.status !== "ready"}
            onClick={() => {
              const svg = standalone();
              if (svg) void exportPng(svg.markup, svg.background, `${fileStem}.png`);
            }}
          >
            PNG
          </button>
          <button
            type="button"
            className="bd-btn bd-icon"
            aria-label="Open full screen"
            disabled={rendered.status !== "ready"}
            onClick={() => {
              const svg = standalone();
              if (svg) setExpanded(svgDataUrl(presentationSvg(svg.markup, svg.background)));
            }}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M15 3h6v6" />
              <path d="M9 21H3v-6" />
              <path d="M21 3l-7 7" />
              <path d="M3 21l7-7" />
            </svg>
          </button>
        </div>
      </div>
      {view === "source" ? (
        <div className="bd-source">
          <SourceCode content={code} path="diagram.mmd" overflow="wrap" />
        </div>
      ) : rendered.status === "ready" ? (
        // agentic-mermaid renders in strict mode (labels escaped, no external fetches) and the SVG's styles are scoped to its id.
        <DiagramBody svg={rendered.svg} />
      ) : (
        <div className="bd-body bd-wait" aria-busy />
      )}
      {expanded ? (
        <ImageLightbox
          isOpen
          imageSrc={expanded}
          imageAlt={`${KIND_LABEL[keyword] ?? "Mermaid"} diagram`}
          title={`${KIND_LABEL[keyword] ?? "Mermaid"} diagram`}
          onClose={() => setExpanded(null)}
        />
      ) : null}
    </figure>
  );
}
