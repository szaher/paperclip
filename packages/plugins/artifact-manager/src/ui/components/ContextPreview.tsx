import { usePluginData } from "@paperclipai/plugin-sdk/ui";

interface Props {
  companyId: string;
  agentId: string;
  issueId?: string;
}

export function ContextPreview({ companyId, agentId, issueId }: Props) {
  const { data, loading } = usePluginData<{
    artifacts: Array<{ id: string; data: { name: string; artifactType: string; byteSize: number } }>;
    count: number;
    totalBytes: number;
  }>("context-rules.preview", { companyId, agentId, issueId });

  if (loading) return <div style={{ fontSize: "12px", color: "#888" }}>Computing context...</div>;
  if (!data) return null;

  const sizeStr =
    data.totalBytes < 1024 ? `${data.totalBytes} B`
    : data.totalBytes < 1024 * 1024 ? `${(data.totalBytes / 1024).toFixed(1)} KB`
    : `${(data.totalBytes / (1024 * 1024)).toFixed(1)} MB`;

  return (
    <div style={{ padding: "8px 12px", border: "1px solid #333", borderRadius: "6px", fontSize: "12px" }}>
      <div style={{ color: "#888", marginBottom: "6px" }}>
        Preview: <strong style={{ color: "#ccc" }}>{data.count} artifacts</strong> will be injected ({sizeStr})
      </div>
      {data.artifacts.map((a) => (
        <div key={a.id} style={{ color: "#aaa", padding: "2px 0" }}>
          · {a.data.name} ({(a.data.byteSize / 1024).toFixed(1)} KB)
        </div>
      ))}
    </div>
  );
}
