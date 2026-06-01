"use client";

import { useEffect, useState } from "react";
import type { DerivedStatus } from "@/lib/types";

// Status readout: a corner tick glyph + the status WORD + age.
// The word is real text, so status never depends on colour alone (a11y).
export function StatusReadout({
  status,
  word,
  age,
}: {
  status: DerivedStatus;
  word: string;
  age: string;
}) {
  return (
    <div className={`readout r-${status}`}>
      <span className="tick" aria-hidden="true" />
      <span className="word">{word}</span>
      <span className="age">{age}</span>
    </div>
  );
}

function jakartaTime(d: Date): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Jakarta",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).format(d);
}

// Live wall clock, pinned to Asia/Jakarta so the "WIB" label is truthful for
// any viewer. Seeded with the server-render time to avoid a hydration mismatch,
// then ticks once mounted.
export function LiveClock({ initial }: { initial: string }) {
  const [t, setT] = useState(initial);
  useEffect(() => {
    const tick = () => setT(jakartaTime(new Date()));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);
  return (
    <span suppressHydrationWarning>{t}</span>
  );
}
