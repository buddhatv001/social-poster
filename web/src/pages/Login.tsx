import { useState } from "react";
import { useAuth } from "../lib/auth";
import { Button, Card, Input } from "../components/ui";
import { Rocket } from "lucide-react";

export default function Login() {
  const { login } = useAuth();
  const [u, setU] = useState("");
  const [p, setP] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    setBusy(true);
    const ok = await login(u, p);
    setBusy(false);
    if (!ok) setErr("Invalid credentials");
  }

  return (
    <div className="min-h-screen grid place-items-center bg-zinc-950 text-zinc-100">
      <Card className="w-[360px]">
        <div className="flex items-center gap-2 mb-4">
          <Rocket className="h-5 w-5 text-indigo-400" />
          <h1 className="font-semibold tracking-wide">Social Poster</h1>
        </div>
        <p className="text-sm text-zinc-400 mb-4">MOTY 2026 control center.</p>
        <form onSubmit={submit} className="space-y-3">
          <Input placeholder="Username" value={u} onChange={(e) => setU(e.target.value)} autoFocus />
          <Input type="password" placeholder="Password" value={p} onChange={(e) => setP(e.target.value)} />
          {err && <p className="text-red-400 text-sm">{err}</p>}
          <Button type="submit" disabled={busy} className="w-full">
            {busy ? "Signing in…" : "Sign in"}
          </Button>
        </form>
      </Card>
    </div>
  );
}
