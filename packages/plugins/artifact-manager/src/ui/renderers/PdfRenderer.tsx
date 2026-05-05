export function PdfRenderer({ src, name }: { src: string; name: string }) {
  return (
    <div style={{ padding: "1rem", height: "80vh" }}>
      <iframe
        src={src}
        title={name}
        style={{ width: "100%", height: "100%", border: "none", borderRadius: "4px" }}
      />
    </div>
  );
}
