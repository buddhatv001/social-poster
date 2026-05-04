import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRoute, Link } from "wouter";
import { api, PLATFORMS, PLATFORM_LABEL, Platform } from "../lib/api";
import { Button, Card, Input, Select, Textarea, HealthBadge } from "../components/ui";
import { ChevronLeft, Trash2 } from "lucide-react";

export default function CampaignDetail() {
  const [, params] = useRoute("/campaigns/:id");
  const id = params?.id ? Number(params.id) : null;
  const qc = useQueryClient();
  const [capPlatform, setCapPlatform] = useState<Platform>("twitter");
  const [capText, setCapText] = useState("");
  const [planDate, setPlanDate] = useState(() => new Date().toISOString().slice(0, 10));

  const { data: detail } = useQuery({
    queryKey: ["campaign", id],
    queryFn: async () => (await api.get(`/campaigns/${id}`)).data,
    enabled: id != null,
  });
  const { data: accounts = [] } = useQuery({
    queryKey: ["accounts-all"],
    queryFn: async () => (await api.get("/accounts")).data,
  });

  if (id == null) return <p>Invalid id</p>;
  if (!detail) return <p>Loading…</p>;

  const assignedIds: number[] = (detail.accounts ?? []).map((a: any) => a.id);

  async function toggleAccount(accId: number) {
    const set = new Set(assignedIds);
    if (set.has(accId)) set.delete(accId); else set.add(accId);
    await api.post(`/campaigns/${id}/accounts`, { accountIds: Array.from(set) });
    qc.invalidateQueries({ queryKey: ["campaign", id] });
  }

  async function addCaption() {
    if (!capText.trim()) return;
    await api.post(`/campaigns/${id}/captions`, { platform: capPlatform, text: capText });
    setCapText("");
    qc.invalidateQueries({ queryKey: ["campaign", id] });
  }

  async function delCaption(capId: number) {
    await api.delete(`/campaigns/captions/${capId}`);
    qc.invalidateQueries({ queryKey: ["campaign", id] });
  }

  async function planDay(dryRun: boolean) {
    const r = await api.post(`/campaigns/${id}/plan-day`, { date: planDate, dryRun });
    alert(`Planned ${r.data.planned} posts for ${r.data.date}${dryRun ? " (dry run)" : ""}`);
    qc.invalidateQueries({ queryKey: ["dashboard"] });
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <Link href="/campaigns"><a className="text-zinc-400 hover:text-zinc-100 inline-flex items-center"><ChevronLeft className="h-4 w-4" /> Back</a></Link>
        <h1 className="text-2xl font-semibold">{detail.campaign.name}</h1>
      </div>

      <Card>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
          <div>
            <div className="text-xs text-zinc-400 mb-1">Plan date</div>
            <Input type="date" value={planDate} onChange={(e) => setPlanDate(e.target.value)} />
          </div>
          <Button variant="outline" onClick={() => planDay(true)}>Dry run</Button>
          <Button onClick={() => planDay(false)}>Plan day (insert into queue)</Button>
        </div>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card>
          <h3 className="font-semibold mb-3">Caption variants</h3>
          <div className="flex gap-2 mb-2">
            <Select value={capPlatform} onChange={(e) => setCapPlatform(e.target.value as Platform)} className="w-44">
              {PLATFORMS.map((p) => <option key={p} value={p}>{PLATFORM_LABEL[p]}</option>)}
            </Select>
            <Button onClick={addCaption}>Add</Button>
          </div>
          <Textarea rows={3} value={capText} onChange={(e) => setCapText(e.target.value)}
            placeholder="Vote for {name} in MOTY 2026! {link}" />
          <div className="mt-3 max-h-80 overflow-y-auto divide-y divide-zinc-800">
            {(detail.captions ?? []).map((c: any) => (
              <div key={c.id} className="py-2 flex items-start justify-between gap-2">
                <div>
                  <div className="text-xs text-zinc-400 uppercase">{PLATFORM_LABEL[c.platform as Platform] ?? c.platform}</div>
                  <div className="text-sm text-zinc-200 whitespace-pre-wrap">{c.text}</div>
                </div>
                <Button variant="ghost" onClick={() => delCaption(c.id)}><Trash2 className="h-3.5 w-3.5 text-red-400" /></Button>
              </div>
            ))}
            {(detail.captions ?? []).length === 0 && <p className="text-sm text-zinc-500 py-2">No caption variants yet.</p>}
          </div>
        </Card>

        <Card>
          <h3 className="font-semibold mb-3">Assigned accounts <span className="text-zinc-500 text-sm">({assignedIds.length})</span></h3>
          <div className="max-h-[420px] overflow-y-auto divide-y divide-zinc-800">
            {accounts.map((a: any) => {
              const on = assignedIds.includes(a.id);
              return (
                <label key={a.id} className="py-1.5 flex items-center gap-2 cursor-pointer hover:bg-zinc-900/40 px-1">
                  <input type="checkbox" checked={on} onChange={() => toggleAccount(a.id)} />
                  <span className="text-xs text-zinc-400 w-20">{PLATFORM_LABEL[a.platform as Platform] ?? a.platform}</span>
                  <span className="font-mono text-sm">@{a.username}</span>
                  <span className="ml-auto"><HealthBadge status={a.health_status} /></span>
                </label>
              );
            })}
          </div>
        </Card>
      </div>
    </div>
  );
}
