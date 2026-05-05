import { useState } from "react";

export function ImageRenderer({ src, name }: { src: string; name: string }) {
  const [zoomed, setZoomed] = useState(false);

  return (
    <div style={{ padding: "1rem", textAlign: "center" }}>
      <img
        src={src}
        alt={name}
        onClick={() => setZoomed(!zoomed)}
        style={{
          maxWidth: zoomed ? "100%" : "80%",
          maxHeight: zoomed ? "none" : "500px",
          cursor: "pointer",
          borderRadius: "4px",
          transition: "max-width 0.2s, max-height 0.2s",
        }}
      />
      <div style={{ fontSize: "12px", color: "#888", marginTop: "0.5rem" }}>
        {zoomed ? "Click to shrink" : "Click to expand"}
      </div>
    </div>
  );
}
