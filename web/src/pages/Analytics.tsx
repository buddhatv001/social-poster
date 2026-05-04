import { useQuery } from "@tanstack/react-query";
import { api, PLATFORM_LABEL, Platform } from "../lib/api";
import { Card } from "../components/ui";

export default function Analytics() {
  const { data: stats = [] } = useQuery({
    queryKey: ["platform-stats"],
    queryFn: async () => (await api.get("/insights/platform-stats", { params: { days: 7 } })).data,
  });
  type Row = { platform: Platform; status: string; c: number };
  const grouped = new Map<Platform, { ok: number; failed: number; pending: number }>();
  for (const s of stats as Row[]) {
    const cur = grouped.get(s.platform) ?? { ok: 0, failed: 0, pending: 0 };
    if (s.status === "succeeded") cur.ok += s.c;
    else if (s.status === "failed") cur.failed += s.c;
    else cur.pending += s.c;
    grouped.set(s.platform, cur);
  }
  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-semibold">Analytics — last 7 days</h1>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {Array.from(grouped.entries()).map(([p, v]) => {
          const total = v.ok + v.failed;
          const rate = total > 0 ? Math.round((v.ok / total) * 100) : 0;
          return (
            <Card key={p}>
              <div className="flex items-center justify-between mb-2">
                <h3 className="font-semibold">{PLATFORM_LABEL[p] ?? p}</h3>
                <span className="text-2xl font-semibold tabular-nums">{rate}%</span>
              </div>
              <div className="text-xs text-zinc-400 mb-1">Success rate</div>
              <div className="h-2 rounded bg-zinc-800 overflow-hidden">
                <div className="h-full bg-emerald-500" style={{ width: `${rate}%` }} />
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
                <div><div className="text-zinc-500">OK</div><div className="text-emerald-400 text-base font-semibold">{v.ok}</div></div>
                <div><div className="text-zinc-500">Failed</div><div className="text-red-400 text-base font-semibold">{v.failed}</div></div>
                <div><div className="text-zinc-500">Pending</div><div className="text-indigo-400 text-base font-semibold">{v.pending}</div></div>
              </div>
            </Card>
          );
        })}
        {grouped.size === 0 && <Card><p className="text-sm text-zinc-500 text-center py-4">No data yet.</p></Card>}
      </div>
    </div>
  );
}
