import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

interface NotebookCell {
  cell_type: "code" | "markdown" | "raw";
  source: string[];
  outputs?: Array<{ text?: string[]; output_type: string; data?: Record<string, string[]> }>;
}

export function NotebookRenderer({ content }: { content: string }) {
  let cells: NotebookCell[] = [];
  try {
    const nb = JSON.parse(content);
    cells = nb.cells ?? [];
  } catch {
    return <div style={{ padding: "1rem", color: "#ef4444" }}>Invalid notebook format</div>;
  }

  return (
    <div style={{ padding: "1rem" }}>
      {cells.map((cell, i) => (
        <div key={i} style={{ marginBottom: "1rem", border: "1px solid #333", borderRadius: "4px" }}>
          <div
            style={{
              padding: "4px 8px",
              fontSize: "11px",
              color: "#888",
              backgroundColor: "#1a1a1a",
              borderBottom: "1px solid #333",
            }}
          >
            [{i + 1}] {cell.cell_type}
          </div>
          {cell.cell_type === "markdown" ? (
            <div style={{ padding: "0.5rem" }}>
              <ReactMarkdown remarkPlugins={[remarkGfm]}>{cell.source.join("")}</ReactMarkdown>
            </div>
          ) : (
            <pre style={{ margin: 0, padding: "0.5rem", backgroundColor: "#1e1e1e", color: "#d4d4d4", fontSize: "13px", overflow: "auto" }}>
              <code>{cell.source.join("")}</code>
            </pre>
          )}
          {cell.outputs?.map((out, j) => {
            const text = out.text?.join("") ?? out.data?.["text/plain"]?.join("") ?? "";
            return text ? (
              <pre key={j} style={{ margin: 0, padding: "0.5rem", backgroundColor: "#0d1117", color: "#8b949e", fontSize: "12px", borderTop: "1px solid #333" }}>
                {text}
              </pre>
            ) : null;
          })}
        </div>
      ))}
    </div>
  );
}
