import { ImageResponse } from "next/og";

// Social share card. Branding chrome only (no live status faked here): the
// wordmark, the instrument subtitle, and a decorative heartbeat trace in the
// signal colour. Generated via next/og with the built-in font (no external
// fetch) so the build stays offline-safe.
export const alt = "Pulse. Mission control. One heartbeat per system.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const beat = "h80 l20 -55 l16 100 l14 -45 h130 ";
const d = "M0 80 " + beat.repeat(4);
const traceSvg =
  `<svg xmlns='http://www.w3.org/2000/svg' width='1040' height='160' viewBox='0 0 1040 160'>` +
  `<path d='${d}' fill='none' stroke='#3ee0a1' stroke-width='4' ` +
  `stroke-linecap='round' stroke-linejoin='round'/></svg>`;
const trace = `data:image/svg+xml,${encodeURIComponent(traceSvg)}`;

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#07080a",
          color: "#E6E7EA",
          padding: "72px 80px",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
          <div style={{ fontSize: 150, fontWeight: 800, letterSpacing: -3 }}>PULSE</div>
          <div style={{ fontSize: 28, color: "#8b95a1", letterSpacing: 6 }}>MC.01</div>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={trace} width={1040} height={160} alt="" />
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            fontSize: 30,
            color: "#8b95a1",
            letterSpacing: 6,
          }}
        >
          <div>HEARTBEAT MONITOR</div>
          <div>ONE HEARTBEAT PER SYSTEM</div>
        </div>
      </div>
    ),
    { ...size }
  );
}
