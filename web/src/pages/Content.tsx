import { useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api, fmtDate } from "../lib/api";
import { Button, Card } from "../components/ui";
import { Trash2, Upload } from "lucide-react";

export default function Content() {
  const qc = useQueryClient();
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const { data: assets = [] } = useQuery({
    queryKey: ["content"],
    queryFn: async () => (await api.get("/content")).data,
  });

  async function upload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    const fd = new FormData();
    fd.append("file", file);
    try {
      await api.post("/content", fd, { headers: { "Content-Type": "multipart/form-data" } });
      qc.invalidateQueries({ queryKey: ["content"] });
    } finally { setUploading(false); if (inputRef.current) inputRef.current.value = ""; }
  }
  async function remove(id: number) {
    if (!confirm("Delete this asset?")) return;
    await api.delete(`/content/${id}`);
    qc.invalidateQueries({ queryKey: ["content"] });
  }

  return (
    <div className="space-y-5">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Content library</h1>
          <p className="text-sm text-zinc-400">Upload images and videos to use across campaigns.</p>
        </div>
        <Button onClick={() => inputRef.current?.click()} disabled={uploading}>
          <Upload className="h-3.5 w-3.5" /> {uploading ? "Uploading…" : "Upload file"}
        </Button>
        <input ref={inputRef} type="file" hidden onChange={upload} />
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
        {assets.map((a: any) => (
          <Card key={a.id} className="p-3">
            <div className="aspect-square bg-zinc-950 rounded-md overflow-hidden grid place-items-center mb-2">
              {a.kind === "image" ? (
                <img src={a.url} className="w-full h-full object-cover" alt={a.filename} />
              ) : a.kind === "video" ? (
                <video src={a.url} className="w-full h-full object-cover" controls />
              ) : (
                <div className="text-zinc-500 text-xs">{a.mime_type}</div>
              )}
            </div>
            <div className="text-xs font-mono truncate">{a.filename}</div>
            <div className="text-[10px] text-zinc-500">{fmtDate(a.created_at)} • {(a.size_bytes / 1024).toFixed(0)} KB</div>
            <div className="mt-2 text-right">
              <Button variant="ghost" onClick={() => remove(a.id)}><Trash2 className="h-3.5 w-3.5 text-red-400" /></Button>
            </div>
          </Card>
        ))}
        {assets.length === 0 && <p className="col-span-full text-center text-sm text-zinc-500 py-8">No assets uploaded yet.</p>}
      </div>
    </div>
  );
}
