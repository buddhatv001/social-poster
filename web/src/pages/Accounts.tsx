import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api, fmtDate, PLATFORMS, PLATFORM_LABEL, Platform } from "../lib/api";
import { Button, Card, HealthBadge, Input, Select } from "../components/ui";
import { Plus, Trash2, Upload } from "lucide-react";

type Account = {
  id: number; platform: Platform; username: string; email: string | null;
  health_status: string; health_reason: string | null; enabled: boolean;
  posts_today: number; posts_total: number; last_posted_at: string | null;
};

export default function Accounts() {
  const qc = useQueryClient();
  const [platformFilter, setPlatformFilter] = useState<string>("");
  const [search, setSearch] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const [showImport, setShowImport] = useState(false);

  const { data: accounts = [], isLoading } = useQuery({
    queryKey: ["accounts", platformFilter, search],
    queryFn: async () => {
      const r = await api.get("/accounts", { params: { platform: platformFilter || undefined, search: search || undefined } });
      return r.data as Account[];
    },
  });

  async function remove(id: number) {
    if (!confirm("Delete this account?")) return;
    await api.delete(`/accounts/${id}`);
    qc.invalidateQueries({ queryKey: ["accounts"] });
  }

  return (
    <div className="space-y-5">
      <div className="flex items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Accounts</h1>
          <p className="text-sm text-zinc-400">{accounts.length} accounts loaded.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setShowImport(true)}><Upload className="h-3.5 w-3.5" /> Import CSV</Button>
          <Button onClick={() => setShowAdd(true)}><Plus className="h-3.5 w-3.5" /> Add account</Button>
        </div>
      </div>

      <Card>
        <div className="flex items-center gap-2">
          <Select value={platformFilter} onChange={(e) => setPlatformFilter(e.target.value)} className="w-44">
            <option value="">All platforms</option>
            {PLATFORMS.map((p) => <option key={p} value={p}>{PLATFORM_LABEL[p]}</option>)}
          </Select>
          <Input placeholder="Search username or email…" value={search} onChange={(e) => setSearch(e.target.value)} className="max-w-sm" />
        </div>
      </Card>

      <Card>
        {isLoading ? (
          <div className="text-sm text-zinc-500 py-6 text-center">Loading…</div>
        ) : (
          <div className="overflow-x-auto -mx-2">
            <table className="w-full text-sm">
              <thead className="text-zinc-400 text-xs uppercase tracking-wider">
                <tr><th className="text-left px-2 py-2">Platform</th><th className="text-left">Username</th><th className="text-left">Health</th><th className="text-right">Today</th><th className="text-right">Total</th><th className="text-left pl-3">Last posted</th><th></th></tr>
              </thead>
              <tbody>
                {accounts.map((a) => (
                  <tr key={a.id} className="border-t border-zinc-900 hover:bg-zinc-900/40">
                    <td className="px-2 py-2 text-zinc-300">{PLATFORM_LABEL[a.platform] ?? a.platform}</td>
                    <td className="font-mono text-zinc-200">@{a.username}</td>
                    <td><HealthBadge status={a.health_status} /></td>
                    <td className="text-right tabular-nums">{a.posts_today}</td>
                    <td className="text-right tabular-nums">{a.posts_total}</td>
                    <td className="pl-3 text-zinc-400">{fmtDate(a.last_posted_at)}</td>
                    <td className="text-right pr-2"><Button variant="ghost" onClick={() => remove(a.id)}><Trash2 className="h-3.5 w-3.5 text-red-400" /></Button></td>
                  </tr>
                ))}
                {accounts.length === 0 && (
                  <tr><td colSpan={7} className="text-center text-sm text-zinc-500 py-6">No accounts found.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {showAdd && <AddAccountModal onClose={() => { setShowAdd(false); qc.invalidateQueries({ queryKey: ["accounts"] }); }} />}
      {showImport && <ImportModal onClose={() => { setShowImport(false); qc.invalidateQueries({ queryKey: ["accounts"] }); }} />}
    </div>
  );
}

function AddAccountModal({ onClose }: { onClose: () => void }) {
  const [platform, setPlatform] = useState<Platform>("twitter");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [credsText, setCredsText] = useState("{\n  \"authToken\": \"\",\n  \"ct0\": \"\"\n}");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function save() {
    setErr(null);
    let credentials: any = {};
    try { credentials = JSON.parse(credsText || "{}"); } catch { setErr("Credentials JSON is invalid"); return; }
    setBusy(true);
    try {
      await api.post("/accounts", { platform, username, email, credentials });
      onClose();
    } catch (e: any) { setErr(e?.response?.data?.error ?? "save failed"); }
    finally { setBusy(false); }
  }

  return (
    <Modal onClose={onClose} title="Add account">
      <div className="space-y-3">
        <div>
          <Label>Platform</Label>
          <Select value={platform} onChange={(e) => setPlatform(e.target.value as Platform)}>
            {PLATFORMS.map((p) => <option key={p} value={p}>{PLATFORM_LABEL[p]}</option>)}
          </Select>
        </div>
        <div><Label>Username</Label><Input value={username} onChange={(e) => setUsername(e.target.value)} /></div>
        <div><Label>Email (optional)</Label><Input value={email} onChange={(e) => setEmail(e.target.value)} /></div>
        <div>
          <Label>Credentials JSON</Label>
          <textarea value={credsText} onChange={(e) => setCredsText(e.target.value)} rows={8}
            className="w-full font-mono text-xs rounded-md bg-zinc-950 border border-zinc-800 text-zinc-100 px-3 py-2" />
        </div>
        {err && <p className="text-red-400 text-sm">{err}</p>}
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button disabled={busy} onClick={save}>Save</Button>
        </div>
      </div>
    </Modal>
  );
}

function ImportModal({ onClose }: { onClose: () => void }) {
  const [platform, setPlatform] = useState<Platform>("twitter");
  const [csv, setCsv] = useState("");
  const [busy, setBusy] = useState(false);
  const [out, setOut] = useState<string | null>(null);

  async function run() {
    setBusy(true);
    setOut(null);
    try {
      const lines = csv.split(/\r?\n/).filter((l) => l.trim());
      if (lines.length === 0) { setOut("Empty CSV"); return; }
      const headers = lines[0].split(",").map((h) => h.trim());
      const rows = lines.slice(1).map((line) => {
        const cells = line.split(",");
        const obj: any = { credentials: {} };
        headers.forEach((h, i) => {
          const v = (cells[i] ?? "").trim();
          if (h === "username") obj.username = v;
          else if (h === "email") obj.email = v;
          else obj.credentials[h] = v;
        });
        return obj;
      });
      const r = await api.post("/accounts/import", { platform, rows });
      setOut(`Imported ${r.data.inserted} accounts.`);
    } catch (e: any) { setOut("Error: " + (e?.message ?? String(e))); }
    finally { setBusy(false); }
  }

  return (
    <Modal onClose={onClose} title="Import from CSV">
      <div className="space-y-3">
        <p className="text-xs text-zinc-400">First row must be column headers. Required: <code className="text-indigo-300">username</code>. Any other columns are stored as platform credentials (e.g. <code>authToken,ct0</code> for Twitter).</p>
        <div>
          <Label>Platform</Label>
          <Select value={platform} onChange={(e) => setPlatform(e.target.value as Platform)}>
            {PLATFORMS.map((p) => <option key={p} value={p}>{PLATFORM_LABEL[p]}</option>)}
          </Select>
        </div>
        <textarea value={csv} onChange={(e) => setCsv(e.target.value)} rows={10}
          placeholder="username,email,authToken,ct0&#10;alice,alice@example.com,xxx,yyy"
          className="w-full font-mono text-xs rounded-md bg-zinc-950 border border-zinc-800 text-zinc-100 px-3 py-2" />
        {out && <p className="text-sm text-zinc-300">{out}</p>}
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>Close</Button>
          <Button disabled={busy} onClick={run}>{busy ? "Importing…" : "Import"}</Button>
        </div>
      </div>
    </Modal>
  );
}

function Label({ children }: { children: React.ReactNode }) {
  return <div className="text-xs text-zinc-400 mb-1">{children}</div>;
}

function Modal({ children, title, onClose }: { children: React.ReactNode; title: string; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-4" onClick={onClose}>
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 w-[480px] max-w-full" onClick={(e) => e.stopPropagation()}>
        <h3 className="font-semibold mb-3">{title}</h3>
        {children}
      </div>
    </div>
  );
}
