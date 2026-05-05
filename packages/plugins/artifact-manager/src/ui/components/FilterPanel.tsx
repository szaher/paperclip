import { useState } from "react";

const ARTIFACT_TYPES = [
  "markdown", "notebook", "code", "pdf", "image",
  "csv", "json", "yaml", "helm", "binary",
] as const;

interface Filters {
  artifactType: string | null;
  visibility: string | null;
  search: string;
}

interface Props {
  filters: Filters;
  onChange: (filters: Filters) => void;
}

export function FilterPanel({ filters, onChange }: Props) {
  return (
    <div style={{ padding: "12px", borderRight: "1px solid #333", minWidth: "200px" }}>
      <div style={{ marginBottom: "16px" }}>
        <div style={{ fontSize: "12px", fontWeight: 600, color: "#888", marginBottom: "6px", textTransform: "uppercase" }}>Search</div>
        <input
          type="text"
          value={filters.search}
          onChange={(e) => onChange({ ...filters, search: e.target.value })}
          placeholder="Search artifacts..."
          style={{ width: "100%", padding: "6px 8px", borderRadius: "4px", border: "1px solid #444", backgroundColor: "#1a1a1a", color: "#eee", fontSize: "13px" }}
        />
      </div>
      <div style={{ marginBottom: "16px" }}>
        <div style={{ fontSize: "12px", fontWeight: 600, color: "#888", marginBottom: "6px", textTransform: "uppercase" }}>Type</div>
        <select
          value={filters.artifactType ?? ""}
          onChange={(e) => onChange({ ...filters, artifactType: e.target.value || null })}
          style={{ width: "100%", padding: "6px 8px", borderRadius: "4px", border: "1px solid #444", backgroundColor: "#1a1a1a", color: "#eee", fontSize: "13px" }}
        >
          <option value="">All types</option>
          {ARTIFACT_TYPES.map((t) => (
            <option key={t} value={t}>{t}</option>
          ))}
        </select>
      </div>
      <div>
        <div style={{ fontSize: "12px", fontWeight: 600, color: "#888", marginBottom: "6px", textTransform: "uppercase" }}>Visibility</div>
        <select
          value={filters.visibility ?? ""}
          onChange={(e) => onChange({ ...filters, visibility: e.target.value || null })}
          style={{ width: "100%", padding: "6px 8px", borderRadius: "4px", border: "1px solid #444", backgroundColor: "#1a1a1a", color: "#eee", fontSize: "13px" }}
        >
          <option value="">All</option>
          <option value="issue">Issue</option>
          <option value="project">Project</option>
          <option value="company">Company</option>
        </select>
      </div>
    </div>
  );
}

export type { Filters };
