import type { PluginContext, PluginEvent } from "@paperclipai/plugin-sdk";
import fs from "node:fs/promises";
import path from "node:path";
import { createCatalog, detectType, hashFile, type ArtifactData } from "./catalog.js";

const EXCLUDED_DIRS = new Set([
  ".git", ".claude", ".claude-mem", ".claude-monitor",
  "node_modules", "__pycache__", ".venv", ".tox",
  ".mypy_cache", ".pytest_cache", ".eggs",
  "dist", "build",
]);

const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50MB

function isExcluded(name: string): boolean {
  if (EXCLUDED_DIRS.has(name)) return true;
  if (name.startsWith(".")) return true;
  if (name.endsWith(".egg-info")) return true;
  return false;
}

async function walkDir(dir: string): Promise<string[]> {
  const files: string[] = [];
  let entries: Awaited<ReturnType<typeof fs.readdir>>;
  try {
    entries = await fs.readdir(dir, { withFileTypes: true });
  } catch {
    return files;
  }
  for (const entry of entries) {
    if (isExcluded(entry.name)) continue;
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await walkDir(fullPath)));
    } else if (entry.isFile()) {
      files.push(fullPath);
    }
  }
  return files;
}

export function registerScanner(ctx: PluginContext) {
  const catalog = createCatalog(ctx);

  ctx.events.on("heartbeat.run.completed" as any, async (event: PluginEvent) => {
    const payload = event.payload as Record<string, unknown>;
    const agentId = payload.agentId as string | undefined;
    const runId = payload.runId as string | undefined;
    const companyId = event.companyId;
    const issueId = (payload.issueId ?? payload.taskId) as string | undefined;
    const projectId = payload.projectId as string | undefined;
    const workspaceCwd = payload.cwd as string | undefined;

    if (!agentId || !workspaceCwd) {
      ctx.logger.debug("Scanner: skipping run without agent or workspace", { agentId, workspaceCwd });
      return;
    }

    ctx.logger.info("Scanner: scanning workspace after run", { agentId, runId, cwd: workspaceCwd });

    let filePaths: string[];
    try {
      filePaths = await walkDir(workspaceCwd);
    } catch (err) {
      ctx.logger.warn("Scanner: failed to walk workspace", { error: String(err) });
      return;
    }

    let indexed = 0;
    for (const filePath of filePaths) {
      try {
        const stat = await fs.stat(filePath);
        if (stat.size > MAX_FILE_SIZE || stat.size === 0) continue;

        const { sha256, byteSize } = await hashFile(filePath);
        const existing = await catalog.findByHash(sha256, companyId);
        if (existing) continue;

        const filename = path.basename(filePath);
        const { type: artifactType, mime: contentType } = detectType(filename);
        const relativePath = path.relative(workspaceCwd, filePath);

        const storageKey = `artifacts/${companyId}/${agentId}/${sha256}-${filename}`;

        const agent = await ctx.agents.get(agentId, companyId);
        const agentSlug = agent?.name?.toLowerCase().replace(/\s+/g, "-") ?? "unknown";

        const data: ArtifactData = {
          name: filename,
          artifactType,
          contentType,
          storageKey,
          byteSize,
          sha256,
          tags: [agentSlug, ...(issueId ? [`issue-${issueId.slice(0, 8)}`] : [])],
          issueId: issueId ?? null,
          projectId: projectId ?? null,
          agentId,
          runId: runId ?? null,
          source: "workspace_scan",
          visibility: "issue",
          previewable: !["binary", "helm"].includes(artifactType),
          originalPath: relativePath,
          description: null,
        };

        await catalog.upsert(data, companyId);
        indexed++;
      } catch (err) {
        ctx.logger.warn("Scanner: failed to index file", { filePath, error: String(err) });
      }
    }

    if (indexed > 0) {
      ctx.logger.info("Scanner: indexed new artifacts", { count: indexed, agentId, runId });
    }
  });
}
