import type { ArtifactData } from "../../worker/catalog.js";

const TYPE_ICONS: Record<string, string> = {
  markdown: "📄", notebook: "📓", code: "🐍", pdf: "📕",
  image: "🖼", csv: "📊", json: "📋", yaml: "⚙️",
  helm: "⛵", binary: "📦",
};

const VIS_ICONS: Record<string, string> = {
  issue: "🔒", project: "📁", company: "🌐",
};

interface Props {
  artifact: { id: string; data: ArtifactData; createdAt: string };
  agentName?: string;
  issueIdentifier?: string;
  onClick: () => void;
}

export function ArtifactCard({ artifact, agentName, issueIdentifier, onClick }: Props) {
  const d = artifact.data;
  const sizeStr =
    d.byteSize < 1024 ? `${d.byteSize} B`
    : d.byteSize < 1024 * 1024 ? `${(d.byteSize / 1024).toFixed(1)} KB`
    : `${(d.byteSize / (1024 * 1024)).toFixed(1)} MB`;

  const timeAgo = getTimeAgo(artifact.createdAt);

  return (
    <div
      onClick={onClick}
      style={{
        padding: "12px 16px",
        border: "1px solid #333",
        borderRadius: "6px",
        cursor: "pointer",
        marginBottom: "8px",
        transition: "border-color 0.15s",
      }}
      onMouseEnter={(e) => (e.currentTarget.style.borderColor = "#555")}
      onMouseLeave={(e) => (e.currentTarget.style.borderColor = "#333")}
    >
      <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
        <span style={{ fontSize: "18px" }}>{TYPE_ICONS[d.artifactType] ?? "📦"}</span>
        <span style={{ fontWeight: 600, color: "#eee", flex: 1 }}>{d.name}</span>
        <span style={{ fontSize: "12px", color: "#666" }}>{sizeStr}</span>
      </div>
      <div style={{ fontSize: "12px", color: "#888", marginTop: "4px" }}>
        {agentName ?? d.agentId.slice(0, 8)} {issueIdentifier ? `· ${issueIdentifier}` : ""} · {timeAgo}
      </div>
      {d.tags.length > 0 && (
        <div style={{ display: "flex", gap: "4px", marginTop: "6px", flexWrap: "wrap" }}>
          {d.tags.map((tag) => (
            <span key={tag} style={{ fontSize: "11px", padding: "1px 6px", borderRadius: "3px", backgroundColor: "rgba(99,102,241,0.2)", color: "#818cf8" }}>
              {tag}
            </span>
          ))}
        </div>
      )}
      <div style={{ fontSize: "11px", color: "#666", marginTop: "4px" }}>
        {VIS_ICONS[d.visibility]} {d.visibility}
        {d.source === "tool_upload" ? " · uploaded" : " · scanned"}
      </div>
    </div>
  );
}

function getTimeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}
