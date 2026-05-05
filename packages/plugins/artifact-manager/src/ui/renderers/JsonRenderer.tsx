import { useMemo } from "react";

export function JsonRenderer({ content }: { content: string }) {
  const formatted = useMemo(() => {
    try {
      return JSON.stringify(JSON.parse(content), null, 2);
    } catch {
      return content;
    }
  }, [content]);

  return (
    <pre style={{ padding: "1rem", backgroundColor: "#1e1e1e", color: "#d4d4d4", borderRadius: "4px", overflow: "auto", fontSize: "13px", lineHeight: 1.5 }}>
      <code>{formatted}</code>
    </pre>
  );
}
