import { ImageResponse } from "next/og";

// Branded favicon: a single emerald heartbeat trace on the near-black board.
// Generated via next/og (Satori) so it bundles at build with no external fetch.
export const size = { width: 32, height: 32 };
export const contentType = "image/png";

const svg =
  "<svg xmlns='http://www.w3.org/2000/svg' width='32' height='32' viewBox='0 0 32 32'>" +
  "<path d='M2 16 H9 l2.5 -9 l4 18 l3 -9 H30' fill='none' stroke='#3ee0a1' " +
  "stroke-width='2.4' stroke-linecap='round' stroke-linejoin='round'/></svg>";
const trace = `data:image/svg+xml,${encodeURIComponent(svg)}`;

export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#07080a",
          borderRadius: 6,
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={trace} width={32} height={32} alt="" />
      </div>
    ),
    { ...size }
  );
}
