// Renders ```mermaid code blocks in bb's Docs editor (the `::docs` card and the Docs tab).
//
// Docs is a Tiptap (ProseMirror) editor bundled inside the builtin Docs plugin,
// and bb has no plugin slot for its Markdown. Tiptap exposes each editor on its
// root element (`element.editor`), so this installs a ProseMirror node view for
// `codeBlock` nodes whose language is mermaid. A node view only changes how a
// node is drawn: the document, and so the Markdown Docs saves, keeps the Mermaid
// source exactly as written. Other code blocks keep Docs' own rendering.
//
// The block shows the diagram; putting the cursor in it (click the diagram, or
// arrow into it) shows the editable source above a live preview.

/** Renders Mermaid source to an SVG string; rejects when no renderer can draw it. */
export type DiagramRender = (id: string, text: string) => Promise<string>;

/** Docs' editor root; `aria-label` comes from Docs' own editorProps and keeps other Tiptap editors out. */
const DOCS_EDITOR = '.tiptap.ProseMirror[aria-label="Document content"]';
const BLOCK_CLASS = "beautiful-diagrams-docs";
const RENDER_DELAY_MS = 250;
const STYLE = `
.${BLOCK_CLASS}[data-mode="preview"] > pre { display: none; }
.${BLOCK_CLASS}-preview { display: flex; justify-content: center; overflow-x: auto; margin: 0.75rem 0; }
.${BLOCK_CLASS}[data-editable] .${BLOCK_CLASS}-preview { cursor: text; }
.${BLOCK_CLASS}-preview:empty { display: none; }
.${BLOCK_CLASS}-preview > svg { max-width: 100%; height: auto; }
.${BLOCK_CLASS}-error { margin: 0.25rem 0 0.75rem; font-size: 0.75rem; color: var(--destructive); white-space: pre-wrap; }
.${BLOCK_CLASS}-error:empty { display: none; }
`;

// The slice of Tiptap and ProseMirror this module uses. Both are bundled inside
// the Docs plugin, so their classes are not importable; node views are plain
// objects and need none of them.
type PmNode = { type: object; attrs: Record<string, unknown>; textContent: string; nodeSize: number };
type GetPos = () => number | undefined;
type NodeView = {
  dom: HTMLElement;
  contentDOM: HTMLElement;
  update(node: PmNode): boolean;
  stopEvent(event: Event): boolean;
  ignoreMutation(mutation: MutationRecord | { type: "selection"; target: Node }): boolean;
  destroy(): void;
};
type NodeViewFactory = (node: PmNode, view: PmView, getPos: GetPos) => NodeView | null | undefined;
type NodeViews = Record<string, NodeViewFactory | undefined>;
type PmView = {
  dom: HTMLElement;
  isDestroyed: boolean;
  props: { nodeViews?: NodeViews };
  setProps(props: { nodeViews: NodeViews }): void;
  state: { selection: { from: number; to: number } };
};
type TiptapEditor = {
  view: PmView;
  isDestroyed: boolean;
  isEditable: boolean;
  schema: { nodes: Record<string, unknown> };
  on(event: string, handler: () => void): void;
  off(event: string, handler: () => void): void;
  commands: { setTextSelection(position: number): boolean; focus(): boolean };
};

function isTiptapEditor(value: unknown): value is TiptapEditor {
  if (typeof value !== "object" || value === null) return false;
  if (!("view" in value) || !("schema" in value) || !("commands" in value) || !("on" in value)) return false;
  const { view, schema } = value;
  return (
    typeof view === "object" &&
    view !== null &&
    "setProps" in view &&
    typeof view.setProps === "function" &&
    typeof schema === "object" &&
    schema !== null &&
    "nodes" in schema &&
    typeof schema.nodes === "object" &&
    schema.nodes !== null &&
    "codeBlock" in schema.nodes
  );
}

function isMermaidBlock(node: PmNode): boolean {
  const language = node.attrs.language;
  return typeof language === "string" && language.trim().toLowerCase() === "mermaid";
}

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

let nextDiagramId = 0;

/** One Mermaid code block: Docs' `<pre><code>` (the editable content) plus a rendered preview. */
class MermaidBlockView implements NodeView {
  readonly dom = document.createElement("div");
  readonly contentDOM = document.createElement("code");
  private readonly preview = document.createElement("div");
  private readonly error = document.createElement("div");
  private readonly id = `beautiful-diagrams-docs-${nextDiagramId++}`;
  private renderedText: string | null = null;
  private renderSeq = 0;
  private timer: number | undefined;

  constructor(
    private node: PmNode,
    private readonly editor: TiptapEditor,
    private readonly getPos: GetPos,
    private readonly render: DiagramRender,
  ) {
    const pre = document.createElement("pre");
    this.contentDOM.className = "language-mermaid";
    pre.append(this.contentDOM);
    this.preview.className = `${BLOCK_CLASS}-preview`;
    this.preview.contentEditable = "false";
    this.preview.addEventListener("mousedown", this.editSource);
    this.error.className = `${BLOCK_CLASS}-error`;
    this.error.contentEditable = "false";
    this.dom.className = BLOCK_CLASS;
    this.dom.append(pre, this.preview, this.error);
    editor.on("transaction", this.syncMode);
    editor.on("focus", this.syncMode);
    editor.on("blur", this.syncMode);
    this.syncMode();
    this.schedule(0);
  }

  update(node: PmNode): boolean {
    if (node.type !== this.node.type || !isMermaidBlock(node)) return false;
    this.node = node;
    this.schedule(RENDER_DELAY_MS);
    return true;
  }

  /** Events inside the preview are this view's: ProseMirror would otherwise treat a click there as a text click. */
  stopEvent(event: Event): boolean {
    return event.target instanceof Node && (this.preview.contains(event.target) || this.error.contains(event.target));
  }

  /** Only Docs' code element holds document content; the preview, error line, and mode attributes are display. */
  ignoreMutation(mutation: MutationRecord | { type: "selection"; target: Node }): boolean {
    return !this.contentDOM.contains(mutation.target);
  }

  destroy(): void {
    clearTimeout(this.timer);
    this.renderSeq++;
    this.preview.removeEventListener("mousedown", this.editSource);
    this.editor.off("transaction", this.syncMode);
    this.editor.off("focus", this.syncMode);
    this.editor.off("blur", this.syncMode);
  }

  /** Clicking the diagram in an editable doc moves the cursor into its source. */
  private readonly editSource = (event: MouseEvent) => {
    const pos = this.getPos();
    if (!this.editor.isEditable || pos === undefined) return;
    event.preventDefault();
    this.editor.commands.setTextSelection(pos + 1);
    this.editor.commands.focus();
  };

  /** Source while the cursor is in the block (or the diagram failed to render), diagram only otherwise. */
  private readonly syncMode = () => {
    if (this.editor.isDestroyed) return;
    const pos = this.getPos();
    const { from, to } = this.editor.view.state.selection;
    const editable = this.editor.isEditable;
    const editing =
      editable && pos !== undefined && from > pos && to < pos + this.node.nodeSize && this.editor.view.dom.contains(document.activeElement);
    const failed = this.renderedText === null && this.error.textContent !== "";
    this.dom.dataset.mode = editing || failed ? "source" : "preview";
    this.dom.toggleAttribute("data-editable", editable);
  };

  private schedule(delay: number): void {
    clearTimeout(this.timer);
    this.timer = window.setTimeout(() => void this.draw(), delay);
  }

  private async draw(): Promise<void> {
    const text = this.node.textContent;
    if (text === this.renderedText) return;
    const seq = ++this.renderSeq;
    try {
      const svg = await this.render(`${this.id}-${seq}`, text);
      if (seq !== this.renderSeq) return;
      this.preview.innerHTML = svg;
      this.error.textContent = "";
      this.renderedText = text;
    } catch (error) {
      if (seq !== this.renderSeq) return;
      // Keep the last good diagram while the source is mid-edit.
      this.error.textContent = text.trim() === "" ? "" : `Mermaid: ${messageOf(error)}`;
    }
    this.syncMode();
  }
}

/** Install the Mermaid node view on every Docs editor, now and as they mount; returns the disposer. */
export function installDocsDiagrams(render: DiagramRender): () => void {
  const style = document.createElement("style");
  style.dataset.agenticMermaid = "docs";
  style.textContent = STYLE;
  document.head.append(style);

  /** Patched views and the codeBlock node view each had before, restored on dispose. */
  const patched = new Map<PmView, NodeViewFactory | undefined>();
  const ours = new WeakSet<NodeViewFactory>();
  let scanQueued = false;

  const patch = (editor: TiptapEditor) => {
    const view = editor.view;
    const current = view.props.nodeViews?.codeBlock;
    if (current !== undefined && ours.has(current)) return;
    const factory: NodeViewFactory = (node, nodeView, getPos) =>
      isMermaidBlock(node) ? new MermaidBlockView(node, editor, getPos, render) : current?.(node, nodeView, getPos);
    ours.add(factory);
    patched.set(view, current);
    // A changed nodeViews prop makes ProseMirror redraw, so existing blocks pick up the view.
    view.setProps({ nodeViews: { ...view.props.nodeViews, codeBlock: factory } });
  };

  const scan = () => {
    scanQueued = false;
    for (const view of patched.keys()) if (view.isDestroyed) patched.delete(view);
    for (const element of document.querySelectorAll(DOCS_EDITOR)) {
      const editor: unknown = Reflect.get(element, "editor");
      if (!isTiptapEditor(editor) || editor.isDestroyed || editor.view.isDestroyed) continue;
      try {
        patch(editor);
      } catch (error) {
        console.warn(`[beautiful-diagrams] could not attach to a Docs editor: ${messageOf(error)}`);
      }
    }
  };

  const observer = new MutationObserver(() => {
    if (scanQueued) return;
    scanQueued = true;
    queueMicrotask(scan);
  });
  observer.observe(document.body, { childList: true, subtree: true });
  scan();

  return () => {
    observer.disconnect();
    for (const [view, previous] of patched) {
      if (view.isDestroyed) continue;
      const { codeBlock: _ours, ...rest } = view.props.nodeViews ?? {};
      view.setProps({ nodeViews: previous === undefined ? rest : { ...rest, codeBlock: previous } });
    }
    patched.clear();
    style.remove();
  };
}
