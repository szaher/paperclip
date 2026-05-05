export function BinaryFallback({ name, byteSize, contentType }: { name: string; byteSize: number; contentType: string }) {
  const sizeStr =
    byteSize < 1024 ? `${byteSize} B`
    : byteSize < 1024 * 1024 ? `${(byteSize / 1024).toFixed(1)} KB`
    : `${(byteSize / (1024 * 1024)).toFixed(1)} MB`;

  return (
    <div style={{ padding: "2rem", textAlign: "center", color: "#888" }}>
      <div style={{ fontSize: "48px", marginBottom: "1rem" }}>📦</div>
      <div style={{ fontSize: "16px", fontWeight: 600, color: "#ccc" }}>{name}</div>
      <div style={{ fontSize: "13px", marginTop: "0.5rem" }}>{contentType} &middot; {sizeStr}</div>
      <div style={{ fontSize: "12px", marginTop: "1rem" }}>Preview not available. Use the download button.</div>
    </div>
  );
}
