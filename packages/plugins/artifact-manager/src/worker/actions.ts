import type { PluginContext } from "@paperclipai/plugin-sdk";
import { createCatalog, ENTITY_TYPE, type ArtifactData, type Visibility } from "./catalog.js";
import { createContextEngine, type ContextRules } from "./context-engine.js";

export function registerActions(ctx: PluginContext) {
  const catalog = createCatalog(ctx);
  const contextEngine = createContextEngine(ctx);

  ctx.actions.register("artifacts.delete", async (params: Record<string, unknown>) => {
    const companyId = params.companyId as string;
    const artifactId = params.artifactId as string;
    if (!companyId || !artifactId) return { ok: false, error: "Missing companyId or artifactId" };

    const artifact = await catalog.get(artifactId, companyId);
    if (!artifact) return { ok: false, error: "Artifact not found" };

    await ctx.entities.upsert({
      entityType: ENTITY_TYPE,
      scopeKind: "company",
      scopeId: companyId,
      externalId: `deleted-${artifact.data.sha256}`,
      title: `[deleted] ${artifact.data.name}`,
      status: "deleted",
      data: artifact.data as unknown as Record<string, unknown>,
    });

    await ctx.activity.log({
      companyId,
      message: `Artifact deleted: ${artifact.data.name}`,
      entityType: "artifact",
      entityId: artifactId,
    });

    return { ok: true };
  });

  ctx.actions.register("artifacts.updateTags", async (params: Record<string, unknown>) => {
    const companyId = params.companyId as string;
    const artifactId = params.artifactId as string;
    const tags = params.tags as string[];
    if (!companyId || !artifactId || !tags) return { ok: false, error: "Missing params" };

    const artifact = await catalog.get(artifactId, companyId);
    if (!artifact) return { ok: false, error: "Artifact not found" };

    const updatedData: ArtifactData = { ...artifact.data, tags };
    await catalog.upsert(updatedData, companyId);
    return { ok: true, tags };
  });

  ctx.actions.register("artifacts.updateVisibility", async (params: Record<string, unknown>) => {
    const companyId = params.companyId as string;
    const artifactId = params.artifactId as string;
    const visibility = params.visibility as Visibility;
    if (!companyId || !artifactId || !visibility) return { ok: false, error: "Missing params" };

    const artifact = await catalog.get(artifactId, companyId);
    if (!artifact) return { ok: false, error: "Artifact not found" };

    const updatedData: ArtifactData = { ...artifact.data, visibility };
    await catalog.upsert(updatedData, companyId);
    return { ok: true, visibility };
  });

  ctx.actions.register("context-rules.setAgent", async (params: Record<string, unknown>) => {
    const agentId = params.agentId as string;
    const rules = params.rules as Partial<ContextRules>;
    if (!agentId || !rules) return { ok: false, error: "Missing params" };

    await contextEngine.setAgentRules(agentId, rules);
    return { ok: true };
  });

  ctx.actions.register("context-rules.setIssue", async (params: Record<string, unknown>) => {
    const issueId = params.issueId as string;
    const rules = params.rules as Partial<ContextRules>;
    if (!issueId || !rules) return { ok: false, error: "Missing params" };

    await contextEngine.setIssueRules(issueId, rules);
    return { ok: true };
  });
}
