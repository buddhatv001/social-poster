import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "wouter";
import { api, fmtDate } from "../lib/api";
import { Button, Card, Input } from "../components/ui";
import { Plus } from "lucide-react";

export default function Campaigns() {
  const qc = useQueryClient();
  const [showAdd, setShowAdd] = useState(false);
  const [name, setName] = useState("");
  const [desc, setDesc] = useState("");
  const { data: campaigns = [] } = useQuery({
    queryKey: ["campaigns"],
    queryFn: async () => (await api.get("/campaigns")).data,
  });

  async function create() {
    await api.post("/campaigns", { name, description: desc });
    setName(""); setDesc(""); setShowAdd(false);
    qc.invalidateQueries({ queryKey: ["campaigns"] });
  }

  return (
    <div className="space-y-5">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Campaigns</h1>
          <p className="text-sm text-zinc-400">Group accounts and content rotation rules.</p>
        </div>
        <Button onClick={() => setShowAdd(true)}><Plus className="h-3.5 w-3.5" /> New campaign</Button>
      </div>

      {showAdd && (
        <Card>
          <div className="grid gap-3">
            <Input placeholder="Campaign name (e.g. MOTY 2026)" value={name} onChange={(e) => setName(e.target.value)} />
            <Input placeholder="Description" value={desc} onChange={(e) => setDesc(e.target.value)} />
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setShowAdd(false)}>Cancel</Button>
              <Button onClick={create} disabled={!name}>Create</Button>
            </div>
          </div>
        </Card>
      )}

      <div className="grid gap-3">
        {campaigns.map((c: any) => (
          <Link key={c.id} href={`/campaigns/${c.id}`}>
            <a>
              <Card className="hover:border-indigo-700/50 cursor-pointer">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-semibold">{c.name}</div>
                    <div className="text-sm text-zinc-400">{c.description || "—"}</div>
                  </div>
                  <div className="text-xs text-zinc-500">Created {fmtDate(c.created_at)}</div>
                </div>
              </Card>
            </a>
          </Link>
        ))}
        {campaigns.length === 0 && <Card><p className="text-sm text-zinc-500 text-center py-4">No campaigns yet.</p></Card>}
      </div>
    </div>
  );
}
