import type { PaperclipPluginManifestV1 } from "@paperclipai/plugin-sdk";

const manifest: PaperclipPluginManifestV1 = {
  id: "artifact-manager",
  apiVersion: 1,
  version: "1.0.0",
  displayName: "Artifact Manager",
  description:
    "Browse, preview, and manage agent-generated artifacts. Control which artifacts get injected as context into agent sessions.",
  author: "Ray Training Team",
  categories: ["workspace", "ui"],
  capabilities: [
    "events.subscribe",
    "plugin.state.read",
    "plugin.state.write",
    "agent.tools.register",
    "ui.page.register",
    "ui.detailTab.register",
    "ui.action.register",
    "issues.read",
    "agents.read",
    "projects.read",
    "http.outbound",
  ],
  entrypoints: {
    worker: "./dist/worker/index.js",
    ui: "./dist/ui",
  },
  tools: [
    {
      name: "artifact.upload",
      displayName: "Upload Artifact",
      description:
        "Publish a file or inline content as a managed artifact with tags, visibility, and description. Use to share work products with the team.",
      parametersSchema: {
        type: "object",
        required: ["name"],
        properties: {
          name: { type: "string", description: "Filename or display name" },
          filePath: { type: "string", description: "Path to file in workspace to upload" },
          content: { type: "string", description: "Inline text content (alternative to filePath)" },
          artifactType: {
            type: "string",
            enum: ["markdown", "notebook", "code", "pdf", "image", "csv", "json", "yaml", "helm", "binary"],
            description: "Auto-detected from extension if omitted",
          },
          tags: { type: "array", items: { type: "string" }, description: "Descriptive tags" },
          visibility: {
            type: "string",
            enum: ["issue", "project", "company"],
            description: "Who can see this artifact (default: issue)",
          },
          description: { type: "string", description: "What this artifact is and why it matters" },
        },
      },
    },
  ],
  ui: {
    slots: [
      {
        type: "page",
        id: "artifacts-browser",
        displayName: "Artifacts",
        exportName: "ArtifactsBrowser",
        order: 50,
      },
      {
        type: "detailTab",
        id: "issue-artifacts",
        displayName: "Artifacts",
        exportName: "IssueArtifactsTab",
        entityTypes: ["issue"],
        order: 20,
      },
    ],
  },
};

export default manifest;
