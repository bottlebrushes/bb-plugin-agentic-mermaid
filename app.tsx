import { definePluginApp } from "@get-bb/plugin-sdk/app";
import { DiagramFence } from "./diagram-fence";
import { installAgenticMermaid } from "./mermaid-renderer";
import { OpenUIFence } from "./openui/fence";
import "./styles.css";

export default definePluginApp((app) => {
  app.contentScripts.register({
    id: "renderer",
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
        .catch((error: unknown) => console.warn(`[beautiful-diagrams] install failed: ${String(error)}`));
      return () => dispose?.();
    },
  });

  // Chat replies: the framed diagram. File previews and Docs keep the renderer swap above.
  app.slots.experimental_codeFenceRenderer({ id: "diagram", languages: ["mermaid"], component: DiagramFence });
  // Live visuals: OpenUI Lang drawn with this plugin's components (openui/).
  app.slots.experimental_codeFenceRenderer({ id: "openui", languages: ["openui"], component: OpenUIFence });
});
