import { ImageResponse } from "next/og";

export const alt = "Lingua: German reading practice with real articles, B1 to C2";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "center", padding: 90, background: "#fbfaf7", color: "#1b1d1a" }}>
        <div style={{ display: "flex", fontSize: 40, color: "#1f4d3a" }}>Lingua</div>
        <div style={{ display: "flex", marginTop: 32, fontSize: 76, lineHeight: 1.1 }}>Read real German. Keep the words you meet.</div>
        <div style={{ display: "flex", marginTop: 40, fontSize: 32, color: "#5a5e57" }}>German reading practice · B1 to C2</div>
      </div>
    ),
    size,
  );
}
