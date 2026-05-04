import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api, fmtDate, PLATFORM_LABEL, Platform } from "../lib/api";
import { Badge, Button, Card } from "../components/ui";
import { ChevronLeft, ChevronRight } from "lucide-react";

const STATUS_COLOR: Record<string, "indigo" | "emerald" | "red" | "amber" | "zinc"> = {
  pending: "indigo", running: "amber", succeeded: "emerald", failed: "red", cancelled: "zinc",
};

export default function CalendarPage() {
  const [cursor, setCursor] = useState(() => {
    const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(1); return d;
  });
  const monthStart = cursor;
  const monthEnd = new Date(cursor); monthEnd.setMonth(monthEnd.getMonth() + 1);

  const { data: posts = [] } = useQuery({
    queryKey: ["schedules-cal", cursor.toISOString()],
    queryFn: async () => (await api.get("/schedules", {
      params: { fromDate: monthStart.toISOString(), toDate: monthEnd.toISOString(), limit: 5000 },
    })).data,
  });

  const byDay = useMemo(() => {
    const m = new Map<string, any[]>();
    for (const p of posts) {
      const d = new Date(p.scheduled_at).toISOString().slice(0, 10);
      const arr = m.get(d) ?? []; arr.push(p); m.set(d, arr);
    }
    return m;
  }, [posts]);

  const days = useMemo(() => buildMonth(cursor), [cursor]);

  return (
    <div className="space-y-5">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Calendar</h1>
          <p className="text-sm text-zinc-400">{cursor.toLocaleString(undefined, { month: "long", year: "numeric" })}</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setCursor(addMonths(cursor, -1))}><ChevronLeft className="h-3.5 w-3.5" /> Prev</Button>
          <Button variant="outline" onClick={() => setCursor(addMonths(cursor, 1))}>Next <ChevronRight className="h-3.5 w-3.5" /></Button>
        </div>
      </div>

      <Card>
        <div className="grid grid-cols-7 text-center text-xs uppercase text-zinc-400 mb-2">
          {["Sun","Mon","Tue","Wed","Thu","Fri","Sat"].map((d) => <div key={d}>{d}</div>)}
        </div>
        <div className="grid grid-cols-7 gap-1">
          {days.map((d, i) => {
            const key = d.toISOString().slice(0, 10);
            const inMonth = d.getMonth() === cursor.getMonth();
            const list = byDay.get(key) ?? [];
            return (
              <div key={i} className={"min-h-[110px] rounded border " + (inMonth ? "border-zinc-800 bg-zinc-950" : "border-zinc-900 bg-zinc-950/40 opacity-50")}>
                <div className="text-[10px] text-zinc-500 px-1.5 pt-1">{d.getDate()}</div>
                <div className="p-1 space-y-1">
                  {list.slice(0, 4).map((p: any) => (
                    <div key={p.id} className="text-[10px] truncate">
                      <Badge color={STATUS_COLOR[p.status] ?? "zinc"}>{PLATFORM_LABEL[p.platform as Platform] ?? p.platform}</Badge>
                      <span className="ml-1 text-zinc-400">{new Date(p.scheduled_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
                    </div>
                  ))}
                  {list.length > 4 && <div className="text-[10px] text-zinc-500">+{list.length - 4} more</div>}
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      <Card>
        <h3 className="font-semibold mb-2">Upcoming pending</h3>
        <table className="w-full text-sm">
          <thead className="text-zinc-400 text-xs uppercase">
            <tr><th className="text-left">When</th><th className="text-left">Platform</th><th className="text-left">Account</th><th className="text-left">Caption</th><th>Status</th></tr>
          </thead>
          <tbody>
            {posts.filter((p: any) => p.status === "pending").slice(0, 50).map((p: any) => (
              <tr key={p.id} className="border-t border-zinc-900">
                <td className="py-1.5">{fmtDate(p.scheduled_at)}</td>
                <td>{PLATFORM_LABEL[p.platform as Platform] ?? p.platform}</td>
                <td>#{p.account_id}</td>
                <td className="truncate max-w-md">{p.caption}</td>
                <td><Badge color={STATUS_COLOR[p.status]}>{p.status}</Badge></td>
              </tr>
            ))}
            {posts.length === 0 && <tr><td colSpan={5} className="text-center text-zinc-500 py-3">No scheduled posts.</td></tr>}
          </tbody>
        </table>
      </Card>
    </div>
  );
}

function addMonths(d: Date, n: number) { const x = new Date(d); x.setMonth(x.getMonth() + n); return x; }
function buildMonth(start: Date) {
  const first = new Date(start);
  first.setDate(1);
  const startGrid = new Date(first);
  startGrid.setDate(1 - first.getDay());
  const days: Date[] = [];
  for (let i = 0; i < 42; i++) {
    const d = new Date(startGrid); d.setDate(startGrid.getDate() + i); days.push(d);
  }
  return days;
}
