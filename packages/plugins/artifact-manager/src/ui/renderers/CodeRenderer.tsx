import { useEffect, useState } from "react";

export function CodeRenderer({ content, filename }: { content: string; filename: string }) {
  return (
    <pre
      style={{
        padding: "1rem",
        backgroundColor: "#1e1e1e",
        color: "#d4d4d4",
        borderRadius: "4px",
        overflow: "auto",
        fontSize: "13px",
        lineHeight: 1.5,
        fontFamily: "monospace",
      }}
    >
      <code>{content}</code>
    </pre>
  );
}
