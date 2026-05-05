import { useMemo } from "react";

export function CsvRenderer({ content }: { content: string }) {
  const { headers, rows } = useMemo(() => {
    const lines = content.split("\n").filter((l) => l.trim());
    if (lines.length === 0) return { headers: [], rows: [] };
    const headers = lines[0].split(",").map((h) => h.trim().replace(/^"|"$/g, ""));
    const rows = lines.slice(1, 101).map((line) =>
      line.split(",").map((cell) => cell.trim().replace(/^"|"$/g, "")),
    );
    return { headers, rows };
  }, [content]);

  return (
    <div style={{ padding: "1rem", overflow: "auto" }}>
      <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "13px" }}>
        <thead>
          <tr>
            {headers.map((h, i) => (
              <th key={i} style={{ padding: "6px 10px", textAlign: "left", borderBottom: "2px solid #444", color: "#ccc", fontWeight: 600 }}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i} style={{ backgroundColor: i % 2 === 0 ? "transparent" : "rgba(255,255,255,0.03)" }}>
              {row.map((cell, j) => (
                <td key={j} style={{ padding: "4px 10px", borderBottom: "1px solid #333", color: "#aaa" }}>
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {rows.length >= 100 && (
        <div style={{ padding: "0.5rem", fontSize: "12px", color: "#888" }}>Showing first 100 rows</div>
      )}
    </div>
  );
}
