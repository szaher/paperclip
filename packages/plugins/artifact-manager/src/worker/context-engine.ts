import type { PluginContext } from "@paperclipai/plugin-sdk";
import { createCatalog, type ArtifactRecord, type ArtifactType, type Visibility } from "./catalog.js";

export interface ContextRules {
  includeTypes: ArtifactType[];
  excludeTypes: ArtifactType[];
  includeTags: string[];
  excludeTags: string[];
  includeArtifactIds: string[];
  excludeArtifactIds: string[];
  visibilityScope: Visibility;
  maxArtifacts: number;
  maxTotalBytes: number;
  overrideAgentDefaults?: boolean;
}

const DEFAULT_RULES: ContextRules = {
  includeTypes: ["markdown", "code", "yaml"],
  excludeTypes: [],
  includeTags: [],
  excludeTags: ["draft"],
  includeArtifactIds: [],
  excludeArtifactIds: [],
  visibilityScope: "issue",
  maxArtifacts: 10,
  maxTotalBytes: 512_000,
};

export function createContextEngine(ctx: PluginContext) {
  const catalog = createCatalog(ctx);

  async function getAgentRules(agentId: string): Promise<ContextRules> {
    const stored = (await ctx.state.get({
      scopeKind: "agent",
      scopeId: agentId,
      stateKey: "context-rules",
    })) as Partial<ContextRules> | null;
    return { ...DEFAULT_RULES, ...stored };
  }

  async function getIssueRules(issueId: string): Promise<Partial<ContextRules> | null> {
    return (await ctx.state.get({
      scopeKind: "issue",
      scopeId: issueId,
      stateKey: "context-rules",
    })) as Partial<ContextRules> | null;
  }

  function mergeRules(agentRules: ContextRules, issueRules: Partial<ContextRules> | null): ContextRules {
    if (!issueRules) return agentRules;
    if (issueRules.overrideAgentDefaults) {
      return { ...agentRules, ...issueRules } as ContextRules;
    }
    return {
      ...agentRules,
      includeTags: [...agentRules.includeTags, ...(issueRules.includeTags ?? [])],
      includeTypes: issueRules.includeTypes ?? agentRules.includeTypes,
      includeArtifactIds: [...(agentRules.includeArtifactIds ?? []), ...(issueRules.includeArtifactIds ?? [])],
      excludeArtifactIds: [...(agentRules.excludeArtifactIds ?? []), ...(issueRules.excludeArtifactIds ?? [])],
      visibilityScope: issueRules.visibilityScope ?? agentRules.visibilityScope,
      maxArtifacts: issueRules.maxArtifacts ?? agentRules.maxArtifacts,
      maxTotalBytes: issueRules.maxTotalBytes ?? agentRules.maxTotalBytes,
    };
  }

  function filterArtifacts(artifacts: ArtifactRecord[], rules: ContextRules, issueId: string | null): ArtifactRecord[] {
    return artifacts.filter((a) => {
      const d = a.data;
      if (rules.excludeArtifactIds.includes(a.id)) return false;
      if (rules.includeArtifactIds.includes(a.id)) return true;
      if (rules.includeTypes.length > 0 && !rules.includeTypes.includes(d.artifactType)) return false;
      if (rules.excludeTypes.includes(d.artifactType)) return false;
      if (rules.excludeTags.some((t) => d.tags.includes(t))) return false;
      if (rules.includeTags.length > 0 && !rules.includeTags.some((t) => d.tags.includes(t))) return false;
      return true;
    });
  }

  function sortByRelevance(artifacts: ArtifactRecord[], issueId: string | null): ArtifactRecord[] {
    return [...artifacts].sort((a, b) => {
      const aScore = a.data.issueId === issueId ? 0 : a.data.issueId ? 1 : 2;
      const bScore = b.data.issueId === issueId ? 0 : b.data.issueId ? 1 : 2;
      if (aScore !== bScore) return aScore - bScore;
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }

  function truncate(artifacts: ArtifactRecord[], rules: ContextRules): ArtifactRecord[] {
    const result: ArtifactRecord[] = [];
    let totalBytes = 0;
    for (const a of artifacts) {
      if (result.length >= rules.maxArtifacts) break;
      if (totalBytes + a.data.byteSize > rules.maxTotalBytes) break;
      result.push(a);
      totalBytes += a.data.byteSize;
    }
    return result;
  }

  return {
    getAgentRules,
    getIssueRules,

    async setAgentRules(agentId: string, rules: Partial<ContextRules>): Promise<void> {
      await ctx.state.set(
        { scopeKind: "agent", scopeId: agentId, stateKey: "context-rules" },
        rules,
      );
    },

    async setIssueRules(issueId: string, rules: Partial<ContextRules>): Promise<void> {
      await ctx.state.set(
        { scopeKind: "issue", scopeId: issueId, stateKey: "context-rules" },
        rules,
      );
    },

    async resolveContext(agentId: string, issueId: string | null, companyId: string): Promise<ArtifactRecord[]> {
      const agentRules = await getAgentRules(agentId);
      const issueRules = issueId ? await getIssueRules(issueId) : null;
      const rules = mergeRules(agentRules, issueRules);

      const allArtifacts = await catalog.list(companyId);
      const filtered = filterArtifacts(allArtifacts, rules, issueId);
      const sorted = sortByRelevance(filtered, issueId);
      return truncate(sorted, rules);
    },

    DEFAULT_RULES,
  };
}
