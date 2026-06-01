import { getSystemsWithStatus } from "@/lib/systems";
import { SystemCard } from "@/components/SystemCard";

export const dynamic = "force-dynamic";

export default async function Dashboard() {
  const systems = await getSystemsWithStatus();
  const down = systems.filter((s) => s.derived === "down" || s.derived === "error").length;
  return (
    <main className="min-h-screen bg-zinc-950 px-6 py-10 text-zinc-100">
      <header className="mx-auto mb-8 max-w-5xl">
        <h1 className="text-2xl font-bold tracking-tight">Pulse</h1>
        <p className="text-sm text-zinc-500">
          {systems.length} systems · {down === 0 ? "all clear" : `${down} need attention`}
        </p>
      </header>
      <section className="mx-auto grid max-w-5xl gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {systems.map((s) => (
          <SystemCard key={s.system.id} status={s} />
        ))}
      </section>
    </main>
  );
}
