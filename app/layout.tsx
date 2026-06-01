import type { Metadata } from "next";
import { Martian_Mono, JetBrains_Mono } from "next/font/google";
import "./globals.css";

// Martian Mono: mechanical, wide. Carries labels, the wordmark, status words.
const martian = Martian_Mono({
  subsets: ["latin"],
  variable: "--font-label",
  display: "swap",
});

// JetBrains Mono: clean tabular figures. Carries data, metrics, ages, the clock.
const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-data",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://pulse-one-taupe.vercel.app"),
  title: "Pulse",
  description: "Mission control. One heartbeat per system.",
  openGraph: {
    title: "Pulse",
    description: "Mission control. One heartbeat per system.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${martian.variable} ${jetbrains.variable}`}>
      <body className="antialiased">{children}</body>
    </html>
  );
}
