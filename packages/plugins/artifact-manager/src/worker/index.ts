import { definePlugin, runWorker } from "@paperclipai/plugin-sdk";
import { registerScanner } from "./scanner.js";
import { registerTool } from "./tool.js";
import { registerDataProviders } from "./data-providers.js";
import { registerActions } from "./actions.js";

const plugin = definePlugin({
  async setup(ctx) {
    ctx.logger.info("Artifact Manager plugin starting");

    registerScanner(ctx);
    registerTool(ctx);
    registerDataProviders(ctx);
    registerActions(ctx);

    ctx.logger.info("Artifact Manager plugin ready");
  },

  async onHealth() {
    return { status: "ok", message: "Artifact Manager is healthy" };
  },
});

export default plugin;
runWorker(plugin, import.meta.url);
