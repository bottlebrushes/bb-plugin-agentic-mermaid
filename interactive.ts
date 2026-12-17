// Makes a rendered diagram explorable from its own structure, with nothing
// asked of the agent: agentic-mermaid tags every node with `data-id` (and a
// readable `data-label`) and every relation, its label included, with
// `data-from`/`data-to`. Hovering or focusing a node or a relation lights it up
// with its neighbours and dims the rest; clicking pins that view and lists the
// connections under the diagram; Escape or a click on empty space clears it.
// Diagrams without relations (charts) are left as they are.

const DIM_STYLE = `
svg[data-bd-focus] :is([data-from][data-to], [data-bd-node]):not([data-bd-on]) { opacity: 0.16; }
svg :is([data-from][data-to], [data-bd-node]) { transition: opacity 120ms ease; }
[data-bd-node] { cursor: pointer; outline: none; }
[data-bd-node]:focus-visible { outline: 2px solid var(--primary); outline-offset: 2px; }
.bd-detail { margin-top: 10px; min-height: 18px; font-size: 12px; line-height: 1.5; color: var(--muted-foreground); text-align: center; }
.bd-detail[data-empty] { visibility: hidden; }
.bd-detail b { color: var(--foreground); font-weight: 600; }
`;

/** A relation as the reader sees it: the endpoint names and its label, if any. */
interface Relation {
  element: Element;
  from: string;
  to: string;
  label: string;
}

export function makeInteractive(root: ShadowRoot): () => void {
  const svg = root.querySelector("svg");
  if (svg === null) return () => {};
  // The relation part carries the ARIA description; its label box repeats the endpoints without it.
  const relationParts = [...svg.querySelectorAll("[data-from][data-to][aria-label]")];
  if (relationParts.length === 0) return () => {};

  const endpoints = new Set(relationParts.flatMap((part) => [part.getAttribute("data-from")!, part.getAttribute("data-to")!]));
  const nodes = new Map<string, Element>();
  for (const element of svg.querySelectorAll("[data-id]")) {
    const id = element.getAttribute("data-id")!;
    if (!endpoints.has(id) || nodes.has(id)) continue;
    nodes.set(id, element);
    element.setAttribute("data-bd-node", "");
    element.setAttribute("tabindex", "0");
  }
  const tidy = (text: string) => text.replace(/\s+/g, " ").trim();
  /**
   * What the reader sees on the node: its label, else the first line of its
   * text (C4 and fishbone ids are generated; C4 adds type and description lines).
   */
  const name = (id: string) => {
    if (/^_start\b/.test(id)) return "start";
    if (/^_end\b/.test(id)) return "end";
    const node = nodes.get(id);
    const text = node?.querySelector("text");
    return tidy(node?.getAttribute("data-label") || text?.querySelector("tspan")?.textContent || text?.textContent || id);
  };
  const relations: Relation[] = relationParts.map((element) => ({
    element,
    from: element.getAttribute("data-from")!,
    to: element.getAttribute("data-to")!,
    // Sequence messages carry their text only in the ARIA description ("A to B: text").
    label: tidy(element.getAttribute("data-label") ?? /:\s(.*)$/s.exec(element.getAttribute("aria-label") ?? "")?.[1] ?? ""),
  }));
  // Every relation element (edge, label box, message line) shares its endpoints.
  const relationElements = [...svg.querySelectorAll("[data-from][data-to]")];

  const style = document.createElement("style");
  style.textContent = DIM_STYLE;
  const detail = document.createElement("div");
  detail.className = "bd-detail";
  // The line keeps its space while empty, so pinning doesn't push the reply below it down.
  detail.setAttribute("data-empty", "");
  root.append(style, detail);

  let pinned: Element | null = null;

  const clear = () => {
    svg.removeAttribute("data-bd-focus");
    for (const element of svg.querySelectorAll("[data-bd-on]")) element.removeAttribute("data-bd-on");
  };

  /** Light up a node (with its neighbours and relations) or a relation (with its endpoints). */
  const focus = (target: Element) => {
    clear();
    const lit = new Set<string>();
    const isRelation = target.hasAttribute("data-from");
    const touches = (from: string, to: string) =>
      isRelation
        ? from === target.getAttribute("data-from") && to === target.getAttribute("data-to")
        : from === target.getAttribute("data-id") || to === target.getAttribute("data-id");
    for (const element of relationElements) {
      const from = element.getAttribute("data-from")!;
      const to = element.getAttribute("data-to")!;
      if (!touches(from, to)) continue;
      element.setAttribute("data-bd-on", "");
      lit.add(from).add(to);
    }
    if (!isRelation) lit.add(target.getAttribute("data-id")!);
    for (const id of lit) nodes.get(id)?.setAttribute("data-bd-on", "");
    svg.setAttribute("data-bd-focus", "");
  };

  const describe = (target: Element) => {
    detail.replaceChildren();
    const bold = (text: string) => Object.assign(document.createElement("b"), { textContent: text });
    if (target.hasAttribute("data-from")) {
      const relation = relations.find((r) => r.element === target) ?? relations.find((r) => r.from === target.getAttribute("data-from") && r.to === target.getAttribute("data-to"));
      if (!relation) return;
      detail.append(bold(name(relation.from)), ` → `, bold(name(relation.to)), relation.label ? ` · ${relation.label}` : "");
    } else {
      const id = target.getAttribute("data-id")!;
      const part = (r: Relation, other: string) => name(other) + (r.label ? ` (${r.label})` : "");
      const incoming = relations.filter((r) => r.to === id && r.from !== id).map((r) => part(r, r.from));
      const outgoing = relations.filter((r) => r.from === id).map((r) => part(r, r.to));
      detail.append(bold(name(id)));
      if (incoming.length) detail.append(` — from ${incoming.join(", ")}`);
      if (outgoing.length) detail.append(`${incoming.length ? " ·" : " —"} to ${outgoing.join(", ")}`);
    }
    detail.removeAttribute("data-empty");
  };

  const targetOf = (event: Event): Element | null => {
    const element = event.target instanceof Element ? event.target : null;
    return element?.closest("[data-bd-node], [data-from][data-to][aria-label]") ?? null;
  };

  const onOver = (event: Event) => {
    if (pinned === null) {
      const target = targetOf(event);
      if (target) focus(target);
    }
  };
  const onLeave = () => {
    if (pinned === null) clear();
  };
  const onClick = (event: Event) => {
    const target = targetOf(event);
    if (target === null || target === pinned) {
      pinned = null;
      clear();
      detail.setAttribute("data-empty", "");
      return;
    }
    pinned = target;
    focus(target);
    describe(target);
  };
  const onKey = (event: KeyboardEvent) => {
    if (event.key === "Escape" && pinned !== null) {
      pinned = null;
      clear();
      detail.setAttribute("data-empty", "");
    } else if (event.key === "Enter" || event.key === " ") {
      const target = targetOf(event);
      if (target) {
        event.preventDefault();
        onClick(event);
      }
    }
  };
  const onFocusIn = (event: Event) => onOver(event);

  svg.addEventListener("pointerover", onOver);
  svg.addEventListener("pointerleave", onLeave);
  svg.addEventListener("click", onClick);
  svg.addEventListener("keydown", onKey);
  svg.addEventListener("focusin", onFocusIn);
  svg.addEventListener("focusout", onLeave);
  return () => {
    svg.removeEventListener("pointerover", onOver);
    svg.removeEventListener("pointerleave", onLeave);
    svg.removeEventListener("click", onClick);
    svg.removeEventListener("keydown", onKey);
    svg.removeEventListener("focusin", onFocusIn);
    svg.removeEventListener("focusout", onLeave);
    style.remove();
    detail.remove();
  };
}
