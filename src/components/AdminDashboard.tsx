"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  CheckCircle2,
  Edit3,
  Eye,
  EyeOff,
  FileArchive,
  ImagePlus,
  Plus,
  Receipt,
  Ticket,
  Trash2,
  Upload,
} from "lucide-react";
import type { Dictionary, Locale } from "@/lib/i18n/dictionaries";
import { formatBytes, formatUsd, slugify } from "@/lib/format";

export interface AdminGameRecord {
  id: string;
  slug: string;
  published: boolean;
  featured: boolean;
  priceCents: number;
  category: keyof Dictionary["categories"];
  minPlayers: number;
  maxPlayers: number;
  playTimeMin: number;
  playTimeMax: number;
  minAge: number;
  craftDifficulty: keyof Dictionary["difficulty"];
  pageCount: number;
  paperFormat: string;
  titleEs: string;
  titleEn: string;
  taglineEs: string;
  taglineEn: string;
  descriptionEs: string;
  descriptionEn: string;
  componentsEs: string;
  componentsEn: string;
  coverImageUrl: string;
  galleryUrls: string[];
  fileKey: string | null;
  fileName: string | null;
  fileSizeBytes: number | null;
  fileVersion: string;
}

export interface AdminOrderRecord {
  id: string;
  orderNumber: string;
  buyerEmail: string;
  status: string;
  provider: string;
  totalCents: number;
  createdAt: string;
  items: { id: string; gameTitleSnapshot: string }[];
}

export interface AdminCodeRecord {
  id: string;
  code: string;
  gameId: string;
  maxUses: number;
  usedCount: number;
  active: boolean;
  game: { titleEs: string; titleEn: string };
}

const emptyForm = (): Omit<AdminGameRecord, "id"> => ({
  slug: "",
  published: true,
  featured: false,
  priceCents: 600,
  category: "STRATEGY",
  minPlayers: 1,
  maxPlayers: 4,
  playTimeMin: 20,
  playTimeMax: 45,
  minAge: 10,
  craftDifficulty: "EASY",
  pageCount: 12,
  paperFormat: "A4 / US Letter",
  titleEs: "",
  titleEn: "",
  taglineEs: "",
  taglineEn: "",
  descriptionEs: "",
  descriptionEn: "",
  componentsEs: "2 dados de 6 caras y lápiz",
  componentsEn: "2 six-sided dice and pencil",
  coverImageUrl: "/covers/bastion-solstice.svg",
  galleryUrls: [],
  fileKey: "",
  fileName: "",
  fileSizeBytes: null,
  fileVersion: "1.0",
});

export function AdminDashboard({
  locale,
  t,
  games,
  orders,
  codes,
  r2Ready,
}: {
  locale: Locale;
  t: Dictionary;
  games: AdminGameRecord[];
  orders: AdminOrderRecord[];
  codes: AdminCodeRecord[];
  r2Ready: boolean;
}) {
  const router = useRouter();
  const [tab, setTab] = useState<"games" | "orders" | "codes">("games");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<Omit<AdminGameRecord, "id">>(emptyForm());
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState<"cover" | "deliverable" | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  // Redeem code creation state
  const [newCode, setNewCode] = useState("");
  const [newCodeGameId, setNewCodeGameId] = useState(games[0]?.id ?? "");
  const [newCodeUses, setNewCodeUses] = useState(1);

  function startNew() {
    setEditingId(null);
    setForm(emptyForm());
    setShowForm(true);
    setMessage(null);
  }

  function startEdit(g: AdminGameRecord) {
    setEditingId(g.id);
    setForm({
      slug: g.slug,
      published: g.published,
      featured: g.featured,
      priceCents: g.priceCents,
      category: g.category,
      minPlayers: g.minPlayers,
      maxPlayers: g.maxPlayers,
      playTimeMin: g.playTimeMin,
      playTimeMax: g.playTimeMax,
      minAge: g.minAge,
      craftDifficulty: g.craftDifficulty,
      pageCount: g.pageCount,
      paperFormat: g.paperFormat,
      titleEs: g.titleEs,
      titleEn: g.titleEn,
      taglineEs: g.taglineEs,
      taglineEn: g.taglineEn,
      descriptionEs: g.descriptionEs,
      descriptionEn: g.descriptionEn,
      componentsEs: g.componentsEs,
      componentsEn: g.componentsEn,
      coverImageUrl: g.coverImageUrl,
      galleryUrls: g.galleryUrls,
      fileKey: g.fileKey ?? "",
      fileName: g.fileName ?? "",
      fileSizeBytes: g.fileSizeBytes,
      fileVersion: g.fileVersion,
    });
    setShowForm(true);
    setMessage(null);
  }

  async function uploadToR2(file: File, kind: "cover" | "deliverable") {
    const slug = slugify(form.slug || form.titleEn || form.titleEs || "game");
    setUploading(kind);
    setMessage(null);
    try {
      const presignRes = await fetch("/api/admin/upload-url", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind,
          fileName: file.name,
          contentType: file.type || "application/octet-stream",
          slug,
        }),
      });
      const presignData = (await presignRes.json()) as {
        uploadUrl?: string;
        fileKey?: string;
        publicUrl?: string;
        error?: string;
      };
      if (!presignRes.ok || !presignData.uploadUrl || !presignData.fileKey) {
        throw new Error(presignData.error || "Presign failed");
      }

      const putRes = await fetch(presignData.uploadUrl, {
        method: "PUT",
        headers: {
          "Content-Type": file.type || "application/octet-stream",
        },
        body: file,
      });
      if (!putRes.ok) {
        throw new Error("R2 upload failed");
      }

      if (kind === "cover" && presignData.publicUrl) {
        setForm((prev) => ({ ...prev, coverImageUrl: presignData.publicUrl! }));
      } else if (kind === "deliverable") {
        setForm((prev) => ({
          ...prev,
          fileKey: presignData.fileKey!,
          fileName: file.name,
          fileSizeBytes: file.size,
        }));
      }
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Upload error");
    } finally {
      setUploading(null);
    }
  }

  async function handleSaveGame(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage(null);

    try {
      const payload = {
        ...form,
        slug: form.slug.trim() || undefined,
        priceCents: Number.isFinite(form.priceCents) ? Math.max(0, Math.round(form.priceCents)) : 0,
        minPlayers: Number.isFinite(form.minPlayers) ? Math.max(1, Math.round(form.minPlayers)) : 1,
        maxPlayers: Number.isFinite(form.maxPlayers) ? Math.max(1, Math.round(form.maxPlayers)) : 1,
        playTimeMin: Number.isFinite(form.playTimeMin) ? Math.max(1, Math.round(form.playTimeMin)) : 15,
        playTimeMax: Number.isFinite(form.playTimeMax) ? Math.max(1, Math.round(form.playTimeMax)) : 30,
        minAge: Number.isFinite(form.minAge) ? Math.max(3, Math.round(form.minAge)) : 10,
        pageCount: Number.isFinite(form.pageCount) ? Math.max(1, Math.round(form.pageCount)) : 1,
        fileKey: form.fileKey?.trim() || null,
        fileName: form.fileName?.trim() || null,
      };
      const url = editingId
        ? `/api/admin/games/${editingId}`
        : "/api/admin/games";
      const method = editingId ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        throw new Error(data.error || "Save failed");
      }
      setShowForm(false);
      setEditingId(null);
      router.refresh();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Error");
    } finally {
      setSaving(false);
    }
  }

  async function togglePublished(g: AdminGameRecord) {
    await fetch(`/api/admin/games/${g.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ published: !g.published }),
    });
    router.refresh();
  }

  async function deleteGame(g: AdminGameRecord) {
    const res = await fetch(`/api/admin/games/${g.id}`, { method: "DELETE" });
    const data = (await res.json()) as { error?: string };
    if (!res.ok && data.error) {
      setMessage(data.error);
      return;
    }
    router.refresh();
  }

  async function handleCreateCode(e: React.FormEvent) {
    e.preventDefault();
    setMessage(null);
    const res = await fetch("/api/admin/codes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        code: newCode,
        gameId: newCodeGameId,
        maxUses: newCodeUses,
      }),
    });
    const data = (await res.json()) as { error?: string };
    if (!res.ok) {
      setMessage(data.error || "Error creating code");
      return;
    }
    setNewCode("");
    router.refresh();
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-3xl font-bold text-[var(--ink)]">
            {t.admin.title}
          </h1>
          <p className="mt-1 text-sm text-[var(--ink-muted)]">
            {t.admin.subtitle}
          </p>
        </div>

        <button
          type="button"
          onClick={startNew}
          className="inline-flex items-center gap-2 self-start rounded-xl bg-[var(--accent-terracotta)] px-4 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-[var(--accent-terracotta-dark)]"
        >
          <Plus className="h-4 w-4" />
          {t.admin.newGame}
        </button>
      </div>

      {!r2Ready && (
        <div className="mt-4 rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs text-amber-900">
          Cloudflare R2 no está configurado aún: puedes editar metadatos e indicar claves/URLs manualmente, o definir las variables `R2_*` para subir archivos ZIP/PDF directamente.
        </div>
      )}

      {message && (
        <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700">
          {message}
        </div>
      )}

      {/* Tabs */}
      <div className="mt-6 flex flex-wrap gap-2 border-b border-[var(--border-warm)] pb-3">
        <button
          type="button"
          onClick={() => setTab("games")}
          className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-semibold ${
            tab === "games"
              ? "bg-[var(--ink)] text-white"
              : "bg-[var(--bg-card)] text-[var(--ink-muted)]"
          }`}
        >
          <FileArchive className="h-4 w-4" />
          {t.admin.gamesTab} ({games.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("orders")}
          className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-semibold ${
            tab === "orders"
              ? "bg-[var(--ink)] text-white"
              : "bg-[var(--bg-card)] text-[var(--ink-muted)]"
          }`}
        >
          <Receipt className="h-4 w-4" />
          {t.admin.ordersTab} ({orders.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("codes")}
          className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-semibold ${
            tab === "codes"
              ? "bg-[var(--ink)] text-white"
              : "bg-[var(--bg-card)] text-[var(--ink-muted)]"
          }`}
        >
          <Ticket className="h-4 w-4" />
          {t.admin.codesTab} ({codes.length})
        </button>
      </div>

      {/* Create / Edit Modal or Inline Card */}
      {showForm && (
        <form
          onSubmit={handleSaveGame}
          className="mt-6 space-y-5 rounded-2xl border border-[var(--border-warm)] bg-[var(--bg-card)] p-6 shadow-sm"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-bold text-[var(--ink)]">
              {editingId ? t.admin.edit : t.admin.newGame}
            </h2>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="text-xs font-semibold text-[var(--ink-muted)] hover:text-[var(--ink)]"
            >
              Cancelar
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--ink-muted)]">
                Título (ES)
              </label>
              <input
                required
                value={form.titleEs}
                onChange={(e) => setForm({ ...form, titleEs: e.target.value })}
                className="w-full rounded-xl border border-[var(--border-warm)] bg-[var(--bg-paper)] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--ink-muted)]">
                Title (EN)
              </label>
              <input
                required
                value={form.titleEn}
                onChange={(e) => setForm({ ...form, titleEn: e.target.value })}
                className="w-full rounded-xl border border-[var(--border-warm)] bg-[var(--bg-paper)] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--ink-muted)]">
                Subtítulo (ES)
              </label>
              <input
                required
                value={form.taglineEs}
                onChange={(e) => setForm({ ...form, taglineEs: e.target.value })}
                className="w-full rounded-xl border border-[var(--border-warm)] bg-[var(--bg-paper)] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--ink-muted)]">
                Tagline (EN)
              </label>
              <input
                required
                value={form.taglineEn}
                onChange={(e) => setForm({ ...form, taglineEn: e.target.value })}
                className="w-full rounded-xl border border-[var(--border-warm)] bg-[var(--bg-paper)] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--ink-muted)]">
                Descripción (ES)
              </label>
              <textarea
                required
                rows={3}
                value={form.descriptionEs}
                onChange={(e) => setForm({ ...form, descriptionEs: e.target.value })}
                className="w-full rounded-xl border border-[var(--border-warm)] bg-[var(--bg-paper)] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--ink-muted)]">
                Description (EN)
              </label>
              <textarea
                required
                rows={3}
                value={form.descriptionEn}
                onChange={(e) => setForm({ ...form, descriptionEn: e.target.value })}
                className="w-full rounded-xl border border-[var(--border-warm)] bg-[var(--bg-paper)] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--ink-muted)]">
                Componentes necesarios (ES)
              </label>
              <input
                required
                value={form.componentsEs}
                onChange={(e) => setForm({ ...form, componentsEs: e.target.value })}
                className="w-full rounded-xl border border-[var(--border-warm)] bg-[var(--bg-paper)] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--ink-muted)]">
                Extra components (EN)
              </label>
              <input
                required
                value={form.componentsEn}
                onChange={(e) => setForm({ ...form, componentsEn: e.target.value })}
                className="w-full rounded-xl border border-[var(--border-warm)] bg-[var(--bg-paper)] px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-4">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--ink-muted)]">
                Slug URL
              </label>
              <input
                value={form.slug}
                onChange={(e) => setForm({ ...form, slug: e.target.value })}
                placeholder="auto-from-title"
                className="w-full rounded-xl border border-[var(--border-warm)] bg-[var(--bg-paper)] px-3 py-2 font-mono text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--ink-muted)]">
                Precio (USD $)
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={(form.priceCents / 100).toFixed(2)}
                onChange={(e) =>
                  setForm({
                    ...form,
                    priceCents: Math.max(0, Math.round(Number(e.target.value || 0) * 100)),
                  })
                }
                className="w-full rounded-xl border border-[var(--border-warm)] bg-[var(--bg-paper)] px-3 py-2 font-mono text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--ink-muted)]">
                Categoría
              </label>
              <select
                value={form.category}
                onChange={(e) =>
                  setForm({
                    ...form,
                    category: e.target.value as AdminGameRecord["category"],
                  })
                }
                className="w-full rounded-xl border border-[var(--border-warm)] bg-[var(--bg-paper)] px-3 py-2 text-sm"
              >
                {(Object.keys(t.categories) as Array<keyof Dictionary["categories"]>).map(
                  (k) => (
                    <option key={k} value={k}>
                      {t.categories[k]}
                    </option>
                  )
                )}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--ink-muted)]">
                Dificultad armado
              </label>
              <select
                value={form.craftDifficulty}
                onChange={(e) =>
                  setForm({
                    ...form,
                    craftDifficulty: e.target.value as AdminGameRecord["craftDifficulty"],
                  })
                }
                className="w-full rounded-xl border border-[var(--border-warm)] bg-[var(--bg-paper)] px-3 py-2 text-sm"
              >
                <option value="EASY">{t.difficulty.EASY}</option>
                <option value="MEDIUM">{t.difficulty.MEDIUM}</option>
                <option value="HARD">{t.difficulty.HARD}</option>
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-6">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--ink-muted)]">
                Min Jug.
              </label>
              <input
                type="number"
                min="1"
                value={form.minPlayers}
                onChange={(e) => setForm({ ...form, minPlayers: Number(e.target.value) })}
                className="w-full rounded-xl border border-[var(--border-warm)] bg-[var(--bg-paper)] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--ink-muted)]">
                Max Jug.
              </label>
              <input
                type="number"
                min="1"
                value={form.maxPlayers}
                onChange={(e) => setForm({ ...form, maxPlayers: Number(e.target.value) })}
                className="w-full rounded-xl border border-[var(--border-warm)] bg-[var(--bg-paper)] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--ink-muted)]">
                Min (min)
              </label>
              <input
                type="number"
                min="1"
                value={form.playTimeMin}
                onChange={(e) => setForm({ ...form, playTimeMin: Number(e.target.value) })}
                className="w-full rounded-xl border border-[var(--border-warm)] bg-[var(--bg-paper)] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--ink-muted)]">
                Max (min)
              </label>
              <input
                type="number"
                min="1"
                value={form.playTimeMax}
                onChange={(e) => setForm({ ...form, playTimeMax: Number(e.target.value) })}
                className="w-full rounded-xl border border-[var(--border-warm)] bg-[var(--bg-paper)] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--ink-muted)]">
                Páginas
              </label>
              <input
                type="number"
                min="1"
                value={form.pageCount}
                onChange={(e) => setForm({ ...form, pageCount: Number(e.target.value) })}
                className="w-full rounded-xl border border-[var(--border-warm)] bg-[var(--bg-paper)] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--ink-muted)]">
                Versión
              </label>
              <input
                value={form.fileVersion}
                onChange={(e) => setForm({ ...form, fileVersion: e.target.value })}
                className="w-full rounded-xl border border-[var(--border-warm)] bg-[var(--bg-paper)] px-3 py-2 font-mono text-sm"
              />
            </div>
          </div>

          {/* Media & Deliverable R2 Upload */}
          <div className="grid gap-4 rounded-xl border border-[var(--border-warm)] bg-[var(--bg-paper)] p-4 sm:grid-cols-2">
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-[var(--ink)]">
                URL de portada o subir a R2
              </label>
              <input
                required
                value={form.coverImageUrl}
                onChange={(e) => setForm({ ...form, coverImageUrl: e.target.value })}
                className="w-full rounded-xl border border-[var(--border-warm)] bg-white px-3 py-2 font-mono text-xs"
              />
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-warm)] bg-white px-3 py-1.5 text-xs font-semibold text-[var(--ink)] hover:bg-[var(--bg-linen)]">
                <ImagePlus className="h-3.5 w-3.5" />
                {uploading === "cover" ? "Subiendo..." : t.admin.uploadCover}
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) uploadToR2(f, "cover");
                  }}
                />
              </label>
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-semibold text-[var(--ink)]">
                Archivo descargable único (ZIP o PDF)
              </label>
              <input
                value={form.fileKey ?? ""}
                onChange={(e) => setForm({ ...form, fileKey: e.target.value })}
                placeholder="deliverables/slug/bundle.zip o sample://..."
                className="w-full rounded-xl border border-[var(--border-warm)] bg-white px-3 py-2 font-mono text-xs"
              />
              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-warm)] bg-white px-3 py-1.5 text-xs font-semibold text-[var(--ink)] hover:bg-[var(--bg-linen)]">
                  <Upload className="h-3.5 w-3.5" />
                  {uploading === "deliverable" ? "Subiendo..." : t.admin.uploadFile}
                  <input
                    type="file"
                    accept=".zip,.pdf,application/pdf,application/zip"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) uploadToR2(f, "deliverable");
                    }}
                  />
                </label>
                {form.fileName && (
                  <span className="font-mono text-[11px] text-[var(--accent-forest)]">
                    {form.fileName} ({formatBytes(form.fileSizeBytes)})
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-5 text-sm">
              <label className="inline-flex items-center gap-2 font-medium">
                <input
                  type="checkbox"
                  checked={form.published}
                  onChange={(e) => setForm({ ...form, published: e.target.checked })}
                />
                {t.admin.published}
              </label>
              <label className="inline-flex items-center gap-2 font-medium">
                <input
                  type="checkbox"
                  checked={form.featured}
                  onChange={(e) => setForm({ ...form, featured: e.target.checked })}
                />
                {t.catalog.featured}
              </label>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent-forest)] px-5 py-2.5 text-sm font-semibold text-white hover:opacity-95 disabled:opacity-60"
            >
              <CheckCircle2 className="h-4 w-4" />
              {t.admin.saveGame}
            </button>
          </div>
        </form>
      )}

      {/* Games Table */}
      {tab === "games" && (
        <div className="mt-6 overflow-x-auto rounded-2xl border border-[var(--border-warm)] bg-[var(--bg-card)]">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[var(--border-warm)] bg-[var(--bg-linen)]/60 text-xs uppercase text-[var(--ink-muted)]">
              <tr>
                <th className="px-4 py-3">Juego</th>
                <th className="px-4 py-3">Precio</th>
                <th className="px-4 py-3">Archivo</th>
                <th className="px-4 py-3">Estado</th>
                <th className="px-4 py-3 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-warm)]">
              {games.map((g) => (
                <tr key={g.id}>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <img
                        src={g.coverImageUrl}
                        alt={g.titleEs}
                        className="h-10 w-9 rounded-md border border-[var(--border-warm)] object-cover"
                      />
                      <div>
                        <p className="font-display font-bold text-[var(--ink)]">
                          {locale === "en" ? g.titleEn : g.titleEs}
                        </p>
                        <p className="font-mono text-[11px] text-[var(--ink-muted)]">
                          /{g.slug}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs font-semibold">
                    {formatUsd(g.priceCents, locale)}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-[var(--ink-muted)]">
                    v{g.fileVersion} · {g.fileName || "—"}
                  </td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => togglePublished(g)}
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        g.published
                          ? "bg-[var(--accent-forest)]/15 text-[var(--accent-forest)]"
                          : "bg-stone-200 text-stone-700"
                      }`}
                    >
                      {g.published ? (
                        <>
                          <Eye className="h-3 w-3" /> {t.admin.published}
                        </>
                      ) : (
                        <>
                          <EyeOff className="h-3 w-3" /> {t.admin.draft}
                        </>
                      )}
                    </button>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => startEdit(g)}
                        className="rounded-lg border border-[var(--border-warm)] p-1.5 text-[var(--ink)] hover:bg-[var(--bg-linen)]"
                        title={t.admin.edit}
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteGame(g)}
                        className="rounded-lg border border-[var(--border-warm)] p-1.5 text-red-700 hover:bg-red-50"
                        title={t.admin.delete}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Orders Table */}
      {tab === "orders" && (
        <div className="mt-6 overflow-x-auto rounded-2xl border border-[var(--border-warm)] bg-[var(--bg-card)]">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[var(--border-warm)] bg-[var(--bg-linen)]/60 text-xs uppercase text-[var(--ink-muted)]">
              <tr>
                <th className="px-4 py-3">Pedido</th>
                <th className="px-4 py-3">Cliente</th>
                <th className="px-4 py-3">Pasarela</th>
                <th className="px-4 py-3">Estado</th>
                <th className="px-4 py-3">Juegos</th>
                <th className="px-4 py-3">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-warm)]">
              {orders.map((o) => (
                <tr key={o.id}>
                  <td className="px-4 py-3 font-mono text-xs font-semibold">
                    {o.orderNumber}
                  </td>
                  <td className="px-4 py-3 text-xs">{o.buyerEmail}</td>
                  <td className="px-4 py-3 font-mono text-xs">{o.provider}</td>
                  <td className="px-4 py-3 text-xs font-semibold">{o.status}</td>
                  <td className="px-4 py-3 text-xs">
                    {o.items.map((i) => i.gameTitleSnapshot).join(", ")}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs font-semibold">
                    {formatUsd(o.totalCents, locale)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Redeem Codes Tab */}
      {tab === "codes" && (
        <div className="mt-6 space-y-6">
          <form
            onSubmit={handleCreateCode}
            className="flex flex-col gap-3 rounded-2xl border border-[var(--border-warm)] bg-[var(--bg-card)] p-4 sm:flex-row sm:items-end"
          >
            <div className="flex-1">
              <label className="mb-1 block text-xs font-semibold text-[var(--ink-muted)]">
                Código
              </label>
              <input
                required
                value={newCode}
                onChange={(e) => setNewCode(e.target.value)}
                placeholder="PNP-KICKSTARTER-2026"
                className="w-full rounded-xl border border-[var(--border-warm)] bg-[var(--bg-paper)] px-3 py-2 font-mono text-sm uppercase"
              />
            </div>
            <div className="flex-1">
              <label className="mb-1 block text-xs font-semibold text-[var(--ink-muted)]">
                Juego
              </label>
              <select
                value={newCodeGameId}
                onChange={(e) => setNewCodeGameId(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-warm)] bg-[var(--bg-paper)] px-3 py-2 text-sm"
              >
                {games.map((g) => (
                  <option key={g.id} value={g.id}>
                    {locale === "en" ? g.titleEn : g.titleEs}
                  </option>
                ))}
              </select>
            </div>
            <div className="w-28">
              <label className="mb-1 block text-xs font-semibold text-[var(--ink-muted)]">
                Usos máx.
              </label>
              <input
                type="number"
                min="1"
                value={newCodeUses}
                onChange={(e) => setNewCodeUses(Number(e.target.value))}
                className="w-full rounded-xl border border-[var(--border-warm)] bg-[var(--bg-paper)] px-3 py-2 text-sm"
              />
            </div>
            <button
              type="submit"
              className="rounded-xl bg-[var(--ink)] px-4 py-2 text-sm font-semibold text-white hover:bg-[var(--accent-terracotta)]"
            >
              Crear código
            </button>
          </form>

          <div className="overflow-x-auto rounded-2xl border border-[var(--border-warm)] bg-[var(--bg-card)]">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[var(--border-warm)] bg-[var(--bg-linen)]/60 text-xs uppercase text-[var(--ink-muted)]">
                <tr>
                  <th className="px-4 py-3">Código</th>
                  <th className="px-4 py-3">Juego</th>
                  <th className="px-4 py-3">Usos</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-warm)]">
                {codes.map((c) => (
                  <tr key={c.id}>
                    <td className="px-4 py-3 font-mono text-xs font-bold">{c.code}</td>
                    <td className="px-4 py-3 text-xs">
                      {locale === "en" ? c.game.titleEn : c.game.titleEs}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs">
                      {c.usedCount} / {c.maxUses}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
