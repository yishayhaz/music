import { ImageResponse } from "next/og";

export const alt = "Melodle – Daily Piano Game";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        width: "100%",
        height: "100%",
        background: "#f7f6f0",
        color: "#242522",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", fontSize: 124, fontWeight: 700, letterSpacing: -7 }}>
        <svg width="112" height="112" viewBox="0 0 40 40" style={{ marginRight: 28 }}>
          <path d="M4 17v8m8-16v22m8-26v20m8-12v21m8-18v8" stroke="#ee5727" strokeWidth="5.5" strokeLinecap="round" />
        </svg>
        Melodle
      </div>
      <div style={{ fontSize: 44, marginBottom: 48 }}>The daily piano game</div>
      <svg width="720" height="210" viewBox="0 0 720 210">
        <rect width="720" height="210" rx="18" fill="#242522" />
        {Array.from({ length: 8 }, (_, i) => (
          <rect key={i} x={10 + i * 88} y="10" width="84" height="190" rx="8" fill={i === 4 ? "#ff8956" : "#fffefa"} />
        ))}
        {[1, 2, 4, 5, 6].map((i) => (
          <rect key={i} x={88 * i - 18} y="0" width="52" height="120" rx="6" fill="#242522" />
        ))}
      </svg>
    </div>,
    size,
  );
}
