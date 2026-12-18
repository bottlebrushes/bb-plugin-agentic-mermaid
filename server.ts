import { readdirSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { dirname, join, relative, sep } from "node:path";
import type { BbPluginApi } from "@get-bb/plugin-sdk";
import { AGENT_INSTRUCTIONS } from "./instructions";
import { RENDERER_ROUTE } from "./renderer-route";

/**
 * Asks agents to draw diagrams (instructions.ts) and serves agentic-mermaid's
 * code-split browser build to the frontend (see renderer-route.ts).
 */
export default async function plugin(bb: BbPluginApi) {
  const settings = bb.settings.define({
    teachAgents: {
      type: "boolean",
      label: "Ask agents to draw diagrams",
      description:
        "Add a short guide to every thread's instructions asking agents to answer flows, sequences, state machines and architectures with a Mermaid diagram, and to use live openui visuals where numbers are worth comparing or varying. Applies when a thread's agent session next starts.",
      default: true,
    },
  });
  if ((await settings.get()).teachAgents) bb.agents.contributeInstructions(() => AGENT_INSTRUCTIONS);

  const packageJson = createRequire(import.meta.url).resolve("agentic-mermaid/package.json");
  const root = join(dirname(packageJson), "dist", "browser-lazy");

  // Routes are exact-match, so mount one per file. The set is fixed for an installed version.
  const files = readdirSync(root, { recursive: true, encoding: "utf8" }).filter((file) => file.endsWith(".js"));
  for (const file of files) {
    const absolute = join(root, file);
    const urlPath = `${RENDERER_ROUTE}/${relative(root, absolute).split(sep).join("/")}`;
    bb.http.route("GET", urlPath, async () => {
      return new Response(await readFile(absolute), {
        headers: {
          "content-type": "text/javascript; charset=utf-8",
          "cache-control": "public, max-age=31536000, immutable",
        },
      });
    });
  }
  bb.log.info(`serving agentic-mermaid browser build: ${files.length} files at ${RENDERER_ROUTE}`);
}
