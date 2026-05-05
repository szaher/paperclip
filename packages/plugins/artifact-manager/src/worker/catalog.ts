import type { PluginContext, PluginEntityRecord } from "@paperclipai/plugin-sdk";
import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";

export const ENTITY_TYPE = "artifact";

export type ArtifactType =
  | "markdown" | "notebook" | "code" | "pdf" | "image"
  | "csv" | "json" | "yaml" | "helm" | "binary";

export type Visibility = "issue" | "project" | "company";
export type ArtifactSource = "workspace_scan" | "tool_upload";

export interface ArtifactData {
  name: string;
  artifactType: ArtifactType;
  contentType: string;
  storageKey: string;
  byteSize: number;
  sha256: string;
  tags: string[];
  issueId: string | null;
  projectId: string | null;
  agentId: string;
  runId: string | null;
  source: ArtifactSource;
  visibility: Visibility;
  previewable: boolean;
  originalPath: string | null;
  description: string | null;
}

export type ArtifactRecord = PluginEntityRecord & { data: ArtifactData };

const EXTENSION_MAP: Record<string, { type: ArtifactType; mime: string }> = {
  ".md": { type: "markdown", mime: "text/markdown" },
  ".mdx": { type: "markdown", mime: "text/markdown" },
  ".ipynb": { type: "notebook", mime: "application/x-ipynb+json" },
  ".py": { type: "code", mime: "text/x-python" },
  ".go": { type: "code", mime: "text/x-go" },
  ".ts": { type: "code", mime: "text/typescript" },
  ".tsx": { type: "code", mime: "text/typescript" },
  ".js": { type: "code", mime: "text/javascript" },
  ".jsx": { type: "code", mime: "text/javascript" },
  ".sh": { type: "code", mime: "text/x-shellscript" },
  ".java": { type: "code", mime: "text/x-java" },
  ".rs": { type: "code", mime: "text/x-rust" },
  ".yaml": { type: "yaml", mime: "text/yaml" },
  ".yml": { type: "yaml", mime: "text/yaml" },
  ".json": { type: "json", mime: "application/json" },
  ".csv": { type: "csv", mime: "text/csv" },
  ".pdf": { type: "pdf", mime: "application/pdf" },
  ".png": { type: "image", mime: "image/png" },
  ".jpg": { type: "image", mime: "image/jpeg" },
  ".jpeg": { type: "image", mime: "image/jpeg" },
  ".gif": { type: "image", mime: "image/gif" },
  ".svg": { type: "image", mime: "image/svg+xml" },
  ".webp": { type: "image", mime: "image/webp" },
};

const NON_PREVIEWABLE: ArtifactType[] = ["binary", "helm"];

export function detectType(filename: string): { type: ArtifactType; mime: string } {
  const ext = path.extname(filename).toLowerCase();
  return EXTENSION_MAP[ext] ?? { type: "binary", mime: "application/octet-stream" };
}

export async function hashFile(filePath: string): Promise<{ sha256: string; byteSize: number }> {
  const content = await fs.readFile(filePath);
  const sha256 = crypto.createHash("sha256").update(content).digest("hex");
  return { sha256, byteSize: content.byteLength };
}

export function createCatalog(ctx: PluginContext) {
  return {
    async upsert(data: ArtifactData, scopeId: string): Promise<ArtifactRecord> {
      const record = await ctx.entities.upsert({
        entityType: ENTITY_TYPE,
        scopeKind: "company",
        scopeId,
        externalId: data.sha256,
        title: data.name,
        status: data.visibility,
        data: data as unknown as Record<string, unknown>,
      });
      return record as ArtifactRecord;
    },

    async list(companyId: string, filters?: {
      issueId?: string;
      projectId?: string;
      agentId?: string;
      limit?: number;
      offset?: number;
    }): Promise<ArtifactRecord[]> {
      const records = await ctx.entities.list({
        entityType: ENTITY_TYPE,
        scopeKind: "company",
        scopeId: companyId,
        limit: filters?.limit ?? 50,
        offset: filters?.offset ?? 0,
      });
      let artifacts = records as ArtifactRecord[];
      if (filters?.issueId) {
        artifacts = artifacts.filter((a) => a.data.issueId === filters.issueId);
      }
      if (filters?.projectId) {
        artifacts = artifacts.filter((a) => a.data.projectId === filters.projectId);
      }
      if (filters?.agentId) {
        artifacts = artifacts.filter((a) => a.data.agentId === filters.agentId);
      }
      return artifacts;
    },

    async get(id: string, companyId: string): Promise<ArtifactRecord | null> {
      const records = await ctx.entities.list({
        entityType: ENTITY_TYPE,
        scopeKind: "company",
        scopeId: companyId,
        limit: 200,
      });
      return (records as ArtifactRecord[]).find((r) => r.id === id) ?? null;
    },

    async findByHash(sha256: string, companyId: string): Promise<ArtifactRecord | null> {
      const records = await ctx.entities.list({
        entityType: ENTITY_TYPE,
        scopeKind: "company",
        scopeId: companyId,
        limit: 200,
      });
      return (records as ArtifactRecord[]).find((r) => r.data.sha256 === sha256) ?? null;
    },
  };
}
