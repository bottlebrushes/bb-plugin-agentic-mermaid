import { definePluginApp } from "@get-bb/plugin-sdk/app";
import { installAgenticMermaid } from "./mermaid-renderer";

export default definePluginApp((app) => {
  app.contentScripts.register({
    id: "agentic-mermaid-renderer",
    // Mount synchronously and install in the background: while a mount promise is
    // pending, bb attributes every DOM move to this plugin and blocks React's own
    // commits into the app root, and installing awaits network fetches.
    mount: ({ pluginId, signal }) => {
      let dispose: (() => void) | undefined;
      void installAgenticMermaid(pluginId, signal)
        .then((disposer) => {
          if (signal.aborted) disposer?.();
          else dispose = disposer;
        })
        .catch((error: unknown) => console.warn(`[agentic-mermaid] install failed: ${String(error)}`));
      return () => dispose?.();
    },
  });
});
