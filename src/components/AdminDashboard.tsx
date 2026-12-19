"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  Copy,
  Edit3,
  Eye,
  EyeOff,
  FileArchive,
  FolderOpen,
  GripVertical,
  ImagePlus,
  Languages,
  Mail,
  Plus,
  Receipt,
  RefreshCw,
  Search,
  Send,
  Ticket,
  Trash2,
  Upload,
  User as UserIcon,
  Users,
  Video,
  X,
} from "lucide-react";
import type { Dictionary, Locale } from "@/lib/i18n/dictionaries";
import {
  formatBytes,
  formatCurrencyAmount,
  slugify,
} from "@/lib/format";
import { normalizeCurrency } from "@/lib/currency";
import { resolveMediaUrl } from "@/lib/media";
import {
  extractYouTubeId,
  getYouTubeThumbnailUrl,
  normalizeYouTubeUrl,
} from "@/lib/youtube";
import { GAME_LANGUAGES } from "@/lib/game-languages";
import { resolveGameCategories } from "@/lib/game-categories";
import { getCountryLabel } from "@/lib/taxes";

export interface AdminGameRecord {
  id: string;
  slug: string;
  published: boolean;
  publishAt: string | null;
  featured: boolean;
  isExpansion: boolean;
  baseGameId: string | null;
  priceCents: number;
  category: keyof Dictionary["categories"];
  categories?: Array<keyof Dictionary["categories"]>;
  minPlayers: number;
  maxPlayers: number;
  playTimeMin: number;
  playTimeMax: number;
  minAge: number;
  craftDifficulty: keyof Dictionary["difficulty"];
  pageCount: number;
  paperFormat: string;
  author: string;
  publisherId: string | null;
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
  youtubeUrls: string[];
  languages: string[];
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
  currency: string;
  totalCents: number;
  createdAt: string;
  items: { id: string; gameTitleSnapshot: string }[];
}

export interface AdminCodeRecord {
  id: string;
  code: string;
  description: string | null;
  gameId: string;
  maxUses: number;
  usedCount: number;
  active: boolean;
  createdAt: string;
  game: { id: string; titleEs: string; titleEn: string };
  games: { game: { id: string; titleEs: string; titleEn: string } }[];
  redemptions: {
    id: string;
    createdAt: string;
    user: { id: string; name: string | null; email: string };
  }[];
}

export interface AdminUserRecord {
  id: string;
  name: string | null;
  email: string;
  role: string;
  preferredLocale: string;
  emailVerified: string | null;
  hasPassword: boolean;
  authProviders: string[];
  ordersCount: number;
  country: string | null;
  createdAt: string;
  library: {
    id: string;
    acquiredVia: string;
    createdAt: string;
    game: {
      id: string;
      slug: string;
      titleEs: string;
      titleEn: string;
      coverImageUrl: string;
    };
  }[];
}

export interface AdminPublisherOption {
  id: string;
  name: string;
}

export interface AdminMessageRecord {
  id: string;
  name: string;
  email: string;
  orderNumber: string | null;
  message: string;
  replyText: string | null;
  repliedAt: string | null;
  createdAt: string;
}

export interface HeroBannerItem {
  key: string;
  name: string;
  size: number;
  lastModified: string | null;
  url: string;
}

interface R2PickerFile {
  key: string;
  name: string;
  size: number;
  lastModified: string | null;
  mediaUrl: string | null;
}

function R2FolderPicker({
  folderLabel,
  files,
  loading,
  search,
  placeholder,
  showThumbnails,
  onRefresh,
  onSearchChange,
  onPick,
}: {
  folderLabel: string;
  files: R2PickerFile[];
  loading: boolean;
  search: string;
  placeholder: string;
  showThumbnails?: boolean;
  onRefresh: () => void;
  onSearchChange: (value: string) => void;
  onPick: (file: R2PickerFile) => void;
}) {
  const q = search.trim().toLowerCase();
  const visible = files.filter((f) =>
    q ? f.key.toLowerCase().includes(q) : true
  );

  return (
    <div className="mt-2 space-y-2 rounded-xl border border-[var(--border-warm)] bg-white p-3 shadow-xs">
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-[11px] font-semibold text-[var(--ink-muted)]">
          R2: {folderLabel}
        </span>
        <button
          type="button"
          onClick={onRefresh}
          className="rounded-md p-1 text-[var(--ink-muted)] hover:bg-[var(--bg-paper)]"
          title="Recargar"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
        </button>
      </div>

      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[var(--ink-muted)]" />
        <input
          type="search"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder={placeholder}
          className="w-full rounded-lg border border-[var(--border-warm)] bg-[var(--bg-paper)] py-1.5 pr-2.5 pl-8 text-xs"
        />
      </div>

      <div className="max-h-52 divide-y divide-[var(--border-warm)]/60 overflow-y-auto rounded-lg border border-[var(--border-warm)]">
        {loading ? (
          <p className="p-3 text-center text-xs text-[var(--ink-muted)]">
            Cargando archivos de R2...
          </p>
        ) : visible.length === 0 ? (
          <p className="p-3 text-center text-xs text-[var(--ink-muted)]">
            No hay archivos en esta carpeta.
          </p>
        ) : (
          visible.map((f) => (
            <button
              key={f.key}
              type="button"
              onClick={() => onPick(f)}
              className="flex w-full items-center justify-between gap-2.5 px-2.5 py-2 text-left hover:bg-[var(--bg-paper)]"
            >
              <div className="flex min-w-0 flex-1 items-center gap-2.5">
                {showThumbnails && f.mediaUrl && (
                  <img
                    src={f.mediaUrl}
                    alt={f.name}
                    className="h-8 w-8 shrink-0 rounded border border-[var(--border-warm)] object-cover"
                  />
                )}
                <span className="truncate font-mono text-[11px] font-semibold text-[var(--ink)]">
                  {f.key}
                </span>
              </div>
              <span className="shrink-0 font-mono text-[10px] text-[var(--ink-muted)]">
                {formatBytes(f.size)}
              </span>
            </button>
          ))
        )}
      </div>
    </div>
  );
}

function CodeValueCell({
  code,
  copied,
  onCopy,
}: {
  code: string;
  copied: boolean;
  onCopy: () => void;
}) {
  return (
    <div className="inline-flex items-center gap-2">
      <span>{code}</span>
      <button
        type="button"
        onClick={onCopy}
        className="inline-flex items-center justify-center rounded-lg border border-[var(--border-warm)] bg-[var(--bg-paper)] p-1 text-[var(--ink-muted)] transition hover:bg-[var(--bg-linen)] hover:text-[var(--ink)]"
        title={copied ? "Copiado" : "Copiar código"}
        aria-label={copied ? "Copiado" : "Copiar código"}
      >
        {copied ? (
          <Check className="h-3.5 w-3.5 text-[var(--accent-forest)]" />
        ) : (
          <Copy className="h-3.5 w-3.5" />
        )}
      </button>
    </div>
  );
}

const emptyForm = (defaultPublisherId = ""): Omit<AdminGameRecord, "id"> => ({
  slug: "",
  published: true,
  publishAt: null,
  featured: false,
  isExpansion: false,
  baseGameId: null,
  priceCents: 500,
  category: "STRATEGY",
  categories: ["STRATEGY"],
  minPlayers: 1,
  maxPlayers: 4,
  playTimeMin: 20,
  playTimeMax: 45,
  minAge: 8,
  craftDifficulty: "EASY",
  pageCount: 5,
  paperFormat: "A4 / US Letter",
  author: "",
  publisherId: defaultPublisherId || null,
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
  youtubeUrls: [],
  languages: ["es", "en"],
  fileKey: "",
  fileName: "",
  fileSizeBytes: null,
  fileVersion: "1.0",
});

const CONFIRM_DISCARD_MESSAGE =
  "Tienes cambios sin guardar en el formulario del juego. ¿Seguro que quieres salir y descartar el contenido?";

function toDateInputValue(iso?: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

async function parseApiJson<T extends { error?: string }>(res: Response): Promise<T> {
  const raw = await res.text();
  if (!raw) {
    return {} as T;
  }
  try {
    return JSON.parse(raw) as T;
  } catch {
    return { error: `Error del servidor (${res.status})` } as T;
  }
}

export function AdminDashboard({
  locale,
  t,
  games,
  orders,
  codes,
  users,
  publishers,
  heroBanners,
  messages,
  r2Ready,
}: {
  locale: Locale;
  t: Dictionary;
  games: AdminGameRecord[];
  orders: AdminOrderRecord[];
  codes: AdminCodeRecord[];
  users: AdminUserRecord[];
  publishers: AdminPublisherOption[];
  heroBanners: HeroBannerItem[];
  messages: AdminMessageRecord[];
  r2Ready: boolean;
}) {
  const defaultPublisherId = useMemo(
    () =>
      publishers.find((p) => p.name === "Titan Boardgames")?.id ??
      publishers[0]?.id ??
      "",
    [publishers]
  );
  const router = useRouter();
  const [tab, setTab] = useState<
    "games" | "orders" | "codes" | "users" | "messages" | "banner"
  >("games");
  const [viewingMessageId, setViewingMessageId] = useState<string | null>(null);
  const [replyDraft, setReplyDraft] = useState("");
  const [sendingReply, setSendingReply] = useState(false);
  const [replyError, setReplyError] = useState<string | null>(null);
  const [deletingMessageId, setDeletingMessageId] = useState<string | null>(null);
  const viewingMessage = useMemo(
    () => messages.find((m) => m.id === viewingMessageId) ?? null,
    [messages, viewingMessageId]
  );
  const [userSearch, setUserSearch] = useState("");
  const [viewingUserDetails, setViewingUserDetails] = useState<AdminUserRecord | null>(
    null
  );
  const [viewingUserGamesId, setViewingUserGamesId] = useState<string | null>(null);
  const [deletingLibraryEntryId, setDeletingLibraryEntryId] = useState<string | null>(
    null
  );

  const viewingUserGames = useMemo(
    () => users.find((u) => u.id === viewingUserGamesId) ?? null,
    [users, viewingUserGamesId]
  );
  const [banners, setBanners] = useState<HeroBannerItem[]>(heroBanners);
  const [bannerBusy, setBannerBusy] = useState(false);
  const [draggedBannerKey, setDraggedBannerKey] = useState<string | null>(null);
  const [dragOverBannerKey, setDragOverBannerKey] = useState<string | null>(null);
  const [bannerOrderStatus, setBannerOrderStatus] = useState<string | null>(null);
  const [deletingOrderId, setDeletingOrderId] = useState<string | null>(null);
  const [youtubeInput, setYoutubeInput] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<Omit<AdminGameRecord, "id">>(() =>
    emptyForm(defaultPublisherId)
  );
  const [initialFormSnapshot, setInitialFormSnapshot] = useState<string>(() =>
    JSON.stringify(emptyForm(defaultPublisherId))
  );
  const [saving, setSaving] = useState(false);
  const [translating, setTranslating] = useState(false);
  const [uploading, setUploading] = useState<"cover" | "deliverable" | "gallery" | null>(
    null
  );
  const [message, setMessage] = useState<string | null>(null);

  // R2 bucket browser state
  const [r2PickerTarget, setR2PickerTarget] = useState<
    "cover" | "deliverable" | "gallery" | null
  >(null);
  const [r2Files, setR2Files] = useState<R2PickerFile[]>([]);
  const [r2Loading, setR2Loading] = useState(false);
  const [r2Search, setR2Search] = useState("");

  // Redeem code creation & management state
  const sortedGamesForCodes = useMemo(() => {
    const collatorLocale = locale === "en" ? "en" : "es";
    return [...games].sort((a, b) => {
      const titleA = locale === "en" ? a.titleEn : a.titleEs;
      const titleB = locale === "en" ? b.titleEn : b.titleEs;
      return titleA.localeCompare(titleB, collatorLocale, { sensitivity: "base" });
    });
  }, [games, locale]);

  const [newCode, setNewCode] = useState("");
  const [newCodeDescription, setNewCodeDescription] = useState("");
  const [newCodeGameIds, setNewCodeGameIds] = useState<string[]>([]);
  const [newCodeUses, setNewCodeUses] = useState(1);
  const [editingCodeId, setEditingCodeId] = useState<string | null>(null);
  const [editingCodeMaxUses, setEditingCodeMaxUses] = useState(1);
  const [editingCodeDescription, setEditingCodeDescription] = useState("");
  const [savingCodeId, setSavingCodeId] = useState<string | null>(null);
  const [deletingCodeId, setDeletingCodeId] = useState<string | null>(null);
  const [deletingRedemptionId, setDeletingRedemptionId] = useState<string | null>(
    null
  );
  const [viewingRedemptionsCodeId, setViewingRedemptionsCodeId] = useState<
    string | null
  >(null);
  const [viewingGamesCodeId, setViewingGamesCodeId] = useState<string | null>(
    null
  );
  const [archivedCodeSearch, setArchivedCodeSearch] = useState("");
  const [copiedCodeId, setCopiedCodeId] = useState<string | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  const activeCodes = useMemo(
    () => codes.filter((c) => c.usedCount < c.maxUses),
    [codes]
  );

  const archivedCodes = useMemo(
    () => codes.filter((c) => c.usedCount >= c.maxUses),
    [codes]
  );

  const matchedArchivedCodes = useMemo(() => {
    const q = archivedCodeSearch.trim().toLowerCase();
    if (!q) return [];
    return archivedCodes.filter(
      (c) =>
        c.code.toLowerCase().includes(q) ||
        (c.description ?? "").toLowerCase().includes(q)
    );
  }, [archivedCodes, archivedCodeSearch]);

  const viewingRedemptionsCode = useMemo(
    () => codes.find((c) => c.id === viewingRedemptionsCodeId) ?? null,
    [codes, viewingRedemptionsCodeId]
  );

  const viewingGamesCode = useMemo(
    () => codes.find((c) => c.id === viewingGamesCodeId) ?? null,
    [codes, viewingGamesCodeId]
  );

  useEffect(() => {
    if (
      !viewingRedemptionsCodeId &&
      !viewingGamesCodeId &&
      !viewingUserDetails &&
      !viewingUserGamesId
    ) {
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setViewingRedemptionsCodeId(null);
        setViewingGamesCodeId(null);
        setViewingUserDetails(null);
        setViewingUserGamesId(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [viewingRedemptionsCodeId, viewingGamesCodeId, viewingUserDetails, viewingUserGamesId]);

  const isFormDirty = useMemo(
    () => showForm && JSON.stringify(form) !== initialFormSnapshot,
    [showForm, form, initialFormSnapshot]
  );
  const ignoringPopStateRef = useRef(false);

  useEffect(() => {
    if (!isFormDirty || saving) return;

    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };

    const handleDocumentClick = (e: MouseEvent) => {
      if (
        e.defaultPrevented ||
        e.button !== 0 ||
        e.metaKey ||
        e.ctrlKey ||
        e.shiftKey ||
        e.altKey
      ) {
        return;
      }
      const target = e.target as HTMLElement | null;
      const anchor = target?.closest("a[href]") as HTMLAnchorElement | null;
      if (!anchor) return;
      if (anchor.target && anchor.target !== "_self") return;
      if (anchor.hasAttribute("download")) return;
      const href = anchor.getAttribute("href");
      if (!href || href.startsWith("#")) return;

      if (!window.confirm(CONFIRM_DISCARD_MESSAGE)) {
        e.preventDefault();
        e.stopPropagation();
      }
    };

    const handlePopState = (e: PopStateEvent) => {
      if (ignoringPopStateRef.current) {
        ignoringPopStateRef.current = false;
        e.stopImmediatePropagation();
        return;
      }
      if (!window.confirm(CONFIRM_DISCARD_MESSAGE)) {
        e.stopImmediatePropagation();
        ignoringPopStateRef.current = true;
        window.history.forward();
      }
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    document.addEventListener("click", handleDocumentClick, true);
    window.addEventListener("popstate", handlePopState, true);

    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
      document.removeEventListener("click", handleDocumentClick, true);
      window.removeEventListener("popstate", handlePopState, true);
    };
  }, [isFormDirty, saving]);

  async function handleDeleteUserLibraryGame(
    user: AdminUserRecord,
    entry: AdminUserRecord["library"][number]
  ) {
    const gameTitle = locale === "en" ? entry.game.titleEn : entry.game.titleEs;
    const confirmed = window.confirm(
      `¿Seguro que quieres eliminar "${gameTitle}" de la biblioteca de ${user.email}?`
    );
    if (!confirmed) return;

    setDeletingLibraryEntryId(entry.id);
    setMessage(null);
    try {
      const res = await fetch(
        `/api/admin/users/${user.id}/library/${entry.id}`,
        { method: "DELETE" }
      );
      const data = await parseApiJson<{ error?: string }>(res);
      if (!res.ok) {
        throw new Error(
          data.error || `Error al eliminar el juego (${res.status})`
        );
      }
      router.refresh();
    } catch (err) {
      setMessage(
        err instanceof Error
          ? err.message
          : "Error eliminando juego de la biblioteca"
      );
    } finally {
      setDeletingLibraryEntryId(null);
    }
  }

  function confirmDiscardChanges(): boolean {
    if (!isFormDirty) return true;
    return window.confirm(CONFIRM_DISCARD_MESSAGE);
  }

  function closeForm() {
    setShowForm(false);
    setEditingId(null);
    setR2PickerTarget(null);
    setYoutubeInput("");
    setMessage(null);
  }

  function handleCancelForm() {
    if (!confirmDiscardChanges()) return;
    closeForm();
  }

  function handleSelectTab(
    nextTab: "games" | "orders" | "codes" | "users" | "messages" | "banner"
  ) {
    if (nextTab === tab) return;
    if (showForm) {
      if (!confirmDiscardChanges()) return;
      closeForm();
    }
    setTab(nextTab);
  }

  function startNew() {
    const fresh = emptyForm(defaultPublisherId);
    setEditingId(null);
    setForm(fresh);
    setInitialFormSnapshot(JSON.stringify(fresh));
    setTab("games");
    setShowForm(true);
    setR2PickerTarget(null);
    setYoutubeInput("");
    setMessage(null);
  }

  function startEdit(g: AdminGameRecord) {
    const resolvedCats = resolveGameCategories(g);
    const nextForm: Omit<AdminGameRecord, "id"> = {
      slug: g.slug,
      published: g.published,
      publishAt: g.publishAt ?? null,
      featured: g.featured,
      isExpansion: Boolean(g.isExpansion),
      baseGameId: g.baseGameId ?? null,
      priceCents: g.priceCents,
      category: resolvedCats[0],
      categories: resolvedCats,
      minPlayers: g.minPlayers,
      maxPlayers: g.maxPlayers,
      playTimeMin: g.playTimeMin,
      playTimeMax: g.playTimeMax,
      minAge: g.minAge,
      craftDifficulty: g.craftDifficulty,
      pageCount: g.pageCount,
      paperFormat: g.paperFormat,
      author: g.author ?? "",
      publisherId: g.publisherId ?? null,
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
      youtubeUrls: g.youtubeUrls ?? [],
      languages: g.languages ?? ["es", "en"],
      fileKey: g.fileKey ?? "",
      fileName: g.fileName ?? "",
      fileSizeBytes: g.fileSizeBytes,
      fileVersion: g.fileVersion,
    };
    setEditingId(g.id);
    setR2PickerTarget(null);
    setYoutubeInput("");
    setForm(nextForm);
    setInitialFormSnapshot(JSON.stringify(nextForm));
    setTab("games");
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

  async function loadR2Files(prefix: string) {
    setR2Loading(true);
    setMessage(null);
    try {
      const res = await fetch(
        `/api/admin/r2-files?prefix=${encodeURIComponent(prefix)}`
      );
      const data = (await res.json()) as {
        files?: R2PickerFile[];
        error?: string;
      };
      if (!res.ok) {
        throw new Error(data.error || "No se pudo listar R2");
      }
      setR2Files(data.files ?? []);
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Error listando R2");
      setR2Files([]);
    } finally {
      setR2Loading(false);
    }
  }

  async function toggleR2Picker(target: "cover" | "deliverable" | "gallery") {
    if (r2PickerTarget === target) {
      setR2PickerTarget(null);
      return;
    }
    const defaultPrefix =
      target === "cover"
        ? "covers/"
        : target === "gallery"
          ? "game-content/"
          : "files/";
    setR2PickerTarget(target);
    setR2Search("");
    await loadR2Files(defaultPrefix);
  }

  async function uploadGalleryFiles(fileList: FileList) {
    if (fileList.length === 0) return;
    const slug = slugify(form.slug || form.titleEn || form.titleEs || "general");
    setUploading("gallery");
    setMessage(null);
    try {
      const addedUrls: string[] = [];
      for (const file of Array.from(fileList)) {
        const fd = new FormData();
        fd.append("file", file);
        fd.append("slug", slug);
        const res = await fetch("/api/admin/game-content", {
          method: "POST",
          body: fd,
        });
        const data = (await res.json()) as {
          file?: { url: string };
          error?: string;
        };
        if (!res.ok || !data.file?.url) {
          throw new Error(data.error || "Error subiendo imagen de galería");
        }
        addedUrls.push(data.file.url);
      }
      setForm((prev) => ({
        ...prev,
        galleryUrls: Array.from(new Set([...prev.galleryUrls, ...addedUrls])),
      }));
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Upload error");
    } finally {
      setUploading(null);
    }
  }

  async function handleTranslateToEnglish() {
    setTranslating(true);
    setMessage(null);
    try {
      const res = await fetch("/api/admin/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          taglineEs: form.taglineEs,
          descriptionEs: form.descriptionEs,
          componentsEs: form.componentsEs,
        }),
      });
      const data = (await res.json()) as {
        taglineEn?: string;
        descriptionEn?: string;
        componentsEn?: string;
        error?: string;
      };
      if (!res.ok) {
        throw new Error(data.error || "No se pudo traducir.");
      }
      setForm((prev) => ({
        ...prev,
        taglineEn: data.taglineEn ?? "",
        descriptionEn: data.descriptionEn ?? "",
        componentsEn: data.componentsEn ?? "",
      }));
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Error al traducir");
    } finally {
      setTranslating(false);
    }
  }

  async function handleSaveGame(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage(null);

    try {
      const trimmedFileKey = form.fileKey?.trim() || null;
      const derivedFileName =
        form.fileName?.trim() ||
        (trimmedFileKey ? trimmedFileKey.split("/").pop() || null : null);

      const resolvedCategories = resolveGameCategories(form);
      const payload = {
        ...form,
        category: resolvedCategories[0],
        categories: resolvedCategories,
        slug: form.slug.trim() || undefined,
        priceCents: Number.isFinite(form.priceCents) ? Math.max(0, Math.round(form.priceCents)) : 0,
        minPlayers: Number.isFinite(form.minPlayers) ? Math.max(1, Math.round(form.minPlayers)) : 1,
        maxPlayers: Number.isFinite(form.maxPlayers) ? Math.max(1, Math.round(form.maxPlayers)) : 1,
        playTimeMin: Number.isFinite(form.playTimeMin) ? Math.max(1, Math.round(form.playTimeMin)) : 15,
        playTimeMax: Number.isFinite(form.playTimeMax) ? Math.max(1, Math.round(form.playTimeMax)) : 30,
        minAge: Number.isFinite(form.minAge) ? Math.max(3, Math.round(form.minAge)) : 10,
        pageCount: Number.isFinite(form.pageCount) ? Math.max(1, Math.round(form.pageCount)) : 1,
        author: form.author.trim(),
        publisherId: form.publisherId?.trim() || null,
        publishAt: form.publishAt || null,
        isExpansion: form.isExpansion,
        baseGameId: form.isExpansion ? form.baseGameId?.trim() || null : null,
        fileKey: trimmedFileKey,
        fileName: derivedFileName,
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
      const data = await parseApiJson<{ error?: string }>(res);
      if (!res.ok) {
        throw new Error(data.error || `Error al guardar (${res.status})`);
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
    const data = await parseApiJson<{ error?: string }>(res);
    if (!res.ok) {
      setMessage(data.error || `Error al eliminar (${res.status})`);
      return;
    }
    router.refresh();
  }

  async function deleteOrder(o: AdminOrderRecord) {
    const confirmed = window.confirm(
      `¿Seguro que quieres eliminar el pedido ${o.orderNumber} (${o.buyerEmail})?`
    );
    if (!confirmed) return;

    setDeletingOrderId(o.id);
    setMessage(null);
    try {
      const res = await fetch(`/api/admin/orders/${o.id}`, { method: "DELETE" });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        throw new Error(data.error || "No se pudo eliminar el pedido.");
      }
      router.refresh();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Error eliminando pedido");
    } finally {
      setDeletingOrderId(null);
    }
  }

  async function handleCreateCode(e: React.FormEvent) {
    e.preventDefault();
    setMessage(null);
    if (newCodeGameIds.length === 0) {
      setMessage("Selecciona al menos un juego para el código.");
      return;
    }
    const res = await fetch("/api/admin/codes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        code: newCode,
        description: newCodeDescription.trim(),
        gameIds: newCodeGameIds,
        maxUses: newCodeUses,
      }),
    });
    const data = await parseApiJson<{ error?: string }>(res);
    if (!res.ok) {
      setMessage(data.error || `Error al crear el código (${res.status})`);
      return;
    }
    setNewCode("");
    setNewCodeDescription("");
    setNewCodeGameIds([]);
    router.refresh();
  }

  function startEditCode(c: AdminCodeRecord) {
    setEditingCodeId(c.id);
    setEditingCodeMaxUses(c.maxUses);
    setEditingCodeDescription(c.description ?? "");
    setMessage(null);
  }

  async function handleCopyCode(id: string, code: string) {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCodeId(id);
      if (copyTimerRef.current) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => {
        setCopiedCodeId(null);
      }, 1500);
    } catch {
      setMessage("No se pudo copiar el código al portapapeles.");
    }
  }

  async function handleSaveCodeEdit(c: AdminCodeRecord) {
    setSavingCodeId(c.id);
    setMessage(null);
    try {
      const nextMaxUses = Math.max(1, Math.round(editingCodeMaxUses || 1));
      const res = await fetch(`/api/admin/codes/${c.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          maxUses: nextMaxUses,
          description: editingCodeDescription.trim(),
        }),
      });
      const data = await parseApiJson<{ error?: string }>(res);
      if (!res.ok) {
        throw new Error(data.error || `Error al actualizar el código (${res.status})`);
      }
      setEditingCodeId(null);
      router.refresh();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Error actualizando código");
    } finally {
      setSavingCodeId(null);
    }
  }

  async function handleDeleteCode(c: AdminCodeRecord) {
    const confirmed = window.confirm(
      `¿Seguro que quieres eliminar el código ${c.code}?`
    );
    if (!confirmed) return;

    setDeletingCodeId(c.id);
    setMessage(null);
    try {
      const res = await fetch(`/api/admin/codes/${c.id}`, { method: "DELETE" });
      const data = await parseApiJson<{ error?: string }>(res);
      if (!res.ok) {
        throw new Error(data.error || `Error al eliminar el código (${res.status})`);
      }
      if (editingCodeId === c.id) {
        setEditingCodeId(null);
      }
      if (viewingRedemptionsCodeId === c.id) {
        setViewingRedemptionsCodeId(null);
      }
      router.refresh();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Error eliminando código");
    } finally {
      setDeletingCodeId(null);
    }
  }

  async function handleDeleteRedemption(
    c: AdminCodeRecord,
    redemption: AdminCodeRecord["redemptions"][number]
  ) {
    const confirmed = window.confirm(
      `¿Seguro que quieres anular el canje de ${redemption.user.email} para el código ${c.code}? Se eliminará(n) de su biblioteca los juegos asociados a este código.`
    );
    if (!confirmed) return;

    setDeletingRedemptionId(redemption.id);
    setMessage(null);
    try {
      const res = await fetch(
        `/api/admin/codes/${c.id}/redemptions/${redemption.id}`,
        { method: "DELETE" }
      );
      const data = await parseApiJson<{ error?: string }>(res);
      if (!res.ok) {
        throw new Error(
          data.error || `Error al eliminar el canje (${res.status})`
        );
      }
      router.refresh();
    } catch (err) {
      setMessage(
        err instanceof Error ? err.message : "Error anulando el canje"
      );
    } finally {
      setDeletingRedemptionId(null);
    }
  }

  function handleAddYoutubeUrl() {
    const normalized = normalizeYouTubeUrl(youtubeInput);
    if (!normalized) {
      setMessage("URL de YouTube no válida.");
      return;
    }
    if (form.youtubeUrls.length >= 10) {
      setMessage("Máximo 10 vídeos por juego.");
      return;
    }
    if (!form.youtubeUrls.includes(normalized)) {
      setForm((prev) => ({
        ...prev,
        youtubeUrls: [...prev.youtubeUrls, normalized],
      }));
    }
    setYoutubeInput("");
    setMessage(null);
  }

  async function handleUploadBanners(fileList: FileList) {
    if (fileList.length === 0) return;
    setBannerBusy(true);
    setMessage(null);
    try {
      const uploaded: HeroBannerItem[] = [];
      for (const file of Array.from(fileList)) {
        const fd = new FormData();
        fd.append("file", file);
        const res = await fetch("/api/admin/herobanner", {
          method: "POST",
          body: fd,
        });
        const data = (await res.json()) as {
          file?: HeroBannerItem;
          error?: string;
        };
        if (!res.ok || !data.file) {
          throw new Error(data.error || "Error subiendo imagen");
        }
        uploaded.push(data.file);
      }
      setBanners((prev) => [...prev, ...uploaded]);
      router.refresh();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Error subiendo banner");
    } finally {
      setBannerBusy(false);
    }
  }

  async function handleDeleteBanner(key: string) {
    setBannerBusy(true);
    setMessage(null);
    try {
      const res = await fetch("/api/admin/herobanner", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        throw new Error(data.error || "No se pudo borrar la imagen");
      }
      setBanners((prev) => prev.filter((b) => b.key !== key));
      router.refresh();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "Error borrando banner");
    } finally {
      setBannerBusy(false);
    }
  }

  async function persistBannerOrder(nextBanners: HeroBannerItem[], prevBanners: HeroBannerItem[]) {
    setBanners(nextBanners);
    setBannerOrderStatus("Guardando orden...");
    setMessage(null);
    try {
      const res = await fetch("/api/admin/herobanner", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ keys: nextBanners.map((b) => b.key) }),
      });
      const data = await parseApiJson<{ error?: string; files?: HeroBannerItem[] }>(res);
      if (!res.ok) {
        throw new Error(data.error || "No se pudo guardar el orden");
      }
      if (data.files) {
        setBanners(data.files);
      }
      setBannerOrderStatus("Orden guardado");
      router.refresh();
    } catch (err) {
      setBanners(prevBanners);
      setBannerOrderStatus(null);
      setMessage(err instanceof Error ? err.message : "Error guardando orden del banner");
    }
  }

  function handleBannerDrop(targetKey: string) {
    const sourceKey = draggedBannerKey;
    setDraggedBannerKey(null);
    setDragOverBannerKey(null);
    if (!sourceKey || sourceKey === targetKey) return;

    const fromIdx = banners.findIndex((b) => b.key === sourceKey);
    const toIdx = banners.findIndex((b) => b.key === targetKey);
    if (fromIdx === -1 || toIdx === -1) return;

    const next = [...banners];
    const [moved] = next.splice(fromIdx, 1);
    next.splice(toIdx, 0, moved);
    void persistBannerOrder(next, banners);
  }

  function moveBannerByOffset(index: number, delta: -1 | 1) {
    const targetIndex = index + delta;
    if (targetIndex < 0 || targetIndex >= banners.length) return;
    const next = [...banners];
    const [moved] = next.splice(index, 1);
    next.splice(targetIndex, 0, moved);
    void persistBannerOrder(next, banners);
  }

  function openMessageModal(m: AdminMessageRecord) {
    setViewingMessageId(m.id);
    setReplyDraft("");
    setReplyError(null);
  }

  async function handleDeleteContactMessage(m: AdminMessageRecord) {
    const confirmed = window.confirm(
      `¿Eliminar el mensaje de ${m.name} (${m.email})?`
    );
    if (!confirmed) return;

    setDeletingMessageId(m.id);
    setMessage(null);
    try {
      const res = await fetch(`/api/admin/messages/${m.id}`, {
        method: "DELETE",
      });
      const data = await parseApiJson<{ error?: string }>(res);
      if (!res.ok) {
        throw new Error(data.error || "No se pudo eliminar el mensaje.");
      }
      if (viewingMessageId === m.id) {
        setViewingMessageId(null);
      }
      router.refresh();
    } catch (err) {
      setMessage(
        err instanceof Error ? err.message : "Error eliminando el mensaje"
      );
    } finally {
      setDeletingMessageId(null);
    }
  }

  async function handleSendMessageReply(e: React.FormEvent) {
    e.preventDefault();
    if (!viewingMessage) return;
    const trimmed = replyDraft.trim();
    if (!trimmed) return;

    setSendingReply(true);
    setReplyError(null);
    try {
      const res = await fetch(`/api/admin/messages/${viewingMessage.id}/reply`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ replyText: trimmed }),
      });
      const data = await parseApiJson<{ error?: string }>(res);
      if (!res.ok) {
        throw new Error(data.error || "No se pudo enviar la respuesta.");
      }
      setReplyDraft("");
      setViewingMessageId(null);
      router.refresh();
    } catch (err) {
      setReplyError(
        err instanceof Error ? err.message : "No se pudo enviar la respuesta."
      );
    } finally {
      setSendingReply(false);
    }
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

        {!showForm && (
          <button
            type="button"
            onClick={startNew}
            className="inline-flex items-center gap-2 self-start rounded-xl bg-[var(--accent-terracotta)] px-4 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-[var(--accent-terracotta-dark)]"
          >
            <Plus className="h-4 w-4" />
            {t.admin.newGame}
          </button>
        )}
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
          onClick={() => handleSelectTab("games")}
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
          onClick={() => handleSelectTab("orders")}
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
          onClick={() => handleSelectTab("codes")}
          className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-semibold ${
            tab === "codes"
              ? "bg-[var(--ink)] text-white"
              : "bg-[var(--bg-card)] text-[var(--ink-muted)]"
          }`}
        >
          <Ticket className="h-4 w-4" />
          {t.admin.codesTab} ({activeCodes.length})
        </button>
        <button
          type="button"
          onClick={() => handleSelectTab("users")}
          className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-semibold ${
            tab === "users"
              ? "bg-[var(--ink)] text-white"
              : "bg-[var(--bg-card)] text-[var(--ink-muted)]"
          }`}
        >
          <Users className="h-4 w-4" />
          Usuarios ({users.length})
        </button>
        <button
          type="button"
          onClick={() => handleSelectTab("messages")}
          className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-semibold ${
            tab === "messages"
              ? "bg-[var(--ink)] text-white"
              : "bg-[var(--bg-card)] text-[var(--ink-muted)]"
          }`}
        >
          <Mail className="h-4 w-4" />
          Mensajes ({messages.length})
        </button>
        <button
          type="button"
          onClick={() => handleSelectTab("banner")}
          className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-semibold ${
            tab === "banner"
              ? "bg-[var(--ink)] text-white"
              : "bg-[var(--bg-card)] text-[var(--ink-muted)]"
          }`}
        >
          <ImagePlus className="h-4 w-4" />
          Hero Banner ({banners.length})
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
              disabled={translating}
              onClick={handleTranslateToEnglish}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-warm)] bg-[var(--bg-paper)] px-3.5 py-1.5 text-xs font-semibold text-[var(--ink)] transition hover:bg-[var(--bg-linen)] disabled:opacity-60"
            >
              <Languages className="h-3.5 w-3.5 text-[var(--accent-terracotta)]" />
              {translating ? "Traduciendo..." : "Traducir"}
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

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--ink-muted)]">
                Texto URL para SEO
              </label>
              <input
                value={form.slug}
                onChange={(e) => setForm({ ...form, slug: e.target.value })}
                placeholder="auto-desde-titulo"
                className="w-full rounded-xl border border-[var(--border-warm)] bg-[var(--bg-paper)] px-3 py-2 font-mono text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--ink-muted)]">
                Precio base (EUR €)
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
                Autor
              </label>
              <input
                type="text"
                value={form.author}
                onChange={(e) => setForm({ ...form, author: e.target.value })}
                placeholder="Nombre del autor"
                className="w-full rounded-xl border border-[var(--border-warm)] bg-[var(--bg-paper)] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--ink-muted)]">
                Editorial
              </label>
              <select
                value={form.publisherId ?? ""}
                onChange={(e) =>
                  setForm({
                    ...form,
                    publisherId: e.target.value || null,
                  })
                }
                className="w-full rounded-xl border border-[var(--border-warm)] bg-[var(--bg-paper)] px-3 py-2 text-sm"
              >
                <option value="">— Sin editorial —</option>
                {publishers.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[var(--ink-muted)]">
                Dificultad recorte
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

          <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-6">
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
                Edad mínima (años)
              </label>
              <input
                type="number"
                min="3"
                max="21"
                value={form.minAge}
                onChange={(e) => setForm({ ...form, minAge: Number(e.target.value) })}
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
          </div>

          {/* Game Categories (multiple) */}
          <div className="space-y-2.5 rounded-xl border border-[var(--border-warm)] bg-[var(--bg-paper)] p-4">
            <p className="text-xs font-semibold text-[var(--ink)]">
              Categorías del juego ({resolveGameCategories(form).length} seleccionadas — mínimo 1)
            </p>
            <div className="flex flex-wrap gap-2">
              {(Object.keys(t.categories) as Array<keyof Dictionary["categories"]>).map(
                (cat) => {
                  const currentCats = resolveGameCategories(form);
                  const active = currentCats.includes(cat);
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() =>
                        setForm((prev) => {
                          const prevCats = resolveGameCategories(prev);
                          if (active && prevCats.length <= 1) {
                            return prev;
                          }
                          const nextCats = active
                            ? prevCats.filter((c) => c !== cat)
                            : [...prevCats, cat];
                          return {
                            ...prev,
                            categories: nextCats,
                            category: nextCats[0],
                          };
                        })
                      }
                      className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                        active
                          ? "border-[var(--accent-terracotta)] bg-[var(--accent-terracotta)]/10 text-[var(--ink)] shadow-2xs"
                          : "border-[var(--border-warm)] bg-white text-[var(--ink-muted)] opacity-75 hover:opacity-100"
                      }`}
                    >
                      <span>{t.categories[cat]}</span>
                    </button>
                  );
                }
              )}
            </div>
          </div>

          {/* Game Languages (up to 6) + Publish Date */}
          <div className="grid gap-4 lg:grid-cols-12">
            <div className="space-y-2.5 rounded-xl border border-[var(--border-warm)] bg-[var(--bg-paper)] p-4 lg:col-span-8">
              <p className="text-xs font-semibold text-[var(--ink)]">
                Idiomas disponibles del juego ({form.languages.length} / 6)
              </p>
              <div className="flex flex-wrap gap-2">
                {GAME_LANGUAGES.map((lang) => {
                  const active = form.languages.includes(lang.code);
                  return (
                    <button
                      key={lang.code}
                      type="button"
                      onClick={() =>
                        setForm((prev) => ({
                          ...prev,
                          languages: active
                            ? prev.languages.filter((c) => c !== lang.code)
                            : [...prev.languages, lang.code],
                        }))
                      }
                      className={`inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                        active
                          ? "border-[var(--accent-terracotta)] bg-[var(--accent-terracotta)]/10 text-[var(--ink)] shadow-2xs"
                          : "border-[var(--border-warm)] bg-white text-[var(--ink-muted)] opacity-75 hover:opacity-100"
                      }`}
                    >
                      <img
                        src={lang.flagSrc}
                        alt={lang.labelEs}
                        className="h-5 w-5 rounded-full object-cover"
                      />
                      <span>{lang.labelEs}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-col justify-between space-y-2 rounded-xl border border-[var(--border-warm)] bg-[var(--bg-paper)] p-4 lg:col-span-4">
              <div>
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <label
                    htmlFor="game-publish-at"
                    className="block text-xs font-semibold text-[var(--ink)]"
                  >
                    Fecha de publicación
                  </label>
                  {form.publishAt && (
                    <button
                      type="button"
                      onClick={() =>
                        setForm((prev) => ({ ...prev, publishAt: null }))
                      }
                      className="text-[11px] font-semibold text-[var(--accent-terracotta)] hover:underline"
                    >
                      Quitar
                    </button>
                  )}
                </div>
                <input
                  id="game-publish-at"
                  type="date"
                  value={toDateInputValue(form.publishAt)}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      publishAt: e.target.value
                        ? new Date(`${e.target.value}T00:00:00`).toISOString()
                        : null,
                    }))
                  }
                  className="w-full rounded-xl border border-[var(--border-warm)] bg-white px-3 py-2 text-sm text-[var(--ink)]"
                />
              </div>
              <p className="text-[11px] leading-snug text-[var(--ink-muted)]">
                Opcional. Si es futura, el juego queda oculto en el catálogo hasta esa fecha (canjeable con códigos).
              </p>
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
              <div className="flex flex-wrap items-center gap-2">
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
                {r2Ready && (
                  <button
                    type="button"
                    onClick={() => toggleR2Picker("cover")}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-warm)] bg-white px-3 py-1.5 text-xs font-semibold text-[var(--ink)] hover:bg-[var(--bg-linen)]"
                  >
                    <FolderOpen className="h-3.5 w-3.5 text-[var(--accent-terracotta)]" />
                    Explorar R2 (/covers)
                  </button>
                )}
              </div>

              {r2PickerTarget === "cover" && (
                <R2FolderPicker
                  folderLabel="/covers"
                  files={r2Files}
                  loading={r2Loading}
                  search={r2Search}
                  placeholder="Filtrar imágenes en /covers..."
                  showThumbnails
                  onRefresh={() => loadR2Files("covers/")}
                  onSearchChange={setR2Search}
                  onPick={(f) => {
                    const nextUrl = f.mediaUrl || resolveMediaUrl(f.key);
                    setForm((prev) => ({ ...prev, coverImageUrl: nextUrl }));
                    setR2PickerTarget(null);
                  }}
                />
              )}
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-semibold text-[var(--ink)]">
                Archivo descargable único (ZIP o PDF)
              </label>
              <input
                value={form.fileKey ?? ""}
                onChange={(e) => setForm({ ...form, fileKey: e.target.value })}
                placeholder="files/mi-juego.zip o sample://..."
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
                {r2Ready && (
                  <button
                    type="button"
                    onClick={() => toggleR2Picker("deliverable")}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-warm)] bg-white px-3 py-1.5 text-xs font-semibold text-[var(--ink)] hover:bg-[var(--bg-linen)]"
                  >
                    <FolderOpen className="h-3.5 w-3.5 text-[var(--accent-forest)]" />
                    Explorar R2 (files/)
                  </button>
                )}
                {form.fileName && (
                  <span className="font-mono text-[11px] text-[var(--accent-forest)]">
                    {form.fileName} ({formatBytes(form.fileSizeBytes)})
                  </span>
                )}
              </div>

              {r2PickerTarget === "deliverable" && (
                <R2FolderPicker
                  folderLabel="/files"
                  files={r2Files}
                  loading={r2Loading}
                  search={r2Search}
                  placeholder="Filtrar archivos en /files..."
                  onRefresh={() => loadR2Files("files/")}
                  onSearchChange={setR2Search}
                  onPick={(f) => {
                    setForm((prev) => ({
                      ...prev,
                      fileKey: f.key,
                      fileName: f.name,
                      fileSizeBytes: f.size,
                    }));
                    setR2PickerTarget(null);
                  }}
                />
              )}
            </div>
          </div>

          {/* Game Content Gallery (R2 game-content/) */}
          <div className="space-y-3 rounded-xl border border-[var(--border-warm)] bg-[var(--bg-paper)] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-semibold text-[var(--ink)]">
                  Galería de miniaturas (carpeta R2 <code className="font-mono">game-content/</code>)
                </p>
                <p className="text-[11px] text-[var(--ink-muted)]">
                  Se muestran bajo la imagen principal junto a la portada. Las imágenes subidas en <code className="font-mono">game-content/{slugify(form.slug || form.titleEn || form.titleEs || "slug")}/</code> también se cargan automáticamente.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-warm)] bg-white px-3 py-1.5 text-xs font-semibold text-[var(--ink)] hover:bg-[var(--bg-linen)]">
                  <ImagePlus className="h-3.5 w-3.5" />
                  {uploading === "gallery" ? "Subiendo..." : "Subir imágenes"}
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    className="hidden"
                    onChange={(e) => {
                      if (e.target.files) {
                        uploadGalleryFiles(e.target.files);
                        e.target.value = "";
                      }
                    }}
                  />
                </label>
                {r2Ready && (
                  <button
                    type="button"
                    onClick={() => toggleR2Picker("gallery")}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-warm)] bg-white px-3 py-1.5 text-xs font-semibold text-[var(--ink)] hover:bg-[var(--bg-linen)]"
                  >
                    <FolderOpen className="h-3.5 w-3.5 text-[var(--accent-terracotta)]" />
                    Explorar R2 (game-content/)
                  </button>
                )}
              </div>
            </div>

            {form.galleryUrls.length > 0 && (
              <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-6">
                {form.galleryUrls.map((url, idx) => (
                  <div
                    key={url + idx}
                    className="group relative aspect-square overflow-hidden rounded-lg border border-[var(--border-warm)] bg-white"
                  >
                    <img
                      src={resolveMediaUrl(url)}
                      alt={`Gallery ${idx + 1}`}
                      className="h-full w-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setForm((prev) => ({
                          ...prev,
                          galleryUrls: prev.galleryUrls.filter((_, i) => i !== idx),
                        }))
                      }
                      className="absolute top-1 right-1 rounded-full bg-black/70 p-1 text-white opacity-90 transition hover:bg-red-700"
                      title="Quitar de la galería"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {r2PickerTarget === "gallery" && (
              <R2FolderPicker
                folderLabel="/game-content"
                files={r2Files}
                loading={r2Loading}
                search={r2Search}
                placeholder="Filtrar imágenes en /game-content..."
                showThumbnails
                onRefresh={() => loadR2Files("game-content/")}
                onSearchChange={setR2Search}
                onPick={(f) => {
                  const nextUrl = f.mediaUrl || resolveMediaUrl(f.key);
                  setForm((prev) => ({
                    ...prev,
                    galleryUrls: Array.from(new Set([...prev.galleryUrls, nextUrl])),
                  }));
                }}
              />
            )}
          </div>

          {/* YouTube Video Gallery (0-10 URLs) */}
          <div className="space-y-3 rounded-xl border border-[var(--border-warm)] bg-[var(--bg-paper)] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-semibold text-[var(--ink)]">
                  Galería de vídeos de YouTube ({form.youtubeUrls.length} / 10)
                </p>
                <p className="text-[11px] text-[var(--ink-muted)]">
                  Pega URLs de YouTube (watch, youtu.be o shorts). Se mostrarán como miniaturas desplazables que abren un reproductor emergente.
                </p>
              </div>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                type="url"
                value={youtubeInput}
                onChange={(e) => setYoutubeInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleAddYoutubeUrl();
                  }
                }}
                placeholder="https://www.youtube.com/watch?v=..."
                disabled={form.youtubeUrls.length >= 10}
                className="flex-1 rounded-xl border border-[var(--border-warm)] bg-white px-3 py-2 font-mono text-xs disabled:opacity-50"
              />
              <button
                type="button"
                disabled={form.youtubeUrls.length >= 10 || !youtubeInput.trim()}
                onClick={handleAddYoutubeUrl}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[var(--ink)] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[var(--accent-terracotta)] disabled:opacity-50"
              >
                <Video className="h-3.5 w-3.5" />
                Añadir vídeo
              </button>
            </div>

            {form.youtubeUrls.length > 0 && (
              <div className="flex gap-2.5 overflow-x-auto pb-1">
                {form.youtubeUrls.map((url, idx) => {
                  const videoId = extractYouTubeId(url);
                  return (
                    <div
                      key={url + idx}
                      className="relative w-36 shrink-0 overflow-hidden rounded-lg border border-[var(--border-warm)] bg-black"
                    >
                      {videoId ? (
                        <img
                          src={getYouTubeThumbnailUrl(videoId)}
                          alt={`YouTube ${idx + 1}`}
                          className="aspect-video w-full object-cover"
                        />
                      ) : (
                        <div className="flex aspect-video items-center justify-center text-[10px] text-white">
                          {url}
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          setForm((prev) => ({
                            ...prev,
                            youtubeUrls: prev.youtubeUrls.filter((_, i) => i !== idx),
                          }))
                        }
                        className="absolute top-1 right-1 rounded-full bg-black/75 p-1 text-white hover:bg-red-700"
                        title="Quitar vídeo"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-5 text-sm">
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
              <label className="inline-flex items-center gap-2 font-medium">
                <input
                  type="checkbox"
                  checked={form.isExpansion}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      isExpansion: e.target.checked,
                      baseGameId: e.target.checked ? prev.baseGameId : null,
                    }))
                  }
                />
                Es expansión
              </label>
              {form.isExpansion && (
                <select
                  required
                  value={form.baseGameId ?? ""}
                  onChange={(e) =>
                    setForm({ ...form, baseGameId: e.target.value || null })
                  }
                  aria-label="Juego base de la expansión"
                  className="rounded-xl border border-[var(--border-warm)] bg-[var(--bg-paper)] px-3 py-1.5 text-sm"
                >
                  <option value="">Selecciona juego base...</option>
                  {games
                    .filter((g) => !g.isExpansion && g.id !== editingId)
                    .map((g) => (
                      <option key={g.id} value={g.id}>
                        {locale === "en" ? g.titleEn : g.titleEs}
                      </option>
                    ))}
                </select>
              )}
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleCancelForm}
                className="rounded-xl border border-[var(--border-warm)] bg-[var(--bg-paper)] px-4 py-2.5 text-sm font-semibold text-[var(--ink)] transition hover:bg-[var(--bg-linen)]"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-xl bg-[var(--accent-forest)] px-5 py-2.5 text-sm font-semibold text-white hover:opacity-95 disabled:opacity-60"
              >
                <CheckCircle2 className="h-4 w-4" />
                {t.admin.saveGame}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Games Table */}
      {tab === "games" && !showForm && (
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
                        src={resolveMediaUrl(g.coverImageUrl)}
                        alt={g.titleEs}
                        className="h-10 w-10 rounded-md border border-[var(--border-warm)] object-cover"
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
                    {formatCurrencyAmount(g.priceCents, "EUR", locale)}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-[var(--ink-muted)]">
                    {g.fileName || "—"}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-col items-start gap-1">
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
                      {g.publishAt && (
                        <span className="font-mono text-[10px] text-[var(--ink-muted)]">
                          {new Date(g.publishAt).toLocaleDateString(
                            locale === "en" ? "en-US" : "es-ES",
                            { dateStyle: "short" }
                          )}
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex gap-1.5">
                      <a
                        href={`/games/${g.slug}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rounded-lg border border-[var(--border-warm)] p-1.5 text-[var(--ink)] hover:bg-[var(--bg-linen)]"
                        title={t.catalog.viewGame}
                      >
                        <Eye className="h-3.5 w-3.5" />
                      </a>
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
                <th className="px-4 py-3 text-right">Acciones</th>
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
                    {formatCurrencyAmount(
                      o.totalCents,
                      normalizeCurrency(o.currency),
                      locale
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      disabled={deletingOrderId === o.id}
                      onClick={() => deleteOrder(o)}
                      className="rounded-lg border border-[var(--border-warm)] p-1.5 text-red-700 hover:bg-red-50 disabled:opacity-50"
                      title={t.admin.delete}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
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
            className="space-y-4 rounded-2xl border border-[var(--border-warm)] bg-[var(--bg-card)] p-4"
          >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
              <div className="flex-1">
                <div className="mb-1 flex items-center justify-between gap-2">
                  <label className="block text-xs font-semibold text-[var(--ink-muted)]">
                    Código
                  </label>
                  <span className="font-mono text-[11px] text-[var(--ink-muted)]">
                    {newCode.trim().length < 16
                      ? `${newCode.trim().length}/16 (+${16 - newCode.trim().length} aleat.)`
                      : `${newCode.trim().length} car.`}
                  </span>
                </div>
                <input
                  required
                  value={newCode}
                  onChange={(e) => setNewCode(e.target.value)}
                  placeholder="ADD2026AQU"
                  className="w-full rounded-xl border border-[var(--border-warm)] bg-[var(--bg-paper)] px-3 py-2 font-mono text-sm uppercase"
                />
              </div>
              <div className="flex-1">
                <div className="mb-1 flex items-center justify-between gap-2">
                  <label className="block text-xs font-semibold text-[var(--ink-muted)]">
                    Descripción (opcional)
                  </label>
                  <span className="font-mono text-[11px] text-[var(--ink-muted)]">
                    {newCodeDescription.length}/100
                  </span>
                </div>
                <input
                  type="text"
                  maxLength={100}
                  value={newCodeDescription}
                  onChange={(e) => setNewCodeDescription(e.target.value)}
                  placeholder="Ej. Campaña Kickstarter o regalo soporte"
                  className="w-full rounded-xl border border-[var(--border-warm)] bg-[var(--bg-paper)] px-3 py-2 text-sm"
                />
              </div>
              <div className="w-36">
                <label className="mb-1 block text-xs font-semibold text-[var(--ink-muted)]">
                  Códigos disponibles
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
                disabled={newCodeGameIds.length === 0}
                className="rounded-xl bg-[var(--ink)] px-4 py-2 text-sm font-semibold text-white hover:bg-[var(--accent-terracotta)] disabled:opacity-50"
              >
                Crear código
              </button>
            </div>

            <div className="space-y-2 rounded-xl border border-[var(--border-warm)] bg-[var(--bg-paper)] p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-semibold text-[var(--ink)]">
                  Juegos incluidos ({newCodeGameIds.length} seleccionados — mínimo 1)
                </p>
                {sortedGamesForCodes.length > 1 && (
                  <button
                    type="button"
                    onClick={() =>
                      setNewCodeGameIds((prev) =>
                        prev.length === sortedGamesForCodes.length
                          ? []
                          : sortedGamesForCodes.map((g) => g.id)
                      )
                    }
                    className="text-xs font-semibold text-[var(--accent-terracotta)] hover:underline"
                  >
                    {newCodeGameIds.length === sortedGamesForCodes.length
                      ? "Deseleccionar todos"
                      : "Seleccionar todos"}
                  </button>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                {sortedGamesForCodes.map((g) => {
                  const active = newCodeGameIds.includes(g.id);
                  return (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() =>
                        setNewCodeGameIds((prev) =>
                          active
                            ? prev.filter((id) => id !== g.id)
                            : [...prev, g.id]
                        )
                      }
                      className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                        active
                          ? "border-[var(--accent-terracotta)] bg-[var(--accent-terracotta)]/10 text-[var(--ink)] shadow-2xs"
                          : "border-[var(--border-warm)] bg-white text-[var(--ink-muted)] opacity-75 hover:opacity-100"
                      }`}
                    >
                      {active && <Check className="h-3.5 w-3.5 text-[var(--accent-terracotta)]" />}
                      <span>{locale === "en" ? g.titleEn : g.titleEs}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </form>

          <div className="overflow-x-auto rounded-2xl border border-[var(--border-warm)] bg-[var(--bg-card)]">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[var(--border-warm)] bg-[var(--bg-linen)]/60 text-xs uppercase text-[var(--ink-muted)]">
                <tr>
                  <th className="px-4 py-3">Código</th>
                  <th className="px-4 py-3">Fecha</th>
                  <th className="px-4 py-3">Descripción</th>
                  <th className="px-4 py-3">Juegos</th>
                  <th className="px-4 py-3">Usos</th>
                  <th className="px-4 py-3">Usuarios</th>
                  <th className="px-4 py-3 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-warm)]">
                {activeCodes.length === 0 ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="px-4 py-8 text-center text-sm text-[var(--ink-muted)]"
                    >
                      No hay códigos activos disponibles.
                    </td>
                  </tr>
                ) : (
                  activeCodes.map((c) => {
                  const includedGames =
                    c.games && c.games.length > 0
                      ? c.games.map((entry) => entry.game)
                      : [c.game];
                  const isEditing = editingCodeId === c.id;
                  const redemptionsCount = c.redemptions?.length ?? 0;

                  return (
                    <tr key={c.id}>
                      <td className="px-4 py-3 font-mono text-xs font-bold">
                        <CodeValueCell
                          code={c.code}
                          copied={copiedCodeId === c.id}
                          onCopy={() => void handleCopyCode(c.id, c.code)}
                        />
                      </td>
                      <td className="px-4 py-3 text-xs text-[var(--ink-muted)] whitespace-nowrap">
                        {new Date(c.createdAt).toLocaleDateString(
                          locale === "en" ? "en-US" : "es-ES",
                          { dateStyle: "medium" }
                        )}
                      </td>
                      <td className="max-w-xs px-4 py-3 text-xs text-[var(--ink-muted)]">
                        {isEditing ? (
                          <input
                            type="text"
                            maxLength={100}
                            value={editingCodeDescription}
                            onChange={(e) => setEditingCodeDescription(e.target.value)}
                            placeholder="Descripción (opcional)"
                            className="w-full min-w-[160px] rounded-lg border border-[var(--border-warm)] bg-[var(--bg-paper)] px-2 py-1 text-xs text-[var(--ink)]"
                          />
                        ) : (
                          c.description || "—"
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="inline-flex items-center gap-2">
                          <span className="font-mono text-xs font-semibold text-[var(--ink)]">
                            {includedGames.length}
                          </span>
                          <button
                            type="button"
                            onClick={() => setViewingGamesCodeId(c.id)}
                            className="inline-flex items-center justify-center rounded-lg border border-[var(--border-warm)] bg-[var(--bg-paper)] p-1.5 text-[var(--ink)] transition hover:bg-[var(--bg-linen)]"
                            title="Ver juegos incluidos"
                            aria-label="Ver juegos incluidos"
                          >
                            <Eye className="h-3.5 w-3.5 text-[var(--accent-terracotta)]" />
                          </button>
                        </div>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs">
                        {isEditing ? (
                          <div className="flex items-center gap-2">
                            <span>{c.usedCount} /</span>
                            <input
                              type="number"
                              min={Math.max(1, c.usedCount)}
                              value={editingCodeMaxUses}
                              onChange={(e) =>
                                setEditingCodeMaxUses(Number(e.target.value))
                              }
                              className="w-20 rounded-lg border border-[var(--border-warm)] bg-[var(--bg-paper)] px-2 py-1 text-xs"
                            />
                          </div>
                        ) : (
                          <span>
                            {c.usedCount} / {c.maxUses}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => setViewingRedemptionsCodeId(c.id)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-warm)] bg-[var(--bg-paper)] px-2.5 py-1 text-xs font-semibold text-[var(--ink)] transition hover:bg-[var(--bg-linen)]"
                        >
                          <Users className="h-3.5 w-3.5 text-[var(--accent-terracotta)]" />
                          {redemptionsCount}{" "}
                          {redemptionsCount === 1 ? "usuario" : "usuarios"}
                        </button>
                      </td>
                      <td className="px-4 py-3 text-right">
                        {isEditing ? (
                          <div className="inline-flex gap-1.5">
                            <button
                              type="button"
                              disabled={savingCodeId === c.id}
                              onClick={() => handleSaveCodeEdit(c)}
                              className="rounded-lg bg-[var(--accent-forest)] px-2.5 py-1 text-[11px] font-semibold text-white hover:opacity-90 disabled:opacity-50"
                            >
                              Guardar
                            </button>
                            <button
                              type="button"
                              disabled={savingCodeId === c.id}
                              onClick={() => setEditingCodeId(null)}
                              className="rounded-lg border border-[var(--border-warm)] px-2 py-1 text-[11px] font-semibold text-[var(--ink)] hover:bg-[var(--bg-linen)] disabled:opacity-50"
                            >
                              Cancelar
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex gap-1.5">
                            <button
                              type="button"
                              onClick={() => startEditCode(c)}
                              className="rounded-lg border border-[var(--border-warm)] p-1.5 text-[var(--ink)] hover:bg-[var(--bg-linen)]"
                              title="Editar código"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={deletingCodeId === c.id}
                              onClick={() => handleDeleteCode(c)}
                              className="rounded-lg border border-[var(--border-warm)] p-1.5 text-red-700 hover:bg-red-50 disabled:opacity-40"
                              title="Eliminar código"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })
                )}
              </tbody>
            </table>
          </div>

          {/* Archived Codes Search */}
          <div className="space-y-4 rounded-2xl border border-[var(--border-warm)] bg-[var(--bg-card)] p-4">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div>
                <h3 className="font-display text-base font-bold text-[var(--ink)]">
                  Códigos archivados ({archivedCodes.length})
                </h3>
                <p className="text-xs text-[var(--ink-muted)]">
                  Busca entre los códigos ya consumidos por código o descripción.
                </p>
              </div>
              <div className="relative w-full sm:max-w-sm">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]" />
                <input
                  type="search"
                  value={archivedCodeSearch}
                  onChange={(e) => setArchivedCodeSearch(e.target.value)}
                  placeholder="Buscar por código o descripción..."
                  className="w-full rounded-xl border border-[var(--border-warm)] bg-[var(--bg-paper)] py-2 pr-3 pl-9 text-sm text-[var(--ink)] focus:border-[var(--accent-terracotta)] focus:outline-none"
                />
              </div>
            </div>

            {archivedCodeSearch.trim() !== "" && (
              matchedArchivedCodes.length === 0 ? (
                <p className="py-4 text-center text-xs text-[var(--ink-muted)]">
                  No se encontraron códigos archivados que coincidan con «{archivedCodeSearch.trim()}».
                </p>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-[var(--border-warm)] bg-[var(--bg-paper)]">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-[var(--border-warm)] bg-[var(--bg-linen)]/60 text-xs uppercase text-[var(--ink-muted)]">
                      <tr>
                        <th className="px-4 py-3">Código</th>
                        <th className="px-4 py-3">Fecha</th>
                        <th className="px-4 py-3">Descripción</th>
                        <th className="px-4 py-3">Juegos</th>
                        <th className="px-4 py-3">Usos</th>
                        <th className="px-4 py-3">Usuarios</th>
                        <th className="px-4 py-3 text-right">Acciones</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-warm)]">
                      {matchedArchivedCodes.map((c) => {
                        const includedGames =
                          c.games && c.games.length > 0
                            ? c.games.map((entry) => entry.game)
                            : [c.game];
                        const redemptionsCount = c.redemptions?.length ?? 0;

                        return (
                          <tr key={c.id}>
                            <td className="px-4 py-3 font-mono text-xs font-bold">
                              <CodeValueCell
                                code={c.code}
                                copied={copiedCodeId === c.id}
                                onCopy={() => void handleCopyCode(c.id, c.code)}
                              />
                            </td>
                            <td className="px-4 py-3 text-xs text-[var(--ink-muted)] whitespace-nowrap">
                              {new Date(c.createdAt).toLocaleDateString(
                                locale === "en" ? "en-US" : "es-ES",
                                { dateStyle: "medium" }
                              )}
                            </td>
                            <td className="max-w-xs px-4 py-3 text-xs text-[var(--ink-muted)]">
                              {c.description || "—"}
                            </td>
                            <td className="px-4 py-3">
                              <div className="inline-flex items-center gap-2">
                                <span className="font-mono text-xs font-semibold text-[var(--ink)]">
                                  {includedGames.length}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => setViewingGamesCodeId(c.id)}
                                  className="inline-flex items-center justify-center rounded-lg border border-[var(--border-warm)] bg-[var(--bg-card)] p-1.5 text-[var(--ink)] transition hover:bg-[var(--bg-linen)]"
                                  title="Ver juegos incluidos"
                                  aria-label="Ver juegos incluidos"
                                >
                                  <Eye className="h-3.5 w-3.5 text-[var(--accent-terracotta)]" />
                                </button>
                              </div>
                            </td>
                            <td className="px-4 py-3 font-mono text-xs">
                              {c.usedCount} / {c.maxUses}
                            </td>
                            <td className="px-4 py-3">
                              <button
                                type="button"
                                onClick={() => setViewingRedemptionsCodeId(c.id)}
                                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-warm)] bg-[var(--bg-card)] px-2.5 py-1 text-xs font-semibold text-[var(--ink)] transition hover:bg-[var(--bg-linen)]"
                              >
                                <Users className="h-3.5 w-3.5 text-[var(--accent-terracotta)]" />
                                {redemptionsCount}{" "}
                                {redemptionsCount === 1 ? "usuario" : "usuarios"}
                              </button>
                            </td>
                            <td className="px-4 py-3 text-right">
                              <button
                                type="button"
                                disabled={deletingCodeId === c.id}
                                onClick={() => handleDeleteCode(c)}
                                className="rounded-lg border border-[var(--border-warm)] bg-[var(--bg-card)] p-1.5 text-red-700 hover:bg-red-50 disabled:opacity-40"
                                title="Eliminar código"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )
            )}
          </div>

          {viewingRedemptionsCode && (
            <div
              className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
              onClick={() => setViewingRedemptionsCodeId(null)}
            >
              <div
                className="w-full max-w-2xl rounded-2xl border border-[var(--border-warm)] bg-[var(--bg-card)] p-6 shadow-2xl"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-start justify-between gap-4 border-b border-[var(--border-warm)] pb-3">
                  <div>
                    <h3 className="font-display text-lg font-bold text-[var(--ink)]">
                      Usuarios que han canjeado{" "}
                      <span className="font-mono text-[var(--accent-terracotta)]">
                        {viewingRedemptionsCode.code}
                      </span>
                    </h3>
                    <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                      Total de canjes registrados:{" "}
                      {viewingRedemptionsCode.redemptions.length} /{" "}
                      {viewingRedemptionsCode.maxUses}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setViewingRedemptionsCodeId(null)}
                    aria-label="Cerrar listado"
                    className="rounded-full border border-[var(--border-warm)] p-1.5 text-[var(--ink)] hover:bg-[var(--bg-linen)]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                {viewingRedemptionsCode.redemptions.length === 0 ? (
                  <p className="py-8 text-center text-sm text-[var(--ink-muted)]">
                    Ningún usuario registrado ha canjeado este código todavía.
                  </p>
                ) : (
                  <div className="mt-4 max-h-80 overflow-y-auto rounded-xl border border-[var(--border-warm)] bg-[var(--bg-paper)]">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-[var(--border-warm)] bg-[var(--bg-linen)]/60 uppercase text-[var(--ink-muted)]">
                        <tr>
                          <th className="px-3 py-2">Usuario</th>
                          <th className="px-3 py-2">Email</th>
                          <th className="px-3 py-2">Fecha de canje</th>
                          <th className="px-3 py-2 text-right">Acciones</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--border-warm)]">
                        {viewingRedemptionsCode.redemptions.map((r) => (
                          <tr key={r.id}>
                            <td className="px-3 py-2 font-semibold text-[var(--ink)]">
                              {r.user.name || "Sin nombre"}
                            </td>
                            <td className="px-3 py-2 font-mono text-[var(--ink-muted)]">
                              {r.user.email}
                            </td>
                            <td className="px-3 py-2 text-[var(--ink-muted)]">
                              {new Date(r.createdAt).toLocaleString(
                                locale === "en" ? "en-US" : "es-ES",
                                {
                                  dateStyle: "medium",
                                  timeStyle: "short",
                                }
                              )}
                            </td>
                            <td className="px-3 py-2 text-right">
                              <button
                                type="button"
                                disabled={deletingRedemptionId === r.id}
                                onClick={() =>
                                  handleDeleteRedemption(
                                    viewingRedemptionsCode,
                                    r
                                  )
                                }
                                className="inline-flex items-center justify-center rounded-lg border border-[var(--border-warm)] p-1.5 text-red-700 hover:bg-red-50 disabled:opacity-40"
                                title="Anular canje y quitar juego(s) de la biblioteca"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {viewingGamesCode && (() => {
            const modalGames =
              viewingGamesCode.games && viewingGamesCode.games.length > 0
                ? viewingGamesCode.games.map((entry) => entry.game)
                : [viewingGamesCode.game];

            return (
              <div
                className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
                onClick={() => setViewingGamesCodeId(null)}
              >
                <div
                  className="w-full max-w-lg rounded-2xl border border-[var(--border-warm)] bg-[var(--bg-card)] p-6 shadow-2xl"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="flex items-start justify-between gap-4 border-b border-[var(--border-warm)] pb-3">
                    <div>
                      <h3 className="font-display text-lg font-bold text-[var(--ink)]">
                        Juegos incluidos en{" "}
                        <span className="font-mono text-[var(--accent-terracotta)]">
                          {viewingGamesCode.code}
                        </span>
                      </h3>
                      <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                        Total: {modalGames.length}{" "}
                        {modalGames.length === 1 ? "juego" : "juegos"}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setViewingGamesCodeId(null)}
                      aria-label="Cerrar listado"
                      className="rounded-full border border-[var(--border-warm)] p-1.5 text-[var(--ink)] hover:bg-[var(--bg-linen)]"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  <ul className="mt-4 max-h-80 divide-y divide-[var(--border-warm)] overflow-y-auto rounded-xl border border-[var(--border-warm)] bg-[var(--bg-paper)]">
                    {modalGames.map((g, idx) => (
                      <li
                        key={g.id}
                        className="flex items-center gap-2.5 px-3.5 py-2.5 text-sm font-medium text-[var(--ink)]"
                      >
                        <span className="font-mono text-xs text-[var(--ink-muted)]">
                          {idx + 1}.
                        </span>
                        <span>{locale === "en" ? g.titleEn : g.titleEs}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            );
          })()}
        </div>
      )}
      {/* Hero Banner Tab */}
      {tab === "banner" && (
        <div className="mt-6 space-y-6">
          <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[var(--border-warm)] bg-[var(--bg-card)] p-5 sm:flex-row sm:items-center">
            <div>
              <h2 className="font-display text-lg font-bold text-[var(--ink)]">
                Imágenes del Hero Banner (carpeta R2 <code className="font-mono text-sm">herobanner/</code>)
              </h2>
              <p className="mt-1 text-xs text-[var(--ink-muted)]">
                Se muestran a ancho completo en la portada. Si subes varias, rotarán automáticamente como carrusel. Recomendado: formato panorámico (ej. 1920×420 px).
              </p>
            </div>

            <label
              className={`inline-flex cursor-pointer items-center gap-2 self-start rounded-xl px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition ${
                r2Ready && !bannerBusy
                  ? "bg-[var(--accent-terracotta)] hover:bg-[var(--accent-terracotta-dark)]"
                  : "pointer-events-none bg-stone-400"
              }`}
            >
              <Upload className="h-4 w-4" />
              {bannerBusy ? "Procesando..." : "Subir imagen(es)"}
              <input
                type="file"
                accept="image/*"
                multiple
                disabled={!r2Ready || bannerBusy}
                className="hidden"
                onChange={(e) => {
                  if (e.target.files) {
                    handleUploadBanners(e.target.files);
                    e.target.value = "";
                  }
                }}
              />
            </label>
          </div>

          {banners.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[var(--border-warm)] bg-[var(--bg-card)] p-10 text-center text-sm text-[var(--ink-muted)]">
              No hay imágenes en <code className="font-mono">herobanner/</code> todavía. Sube la primera imagen arriba.
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--ink-muted)]">
                <span>
                  Arrastra y suelta las tarjetas (o usa las flechas) para elegir el orden exacto en portada.
                </span>
                {bannerOrderStatus && (
                  <span className="font-semibold text-[var(--accent-forest)]">
                    {bannerOrderStatus}
                  </span>
                )}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                {banners.map((b, idx) => {
                  const isDragged = draggedBannerKey === b.key;
                  const isDragOver =
                    dragOverBannerKey === b.key && draggedBannerKey !== b.key;

                  return (
                    <div
                      key={b.key}
                      draggable={!bannerBusy}
                      onDragStart={() => {
                        setDraggedBannerKey(b.key);
                        setBannerOrderStatus(null);
                      }}
                      onDragOver={(e) => {
                        e.preventDefault();
                        if (dragOverBannerKey !== b.key) {
                          setDragOverBannerKey(b.key);
                        }
                      }}
                      onDragLeave={() => {
                        if (dragOverBannerKey === b.key) {
                          setDragOverBannerKey(null);
                        }
                      }}
                      onDrop={(e) => {
                        e.preventDefault();
                        handleBannerDrop(b.key);
                      }}
                      onDragEnd={() => {
                        setDraggedBannerKey(null);
                        setDragOverBannerKey(null);
                      }}
                      className={`cursor-grab overflow-hidden rounded-2xl border-2 bg-[var(--bg-card)] shadow-xs transition active:cursor-grabbing ${
                        isDragOver
                          ? "border-[var(--accent-terracotta)] ring-2 ring-[var(--accent-terracotta)]/25"
                          : isDragged
                            ? "border-[var(--border-warm)] opacity-50"
                            : "border-[var(--border-warm)]"
                      }`}
                    >
                      <div className="relative h-40 w-full bg-[var(--bg-linen)]">
                        <img
                          src={b.url}
                          alt={b.name}
                          draggable={false}
                          className="h-full w-full object-cover"
                        />
                        <span className="absolute top-2.5 left-2.5 inline-flex items-center gap-1 rounded-full bg-black/75 px-2.5 py-0.5 font-mono text-xs font-bold text-white backdrop-blur-xs">
                          <GripVertical className="h-3.5 w-3.5 text-white/80" />
                          #{idx + 1}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2 p-3.5">
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-mono text-xs font-semibold text-[var(--ink)]">
                            {b.key}
                          </p>
                          <p className="font-mono text-[11px] text-[var(--ink-muted)]">
                            {formatBytes(b.size)}
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-1.5">
                          <button
                            type="button"
                            disabled={bannerBusy || idx === 0}
                            onClick={() => moveBannerByOffset(idx, -1)}
                            title="Mover antes"
                            className="rounded-lg border border-[var(--border-warm)] p-1.5 text-[var(--ink)] hover:bg-[var(--bg-linen)] disabled:opacity-35"
                          >
                            <ArrowLeft className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={bannerBusy || idx === banners.length - 1}
                            onClick={() => moveBannerByOffset(idx, 1)}
                            title="Mover después"
                            className="rounded-lg border border-[var(--border-warm)] p-1.5 text-[var(--ink)] hover:bg-[var(--bg-linen)] disabled:opacity-35"
                          >
                            <ArrowRight className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={bannerBusy}
                            onClick={() => handleDeleteBanner(b.key)}
                            className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Borrar
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Users Tab */}
      {tab === "users" && (
        <div className="mt-6 space-y-4">
          <div className="relative max-w-sm">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]" />
            <input
              type="search"
              value={userSearch}
              onChange={(e) => setUserSearch(e.target.value)}
              placeholder="Buscar por nombre o email..."
              className="w-full rounded-xl border border-[var(--border-warm)] bg-[var(--bg-card)] py-2 pr-3 pl-9 text-sm text-[var(--ink)] focus:border-[var(--accent-terracotta)] focus:outline-none"
            />
          </div>

          <div className="overflow-x-auto rounded-2xl border border-[var(--border-warm)] bg-[var(--bg-card)]">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[var(--border-warm)] bg-[var(--bg-linen)]/60 text-xs uppercase text-[var(--ink-muted)]">
                <tr>
                  <th className="px-4 py-3">Usuario</th>
                  <th className="px-4 py-3">Email</th>
                  <th className="px-4 py-3">Rol</th>
                  <th className="px-4 py-3">Registro</th>
                  <th className="px-4 py-3">Juegos</th>
                  <th className="px-4 py-3 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-warm)]">
                {users
                  .filter((u) => {
                    const q = userSearch.trim().toLowerCase();
                    if (!q) return true;
                    return (
                      (u.name ?? "").toLowerCase().includes(q) ||
                      u.email.toLowerCase().includes(q)
                    );
                  })
                  .map((u) => (
                    <tr key={u.id}>
                      <td className="px-4 py-3 font-semibold text-[var(--ink)]">
                        {u.name || "Sin nombre"}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-[var(--ink-muted)]">
                        {u.email}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            u.role === "ADMIN"
                              ? "bg-[var(--accent-terracotta)]/15 text-[var(--accent-terracotta)]"
                              : "bg-[var(--bg-linen)] text-[var(--ink)]"
                          }`}
                        >
                          {u.role}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-[var(--ink-muted)]">
                        {new Date(u.createdAt).toLocaleDateString(
                          locale === "en" ? "en-US" : "es-ES",
                          { dateStyle: "medium" }
                        )}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs">
                        {u.library.length}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex flex-wrap justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setViewingUserDetails(u)}
                            className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-warm)] bg-[var(--bg-paper)] px-2.5 py-1.5 text-xs font-semibold text-[var(--ink)] transition hover:bg-[var(--bg-linen)]"
                            title="Ver datos del usuario"
                          >
                            <UserIcon className="h-3.5 w-3.5 text-[var(--accent-terracotta)]" />
                            <span>Datos</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setViewingUserGamesId(u.id)}
                            className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-warm)] bg-[var(--bg-paper)] px-2.5 py-1.5 text-xs font-semibold text-[var(--ink)] transition hover:bg-[var(--bg-linen)]"
                            title="Ver juegos en su biblioteca"
                          >
                            <BookOpen className="h-3.5 w-3.5 text-[var(--accent-forest)]" />
                            <span>Juegos ({u.library.length})</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>

          {viewingUserDetails && (
            <div
              className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
              onClick={() => setViewingUserDetails(null)}
            >
              <div
                className="w-full max-w-lg rounded-2xl border border-[var(--border-warm)] bg-[var(--bg-card)] p-6 shadow-2xl"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-start justify-between gap-4 border-b border-[var(--border-warm)] pb-3">
                  <div>
                    <h3 className="font-display text-lg font-bold text-[var(--ink)]">
                      Datos del usuario
                    </h3>
                    <p className="mt-0.5 font-mono text-xs text-[var(--ink-muted)]">
                      {viewingUserDetails.email}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setViewingUserDetails(null)}
                    aria-label="Cerrar datos"
                    className="rounded-full border border-[var(--border-warm)] p-1.5 text-[var(--ink)] hover:bg-[var(--bg-linen)]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <dl className="mt-4 grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
                  <div className="rounded-xl border border-[var(--border-warm)] bg-[var(--bg-paper)] p-3">
                    <dt className="text-[11px] font-semibold uppercase text-[var(--ink-muted)]">
                      Nombre
                    </dt>
                    <dd className="mt-0.5 font-semibold text-[var(--ink)]">
                      {viewingUserDetails.name || "Sin nombre"}
                    </dd>
                  </div>
                  <div className="rounded-xl border border-[var(--border-warm)] bg-[var(--bg-paper)] p-3">
                    <dt className="text-[11px] font-semibold uppercase text-[var(--ink-muted)]">
                      Email
                    </dt>
                    <dd className="mt-0.5 break-all font-mono text-xs text-[var(--ink)]">
                      {viewingUserDetails.email}
                    </dd>
                  </div>
                  <div className="rounded-xl border border-[var(--border-warm)] bg-[var(--bg-paper)] p-3">
                    <dt className="text-[11px] font-semibold uppercase text-[var(--ink-muted)]">
                      Rol / Idioma
                    </dt>
                    <dd className="mt-0.5 text-[var(--ink)]">
                      {viewingUserDetails.role} ·{" "}
                      {viewingUserDetails.preferredLocale.toUpperCase()}
                    </dd>
                  </div>
                  <div className="rounded-xl border border-[var(--border-warm)] bg-[var(--bg-paper)] p-3">
                    <dt className="text-[11px] font-semibold uppercase text-[var(--ink-muted)]">
                      Acceso configurado
                    </dt>
                    <dd className="mt-0.5 text-xs text-[var(--ink)]">
                      {[
                        viewingUserDetails.hasPassword ? "Contraseña" : null,
                        ...viewingUserDetails.authProviders,
                      ]
                        .filter(Boolean)
                        .join(", ") || "Email / Enlace mágico"}
                    </dd>
                  </div>
                  <div className="rounded-xl border border-[var(--border-warm)] bg-[var(--bg-paper)] p-3">
                    <dt className="text-[11px] font-semibold uppercase text-[var(--ink-muted)]">
                      Fecha de registro
                    </dt>
                    <dd className="mt-0.5 text-xs text-[var(--ink)]">
                      {new Date(viewingUserDetails.createdAt).toLocaleString(
                        locale === "en" ? "en-US" : "es-ES",
                        { dateStyle: "medium", timeStyle: "short" }
                      )}
                    </dd>
                  </div>
                  <div className="rounded-xl border border-[var(--border-warm)] bg-[var(--bg-paper)] p-3">
                    <dt className="text-[11px] font-semibold uppercase text-[var(--ink-muted)]">
                      Actividad
                    </dt>
                    <dd className="mt-0.5 text-xs text-[var(--ink)]">
                      {viewingUserDetails.library.length} juegos ·{" "}
                      {viewingUserDetails.ordersCount} pedidos
                    </dd>
                  </div>
                  <div className="rounded-xl border border-[var(--border-warm)] bg-[var(--bg-paper)] p-3">
                    <dt className="text-[11px] font-semibold uppercase text-[var(--ink-muted)]">
                      País
                    </dt>
                    <dd className="mt-0.5 text-xs font-medium text-[var(--ink)]">
                      {viewingUserDetails.country
                        ? `${getCountryLabel(viewingUserDetails.country, locale)} (${viewingUserDetails.country})`
                        : "—"}
                    </dd>
                  </div>
                  <div className="rounded-xl border border-[var(--border-warm)] bg-[var(--bg-paper)] p-3">
                    <dt className="text-[11px] font-semibold uppercase text-[var(--ink-muted)]">
                      ID interno
                    </dt>
                    <dd className="mt-0.5 break-all font-mono text-xs text-[var(--ink-muted)]">
                      {viewingUserDetails.id}
                    </dd>
                  </div>
                </dl>
              </div>
            </div>
          )}

          {viewingUserGames && (
            <div
              className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
              onClick={() => setViewingUserGamesId(null)}
            >
              <div
                className="w-full max-w-2xl rounded-2xl border border-[var(--border-warm)] bg-[var(--bg-card)] p-6 shadow-2xl"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-start justify-between gap-4 border-b border-[var(--border-warm)] pb-3">
                  <div>
                    <h3 className="font-display text-lg font-bold text-[var(--ink)]">
                      Biblioteca de {viewingUserGames.name || viewingUserGames.email}
                    </h3>
                    <p className="mt-0.5 text-xs text-[var(--ink-muted)]">
                      Total: {viewingUserGames.library.length}{" "}
                      {viewingUserGames.library.length === 1 ? "juego" : "juegos"}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setViewingUserGamesId(null)}
                    aria-label="Cerrar juegos"
                    className="rounded-full border border-[var(--border-warm)] p-1.5 text-[var(--ink)] hover:bg-[var(--bg-linen)]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                {viewingUserGames.library.length === 0 ? (
                  <p className="py-8 text-center text-sm text-[var(--ink-muted)]">
                    Este usuario aún no tiene ningún juego en su biblioteca.
                  </p>
                ) : (
                  <div className="mt-4 max-h-96 overflow-y-auto rounded-xl border border-[var(--border-warm)] bg-[var(--bg-paper)]">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-[var(--border-warm)] bg-[var(--bg-linen)]/60 uppercase text-[var(--ink-muted)]">
                        <tr>
                          <th className="px-3 py-2">Juego</th>
                          <th className="px-3 py-2">Origen</th>
                          <th className="px-3 py-2">Fecha</th>
                          <th className="px-3 py-2 text-right">Acciones</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--border-warm)]">
                        {viewingUserGames.library.map((entry) => {
                          const gameTitle =
                            locale === "en" ? entry.game.titleEn : entry.game.titleEs;
                          const sourceLabel =
                            entry.acquiredVia === "PURCHASE"
                              ? "Compra"
                              : entry.acquiredVia === "REDEEM_CODE"
                                ? "Código"
                                : entry.acquiredVia === "CLAIMED_GUEST"
                                  ? "Invitado reclamado"
                                  : "Gratuito";

                          return (
                            <tr key={entry.id}>
                              <td className="px-3 py-2">
                                <div className="flex items-center gap-2.5">
                                  <img
                                    src={resolveMediaUrl(entry.game.coverImageUrl)}
                                    alt={gameTitle}
                                    className="h-9 w-9 rounded-md border border-[var(--border-warm)] object-cover"
                                  />
                                  <a
                                    href={`/games/${entry.game.slug}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="font-semibold text-[var(--ink)] hover:text-[var(--accent-terracotta)] hover:underline"
                                  >
                                    {gameTitle}
                                  </a>
                                </div>
                              </td>
                              <td className="px-3 py-2">
                                <span className="rounded-full bg-[var(--bg-linen)] px-2 py-0.5 font-medium text-[var(--ink)]">
                                  {sourceLabel}
                                </span>
                              </td>
                              <td className="px-3 py-2 text-[var(--ink-muted)]">
                                {new Date(entry.createdAt).toLocaleDateString(
                                  locale === "en" ? "en-US" : "es-ES",
                                  { dateStyle: "medium" }
                                )}
                              </td>
                              <td className="px-3 py-2 text-right">
                                <button
                                  type="button"
                                  disabled={deletingLibraryEntryId === entry.id}
                                  onClick={() =>
                                    handleDeleteUserLibraryGame(
                                      viewingUserGames,
                                      entry
                                    )
                                  }
                                  className="inline-flex items-center justify-center rounded-lg border border-[var(--border-warm)] p-1.5 text-red-700 hover:bg-red-50 disabled:opacity-40"
                                  title="Eliminar juego de la biblioteca del usuario"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Messages Tab */}
      {tab === "messages" && (
        <div className="mt-6 space-y-4">
          <div className="overflow-x-auto rounded-2xl border border-[var(--border-warm)] bg-[var(--bg-card)]">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[var(--border-warm)] bg-[var(--bg-linen)]/60 text-xs uppercase text-[var(--ink-muted)]">
                <tr>
                  <th className="px-4 py-3">Fecha</th>
                  <th className="px-4 py-3">Nombre</th>
                  <th className="px-4 py-3">Email</th>
                  <th className="px-4 py-3">Nº Pedido</th>
                  <th className="px-4 py-3">Mensaje</th>
                  <th className="px-4 py-3">Estado</th>
                  <th className="px-4 py-3 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-warm)]">
                {messages.length === 0 ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="px-4 py-8 text-center text-sm text-[var(--ink-muted)]"
                    >
                      No hay mensajes recibidos.
                    </td>
                  </tr>
                ) : (
                  messages.map((m) => (
                    <tr key={m.id}>
                      <td className="px-4 py-3 text-xs text-[var(--ink-muted)] whitespace-nowrap">
                        {new Date(m.createdAt).toLocaleString(
                          locale === "en" ? "en-US" : "es-ES",
                          { dateStyle: "short", timeStyle: "short" }
                        )}
                      </td>
                      <td className="px-4 py-3 font-semibold text-[var(--ink)]">
                        {m.name}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-[var(--ink-muted)]">
                        {m.email}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-[var(--ink-muted)]">
                        {m.orderNumber || "—"}
                      </td>
                      <td className="max-w-xs px-4 py-3 text-xs text-[var(--ink-muted)]">
                        <span className="line-clamp-2">{m.message}</span>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            m.repliedAt
                              ? "bg-[var(--accent-forest)]/15 text-[var(--accent-forest)]"
                              : "bg-amber-100 text-amber-800"
                          }`}
                        >
                          {m.repliedAt ? "Respondido" : "Pendiente"}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => openMessageModal(m)}
                            className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-warm)] bg-[var(--bg-paper)] px-2.5 py-1.5 text-xs font-semibold text-[var(--ink)] transition hover:bg-[var(--bg-linen)]"
                            title="Ver y responder mensaje"
                          >
                            <Eye className="h-3.5 w-3.5 text-[var(--accent-terracotta)]" />
                            <span>Ver</span>
                          </button>
                          <button
                            type="button"
                            disabled={deletingMessageId === m.id}
                            onClick={() => handleDeleteContactMessage(m)}
                            className="inline-flex items-center justify-center rounded-lg border border-[var(--border-warm)] p-1.5 text-red-700 hover:bg-red-50 disabled:opacity-40"
                            title="Eliminar mensaje"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {viewingMessage && (
            <div
              className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
              onClick={() => setViewingMessageId(null)}
            >
              <div
                className="flex max-h-[88vh] w-full max-w-xl flex-col rounded-2xl border border-[var(--border-warm)] bg-[var(--bg-card)] p-6 shadow-2xl"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-start justify-between gap-4 border-b border-[var(--border-warm)] pb-3">
                  <div>
                    <h3 className="font-display text-lg font-bold text-[var(--ink)]">
                      Mensaje de {viewingMessage.name}
                    </h3>
                    <p className="mt-0.5 font-mono text-xs text-[var(--ink-muted)]">
                      {viewingMessage.email}
                      {viewingMessage.orderNumber
                        ? ` · Pedido: ${viewingMessage.orderNumber}`
                        : ""}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setViewingMessageId(null)}
                    className="rounded-lg p-1.5 text-[var(--ink-muted)] hover:bg-[var(--bg-paper)]"
                    aria-label="Cerrar"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div className="mt-4 space-y-4 overflow-y-auto pr-1">
                  <div className="rounded-xl border border-[var(--border-warm)] bg-[var(--bg-paper)] p-4">
                    <div className="mb-1.5 flex items-center justify-between text-[11px] uppercase tracking-wider text-[var(--ink-muted)]">
                      <span>Consulta recibida</span>
                      <span>
                        {new Date(viewingMessage.createdAt).toLocaleString(
                          locale === "en" ? "en-US" : "es-ES",
                          { dateStyle: "medium", timeStyle: "short" }
                        )}
                      </span>
                    </div>
                    <p className="whitespace-pre-line text-sm leading-relaxed text-[var(--ink)]">
                      {viewingMessage.message}
                    </p>
                  </div>

                  {viewingMessage.replyText && viewingMessage.repliedAt && (
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5 text-xs text-emerald-950">
                      <p className="mb-1 font-semibold">
                        Última respuesta enviada (
                        {new Date(viewingMessage.repliedAt).toLocaleString(
                          locale === "en" ? "en-US" : "es-ES",
                          { dateStyle: "short", timeStyle: "short" }
                        )}
                        ):
                      </p>
                      <p className="whitespace-pre-line">{viewingMessage.replyText}</p>
                    </div>
                  )}

                  <form onSubmit={handleSendMessageReply} className="space-y-3">
                    {replyError && (
                      <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
                        {replyError}
                      </div>
                    )}

                    <div>
                      <div className="mb-1.5 flex items-center justify-between gap-2">
                        <label
                          htmlFor="admin-reply-textarea"
                          className="text-xs font-semibold text-[var(--ink)]"
                        >
                          Responder a {viewingMessage.email}
                        </label>
                        <span className="font-mono text-[11px] text-[var(--ink-muted)]">
                          {replyDraft.length}/1000
                        </span>
                      </div>
                      <textarea
                        id="admin-reply-textarea"
                        required
                        maxLength={1000}
                        rows={5}
                        value={replyDraft}
                        onChange={(e) => setReplyDraft(e.target.value)}
                        placeholder="Escribe tu respuesta (máximo 1000 caracteres)..."
                        className="w-full rounded-xl border border-[var(--border-warm)] bg-[var(--bg-paper)] px-3 py-2 text-sm text-[var(--ink)] focus:border-[var(--accent-terracotta)] focus:outline-none"
                      />
                    </div>

                    <div className="flex justify-end gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setViewingMessageId(null)}
                        className="rounded-xl border border-[var(--border-warm)] px-4 py-2 text-xs font-semibold text-[var(--ink)] hover:bg-[var(--bg-linen)]"
                      >
                        Cancelar
                      </button>
                      <button
                        type="submit"
                        disabled={sendingReply || !replyDraft.trim()}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-terracotta)] px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[var(--accent-terracotta-dark)] disabled:opacity-50"
                      >
                        <Send className="h-3.5 w-3.5" />
                        {sendingReply ? "Enviando..." : "Enviar"}
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
