import { useQuery } from "@tanstack/react-query";
import { api, PLATFORM_LABEL, Platform } from "../lib/api";
import { Card, CardTitle } from "../components/ui";
import { Users, Clock, CheckCircle2, AlertCircle } from "lucide-react";

export default function Dashboard() {
  const { data } = useQuery({
    queryKey: ["dashboard"],
    queryFn: async () => (await api.get("/insights/dashboard")).data,
    refetchInterval: 30_000,
  });
  const acctsByPlat: { platform: Platform; total: string; healthy: string }[] = data?.accountsByPlatform ?? [];
  const total = acctsByPlat.reduce((s, r) => s + Number(r.total), 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Dashboard</h1>
        <p className="text-zinc-400 text-sm">Live overview of your accounts, scheduled posts, and posting health for the MOTY 2026 campaign.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Stat title="Total accounts" value={total} icon={<Users className="h-4 w-4 text-indigo-400" />} sub="Across all platforms" />
        <Stat title="Scheduled (pending)" value={data?.scheduled ?? 0} icon={<Clock className="h-4 w-4 text-amber-400" />} sub={`${data?.running ?? 0} running`} />
        <Stat title="Successes (24h)" value={data?.successesLast24h ?? 0} icon={<CheckCircle2 className="h-4 w-4 text-emerald-400" />} />
        <Stat title="Failures (24h)" value={data?.failsLast24h ?? 0} icon={<AlertCircle className="h-4 w-4 text-red-400" />} />
      </div>

      <Card>
        <CardTitle>Accounts by platform</CardTitle>
        <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {acctsByPlat.length === 0 ? (
            <p className="text-zinc-500 text-sm col-span-full text-center py-6">No accounts yet. Add or import accounts on the Accounts page.</p>
          ) : (
            acctsByPlat.map((p) => (
              <div key={p.platform} className="rounded-md border border-zinc-800 px-3 py-2 flex items-center justify-between">
                <div>
                  <div className="text-sm font-medium">{PLATFORM_LABEL[p.platform] ?? p.platform}</div>
                  <div className="text-xs text-zinc-500">{p.healthy}/{p.total} healthy</div>
                </div>
                <div className="text-2xl font-semibold tabular-nums text-zinc-200">{p.total}</div>
              </div>
            ))
          )}
        </div>
      </Card>
    </div>
  );
}

function Stat({ title, value, icon, sub }: { title: string; value: number | string; icon: React.ReactNode; sub?: string }) {
  return (
    <Card>
      <div className="flex items-start justify-between">
        <div className="text-xs uppercase tracking-wider text-zinc-400">{title}</div>
        {icon}
      </div>
      <div className="mt-2 text-3xl font-semibold tabular-nums">{value}</div>
      {sub && <div className="mt-1 text-xs text-zinc-500">{sub}</div>}
    </Card>
  );
}
