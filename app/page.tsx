import { getSystemsWithStatus } from "@/lib/systems";
import { SystemCard } from "@/components/SystemCard";
import { LiveClock } from "@/components/StatusDot";
import type { DerivedStatus, SystemStatus } from "@/lib/types";

export const dynamic = "force-dynamic";

const REV = "0.1.0";

// One PQRST heartbeat cycle (120 wide), repeated five times across the 600-unit
// scope. Baseline y=60: flat, P bump, sharp QRS spike, rounded T wave.
const CYCLE = "h22 q8 -16 16 0 h10 l3 7 l5 -56 l5 70 l3 -21 h12 q11 -22 22 0 h22 ";
const PQRST = "M0 60 " + CYCLE.repeat(5);

function jakartaClock(d: Date): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Jakarta",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).format(d);
}

// The scope is CH0 . SYS.SELF: it reflects Pulse's OWN heartbeat, matched from
// the fetched data. It never reacts to other systems (that would be dishonest);
// if self cannot be identified it stays grey and flat, never a faked beat.
function selfStatus(systems: SystemStatus[]): DerivedStatus {
  const self = systems.find(
    (s) => s.system.id.toLowerCase() === "pulse" || s.system.name.toLowerCase() === "pulse"
  );
  return self?.derived ?? "unknown";
}

export default async function Dashboard() {
  const systems = await getSystemsWithStatus();
  const now = new Date();

  const down = systems.filter((s) => s.derived === "down" || s.derived === "error").length;
  const stale = systems.filter((s) => s.derived === "stale").length;

  const summary =
    down > 0
      ? { word: `${down} DOWN`, kind: "down" as const }
      : stale > 0
        ? { word: `${stale} STALE`, kind: "stale" as const }
        : { word: "ALL CLEAR", kind: "up" as const };

  const self = selfStatus(systems);
  const scopeKind = self === "error" ? "down" : self; // error shares the down visuals
  const beating = self === "up" || self === "stale";

  const renderTime = jakartaClock(now);
  const build = (process.env.VERCEL_GIT_COMMIT_SHA ?? "local").slice(0, 7);
  const region = process.env.VERCEL_REGION ?? "dev";
  const total = String(systems.length).padStart(2, "0");

  return (
    <main className="board-wrap">
      <article className="board">
        <span className="fid tl" aria-hidden="true" />
        <span className="fid tr" aria-hidden="true" />
        <span className="fid bl" aria-hidden="true" />
        <span className="fid br" aria-hidden="true" />

        <header className="hd">
          <div>
            <h1 className="wm">
              PULSE<sup aria-hidden="true">MC.01</sup>
            </h1>
            <p className="boot">HEARTBEAT MONITOR / ONLINE</p>
          </div>
          <div className="sum">
            <div className={`sumbig r-${summary.kind}`}>{summary.word}</div>
            <div className="sumsub">
              {total} / {total} CHANNELS
            </div>
            <div className="clk">
              <LiveClock initial={renderTime} /> WIB
            </div>
          </div>
        </header>

        <section className={`sc sc--${scopeKind}`} aria-hidden="true">
          <div className="grat" />
          <div className="axh" />
          <div className="axv" />
          <div className="axh-t" />
          <div className="axv-t" />
          <span className="trig" />
          <svg className="wave" viewBox="0 0 600 120" preserveAspectRatio="none">
            {beating ? (
              <>
                <path className="ghost" d={PQRST} />
                <path className="live" d={PQRST} />
              </>
            ) : (
              <path className="flat" d="M0 60 H600" />
            )}
          </svg>
          {beating && <div className="cursor" />}
          <div className="vig" />
          <span className="an tl">CH0 · SYS.SELF</span>
          <span className="an tr">200 ms / DIV</span>
          <span className="an bl">TRIG ▲ {beating ? "AUTO" : "LOST"}</span>
          <span className="an br">1.0 V / DIV · DC</span>
        </section>

        <div className="cols" aria-hidden="true">
          <div>CH</div>
          <div>SYSTEM</div>
          <div>SIGNAL</div>
          <div className="r">STATUS / AGE</div>
        </div>

        <ul className="chan-list">
          {systems.map((s, i) => (
            <SystemCard key={s.system.id} status={s} index={i + 1} />
          ))}
          <li className="chan chan--reserved" aria-hidden="true">
            <span className="chan-no">CH.{String(systems.length + 1).padStart(2, "0")}</span>
            <div className="chan-id">
              <span className="chan-name">UNASSIGNED</span>
              <span className="chan-meta">RESERVED SLOT</span>
            </div>
            <div className="chan-signal dash">. . . . . .</div>
            <div className="readout r-unknown">
              <span className="word">IDLE</span>
            </div>
          </li>
        </ul>

        <div className="tb">
          <div className="tb-cell">
            <div className="tb-k">BUILD</div>
            <div className="tb-v">{build}</div>
          </div>
          <div className="tb-cell">
            <div className="tb-k">REGION</div>
            <div className="tb-v">{region}</div>
          </div>
          <div className="tb-cell">
            <div className="tb-k">LAST SWEEP</div>
            <div className="tb-v">{renderTime}</div>
          </div>
          <div className="tb-cell">
            <div className="tb-k">REV</div>
            <div className="tb-v">{REV}</div>
          </div>
          <div className="tb-cell">
            <div className="tb-k">SHEET</div>
            <div className="tb-v">1 / 1</div>
          </div>
        </div>
      </article>
    </main>
  );
}
