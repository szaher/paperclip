import type { PluginContext } from "@paperclipai/plugin-sdk";
import fs from "node:fs/promises";
import { createCatalog, type ArtifactRecord, type ArtifactType } from "./catalog.js";
import { createContextEngine } from "./context-engine.js";

export function registerDataProviders(ctx: PluginContext) {
  const catalog = createCatalog(ctx);
  const contextEngine = createContextEngine(ctx);

  ctx.data.register("artifacts.list", async (params: Record<string, unknown>) => {
    const companyId = params.companyId as string;
    if (!companyId) return { artifacts: [], total: 0 };

    const artifacts = await catalog.list(companyId, {
      issueId: params.issueId as string | undefined,
      projectId: params.projectId as string | undefined,
      agentId: params.agentId as string | undefined,
      limit: (params.limit as number) ?? 50,
      offset: (params.offset as number) ?? 0,
    });

    let filtered = artifacts;
    if (params.artifactType) {
      filtered = filtered.filter((a) => a.data.artifactType === params.artifactType);
    }
    if (params.tag) {
      filtered = filtered.filter((a) => a.data.tags.includes(params.tag as string));
    }
    if (params.visibility) {
      filtered = filtered.filter((a) => a.data.visibility === params.visibility);
    }
    if (params.search) {
      const q = (params.search as string).toLowerCase();
      filtered = filtered.filter(
        (a) =>
          a.data.name.toLowerCase().includes(q) ||
          a.data.tags.some((t) => t.toLowerCase().includes(q)) ||
          (a.data.description ?? "").toLowerCase().includes(q),
      );
    }

    return { artifacts: filtered, total: filtered.length };
  });

  ctx.data.register("artifacts.get", async (params: Record<string, unknown>) => {
    const companyId = params.companyId as string;
    const artifactId = params.artifactId as string;
    if (!companyId || !artifactId) return null;
    return catalog.get(artifactId, companyId);
  });

  ctx.data.register("artifacts.preview", async (params: Record<string, unknown>) => {
    const companyId = params.companyId as string;
    const artifactId = params.artifactId as string;
    if (!companyId || !artifactId) return null;

    const artifact = await catalog.get(artifactId, companyId);
    if (!artifact) return null;

    if (!artifact.data.previewable) {
      return { artifact, content: null, previewable: false };
    }

    let content: string | null = null;
    if (artifact.data.originalPath) {
      try {
        content = await fs.readFile(artifact.data.originalPath, "utf-8");
      } catch {
        content = null;
      }
    }

    return { artifact, content, previewable: true };
  });

  ctx.data.register("context-rules.get", async (params: Record<string, unknown>) => {
    const agentId = params.agentId as string | undefined;
    const issueId = params.issueId as string | undefined;

    const agentRules = agentId ? await contextEngine.getAgentRules(agentId) : contextEngine.DEFAULT_RULES;
    const issueRules = issueId ? await contextEngine.getIssueRules(issueId) : null;

    return { agentRules, issueRules, defaults: contextEngine.DEFAULT_RULES };
  });

  ctx.data.register("context-rules.preview", async (params: Record<string, unknown>) => {
    const companyId = params.companyId as string;
    const agentId = params.agentId as string;
    const issueId = (params.issueId as string) ?? null;
    if (!companyId || !agentId) return { artifacts: [], count: 0, totalBytes: 0 };

    const resolved = await contextEngine.resolveContext(agentId, issueId, companyId);
    const totalBytes = resolved.reduce((sum, a) => sum + a.data.byteSize, 0);

    return { artifacts: resolved, count: resolved.length, totalBytes };
  });
}
