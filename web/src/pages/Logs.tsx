import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api, fmtDate, PLATFORMS, PLATFORM_LABEL, Platform } from "../lib/api";
import { Badge, Card, Select } from "../components/ui";

export default function Logs() {
  const [platform, setPlatform] = useState("");
  const [level, setLevel] = useState("");
  const { data: logs = [] } = useQuery({
    queryKey: ["logs", platform, level],
    queryFn: async () => (await api.get("/insights/logs", { params: { platform: platform || undefined, level: level || undefined, limit: 500 } })).data,
    refetchInterval: 15_000,
  });

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-semibold">Logs</h1>
      <Card>
        <div className="flex gap-2">
          <Select value={platform} onChange={(e) => setPlatform(e.target.value)} className="w-44">
            <option value="">All platforms</option>
            {PLATFORMS.map((p) => <option key={p} value={p}>{PLATFORM_LABEL[p as Platform]}</option>)}
          </Select>
          <Select value={level} onChange={(e) => setLevel(e.target.value)} className="w-32">
            <option value="">All levels</option>
            <option value="info">Info</option>
            <option value="warn">Warn</option>
            <option value="error">Error</option>
          </Select>
        </div>
      </Card>
      <Card>
        <table className="w-full text-sm">
          <thead className="text-zinc-400 text-xs uppercase">
            <tr><th className="text-left">When</th><th className="text-left">Level</th><th className="text-left">Platform</th><th className="text-left">Acct</th><th className="text-left">Message</th></tr>
          </thead>
          <tbody>
            {logs.map((l: any) => (
              <tr key={l.id} className="border-t border-zinc-900 align-top">
                <td className="py-1.5 whitespace-nowrap text-zinc-400">{fmtDate(l.created_at)}</td>
                <td><Badge color={l.level === "error" ? "red" : l.level === "warn" ? "amber" : "indigo"}>{l.level}</Badge></td>
                <td>{PLATFORM_LABEL[l.platform as Platform] ?? l.platform}</td>
                <td>{l.account_id ? `#${l.account_id}` : "—"}</td>
                <td className="text-zinc-200">{l.message}</td>
              </tr>
            ))}
            {logs.length === 0 && <tr><td colSpan={5} className="text-center text-zinc-500 py-4">No logs yet.</td></tr>}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
