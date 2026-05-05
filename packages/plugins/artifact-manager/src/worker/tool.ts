import type { PluginContext, ToolRunContext, ToolResult } from "@paperclipai/plugin-sdk";
import fs from "node:fs/promises";
import path from "node:path";
import { createCatalog, detectType, hashFile, type ArtifactData, type Visibility } from "./catalog.js";

export function registerTool(ctx: PluginContext) {
  const catalog = createCatalog(ctx);

  ctx.tools.register(
    "artifact.upload",
    {
      displayName: "Upload Artifact",
      description:
        "Publish a file or inline content as a managed artifact with tags, visibility, and description. Use to share work products with the team.",
      parametersSchema: {
        type: "object",
        required: ["name"],
        properties: {
          name: { type: "string" },
          filePath: { type: "string" },
          content: { type: "string" },
          artifactType: { type: "string" },
          tags: { type: "array", items: { type: "string" } },
          visibility: { type: "string", enum: ["issue", "project", "company"] },
          description: { type: "string" },
        },
      },
    },
    async (params: Record<string, unknown>, runCtx: ToolRunContext): Promise<ToolResult> => {
      const name = params.name as string;
      if (!name) return { error: "name is required" };

      const filePath = params.filePath as string | undefined;
      const content = params.content as string | undefined;
      if (!filePath && !content) return { error: "Either filePath or content must be provided" };

      let sha256: string;
      let byteSize: number;
      let resolvedType = detectType(name);

      if (filePath) {
        const absPath = path.isAbsolute(filePath) ? filePath : path.resolve(filePath);
        try {
          const result = await hashFile(absPath);
          sha256 = result.sha256;
          byteSize = result.byteSize;
        } catch {
          return { error: `File not found: ${filePath}` };
        }
      } else {
        const buf = Buffer.from(content!, "utf-8");
        sha256 = (await import("node:crypto")).createHash("sha256").update(buf).digest("hex");
        byteSize = buf.byteLength;
      }

      if (params.artifactType) {
        resolvedType = { type: params.artifactType as any, mime: resolvedType.mime };
      }

      const storageKey = `artifacts/${runCtx.companyId}/${runCtx.agentId}/${sha256}-${name}`;
      const tags = Array.isArray(params.tags) ? params.tags.map(String) : [];
      const visibility = (params.visibility as Visibility) ?? "issue";

      const data: ArtifactData = {
        name,
        artifactType: resolvedType.type,
        contentType: resolvedType.mime,
        storageKey,
        byteSize,
        sha256,
        tags,
        issueId: null,
        projectId: runCtx.projectId ?? null,
        agentId: runCtx.agentId,
        runId: runCtx.runId,
        source: "tool_upload",
        visibility,
        previewable: !["binary", "helm"].includes(resolvedType.type),
        originalPath: filePath ?? null,
        description: (params.description as string) ?? null,
      };

      const record = await catalog.upsert(data, runCtx.companyId);

      return {
        content: `Artifact published: ${name} (${resolvedType.type}, ${byteSize} bytes, visibility: ${visibility})`,
        data: { artifactId: record.id, name, storageKey },
      };
    },
  );
}
