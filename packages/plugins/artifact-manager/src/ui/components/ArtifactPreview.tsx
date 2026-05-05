import { usePluginData, usePluginAction } from "@paperclipai/plugin-sdk/ui";
import { MarkdownRenderer } from "../renderers/MarkdownRenderer.js";
import { CodeRenderer } from "../renderers/CodeRenderer.js";
import { NotebookRenderer } from "../renderers/NotebookRenderer.js";
import { ImageRenderer } from "../renderers/ImageRenderer.js";
import { CsvRenderer } from "../renderers/CsvRenderer.js";
import { JsonRenderer } from "../renderers/JsonRenderer.js";
import { YamlRenderer } from "../renderers/YamlRenderer.js";
import { PdfRenderer } from "../renderers/PdfRenderer.js";
import { BinaryFallback } from "../renderers/BinaryFallback.js";

interface Props {
  artifactId: string;
  companyId: string;
  onClose: () => void;
  onDeleted: () => void;
}

export function ArtifactPreview({ artifactId, companyId, onClose, onDeleted }: Props) {
  const { data, loading, error } = usePluginData<{
    artifact: { id: string; data: any; createdAt: string } | null;
    content: string | null;
    previewable: boolean;
  }>("artifacts.preview", { companyId, artifactId });

  const deleteAction = usePluginAction("artifacts.delete");

  if (loading) return <div style={{ padding: "2rem", color: "#888" }}>Loading preview...</div>;
  if (error || !data?.artifact) return <div style={{ padding: "2rem", color: "#ef4444" }}>Failed to load artifact</div>;

  const { artifact, content, previewable } = data;
  const d = artifact.data;

  async function handleDelete() {
    if (!confirm(`Delete ${d.name}?`)) return;
    await deleteAction({ companyId, artifactId });
    onDeleted();
  }

  function renderContent() {
    if (!previewable || content === null) {
      return <BinaryFallback name={d.name} byteSize={d.byteSize} contentType={d.contentType} />;
    }
    switch (d.artifactType) {
      case "markdown": return <MarkdownRenderer content={content} />;
      case "code": return <CodeRenderer content={content} filename={d.name} />;
      case "notebook": return <NotebookRenderer content={content} />;
      case "csv": return <CsvRenderer content={content} />;
      case "json": return <JsonRenderer content={content} />;
      case "yaml": return <YamlRenderer content={content} />;
      case "image": return <ImageRenderer src={`data:${d.contentType};base64,${btoa(content)}`} name={d.name} />;
      case "pdf": return <PdfRenderer src={`data:application/pdf;base64,${btoa(content)}`} name={d.name} />;
      default: return <BinaryFallback name={d.name} byteSize={d.byteSize} contentType={d.contentType} />;
    }
  }

  return (
    <div style={{ position: "fixed", top: 0, right: 0, width: "50vw", height: "100vh", backgroundColor: "#111", borderLeft: "1px solid #333", zIndex: 1000, display: "flex", flexDirection: "column", overflow: "hidden" }}>
      <div style={{ padding: "12px 16px", borderBottom: "1px solid #333", display: "flex", alignItems: "center", gap: "12px" }}>
        <div style={{ flex: 1 }}>
          <div style={{ fontWeight: 600, color: "#eee" }}>{d.name}</div>
          <div style={{ fontSize: "12px", color: "#888" }}>{d.artifactType} · {d.contentType} · {new Date(artifact.createdAt).toLocaleString()}</div>
        </div>
        <button onClick={onClose} style={{ background: "none", border: "none", color: "#888", cursor: "pointer", fontSize: "18px" }}>✕</button>
      </div>
      <div style={{ flex: 1, overflow: "auto" }}>
        {renderContent()}
      </div>
      <div style={{ padding: "8px 16px", borderTop: "1px solid #333", display: "flex", gap: "8px" }}>
        <button onClick={handleDelete} style={{ padding: "6px 12px", borderRadius: "4px", border: "1px solid #444", backgroundColor: "transparent", color: "#ef4444", cursor: "pointer", fontSize: "13px" }}>
          Delete
        </button>
      </div>
    </div>
  );
}
