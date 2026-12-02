import { ImageResponse } from "next/og";
import { MARK_DATA_URI } from "@/lib/brand";

export const alt = "Cloud Casebook: real-world cloud architecture, case by case";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: "80px",
          background: "#0b1f3a",
          color: "#f8fafc",
          gap: "36px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "32px" }}>
          <img src={MARK_DATA_URI} width={150} height={150} alt="" />
          <div style={{ display: "flex", fontSize: 88, fontWeight: 700, letterSpacing: "-2px" }}>
            <span style={{ fontWeight: 500 }}>Cloud</span>
            <span style={{ marginLeft: 22, color: "#7dd3fc" }}>Casebook</span>
          </div>
        </div>
        <div style={{ display: "flex", fontSize: 40, color: "#cbd5e1" }}>Real-world cloud architecture, case by case.</div>
        <div style={{ display: "flex", fontSize: 28, color: "#94a3b8" }}>
          Concepts · realistic implementations · interview practice for architects and developers
        </div>
      </div>
    ),
    size,
  );
}
