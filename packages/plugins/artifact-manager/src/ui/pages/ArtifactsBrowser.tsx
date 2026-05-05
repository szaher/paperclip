import { useState } from "react";
import { usePluginData, useHostContext, type PluginPageProps } from "@paperclipai/plugin-sdk/ui";
import { ArtifactCard } from "../components/ArtifactCard.js";
import { ArtifactPreview } from "../components/ArtifactPreview.js";
import { FilterPanel, type Filters } from "../components/FilterPanel.js";

export function ArtifactsBrowser({ context }: PluginPageProps) {
  const { companyId } = context;
  const [filters, setFilters] = useState<Filters>({ artifactType: null, visibility: null, search: "" });
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const { data, loading, error, refresh } = usePluginData<{
    artifacts: Array<{ id: string; data: any; createdAt: string }>;
    total: number;
  }>("artifacts.list", {
    companyId,
    artifactType: filters.artifactType,
    visibility: filters.visibility,
    search: filters.search || undefined,
    limit: 50,
  });

  return (
    <div style={{ display: "flex", height: "100%", color: "#ccc" }}>
      <FilterPanel filters={filters} onChange={setFilters} />
      <div style={{ flex: 1, padding: "16px", overflow: "auto" }}>
        <div style={{ display: "flex", alignItems: "center", marginBottom: "16px" }}>
          <h2 style={{ margin: 0, fontSize: "18px", color: "#eee", flex: 1 }}>Artifacts</h2>
          <span style={{ fontSize: "13px", color: "#888" }}>
            {data ? `${data.total} artifacts` : ""}
          </span>
        </div>
        {loading && <div style={{ color: "#888" }}>Loading...</div>}
        {error && <div style={{ color: "#ef4444" }}>Error: {error.message}</div>}
        {data?.artifacts.map((artifact) => (
          <ArtifactCard
            key={artifact.id}
            artifact={artifact}
            onClick={() => setSelectedId(artifact.id)}
          />
        ))}
        {data?.artifacts.length === 0 && !loading && (
          <div style={{ color: "#888", textAlign: "center", padding: "2rem" }}>
            No artifacts found. Artifacts will appear here after agents complete their work.
          </div>
        )}
      </div>
      {selectedId && companyId && (
        <ArtifactPreview
          artifactId={selectedId}
          companyId={companyId}
          onClose={() => setSelectedId(null)}
          onDeleted={() => { setSelectedId(null); refresh(); }}
        />
      )}
    </div>
  );
}
