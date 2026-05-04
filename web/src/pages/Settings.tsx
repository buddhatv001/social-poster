import { useState } from "react";
import { api } from "../lib/api";
import { Button, Card } from "../components/ui";

export default function Settings() {
  const [tgOut, setTgOut] = useState<string | null>(null);
  const [tickOut, setTickOut] = useState<string | null>(null);

  async function testTelegram() {
    setTgOut("Sending…");
    try { const r = await api.post("/settings/test-telegram"); setTgOut(r.data?.ok ? "Sent ✓" : "Failed"); }
    catch { setTgOut("Failed"); }
  }
  async function tickNow() {
    setTickOut("Running…");
    try { const r = await api.post("/settings/tick-now"); setTickOut(JSON.stringify(r.data)); }
    catch (e: any) { setTickOut("Failed: " + (e?.message ?? String(e))); }
  }

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-semibold">Settings</h1>
      <Card>
        <h3 className="font-semibold mb-2">Telegram</h3>
        <p className="text-sm text-zinc-400 mb-2">Send a test message to confirm bot token + chat id.</p>
        <Button onClick={testTelegram}>Send test message</Button>
        {tgOut && <p className="text-sm mt-2 text-zinc-300">{tgOut}</p>}
      </Card>
      <Card>
        <h3 className="font-semibold mb-2">Scheduler</h3>
        <p className="text-sm text-zinc-400 mb-2">Process all due posts immediately.</p>
        <Button onClick={tickNow}>Run scheduler tick</Button>
        {tickOut && <pre className="text-xs mt-2 bg-zinc-950 border border-zinc-800 rounded p-2 overflow-x-auto">{tickOut}</pre>}
      </Card>
      <Card>
        <h3 className="font-semibold mb-2">External REST API</h3>
        <p className="text-sm text-zinc-400">Send <code className="text-indigo-300">POST /api/external/post</code> with header <code className="text-indigo-300">X-Api-Key</code> set to <code>EXTERNAL_API_KEY</code>.</p>
        <pre className="text-xs mt-2 bg-zinc-950 border border-zinc-800 rounded p-2 overflow-x-auto">
{`POST /api/external/post
X-Api-Key: <EXTERNAL_API_KEY>
Content-Type: application/json

{
  "platform": "twitter",
  "message": "MOTY 2026 voting opens today!",
  "accountIds": [12, 34, 56],
  "scheduledAt": "2026-05-04T18:00:00Z"
}`}
        </pre>
      </Card>
    </div>
  );
}
