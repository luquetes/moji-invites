"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import {
  DndContext,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Eye, EyeOff, GripVertical, Lock, Save } from "lucide-react";
import type { EventContent, InviteEvent, ModuleId, ModuleState } from "@/lib/types";
import { MODULE_CATALOG, moduleLabel } from "@/lib/modules";
import { getTemplate } from "@/lib/templates";
import { InvitationView } from "@/components/invitation/InvitationView";
import { cn } from "@/lib/cn";
import { createDebounced } from "@/lib/debounce";
import { markEditorClean, markEditorDirty } from "@/lib/editorSync";
import { formatDateTime, toDateInputValue, withDateInputValue } from "@/lib/format";

const SAVE_DEBOUNCE_MS = 2000;

export function EditorShell({ initial }: { initial: InviteEvent }) {
  const [event, setEvent] = useState(initial);
  const [tab, setTab] = useState<"modulos" | "contenido" | "estilo">("modulos");
  const [highlight, setHighlight] = useState<ModuleId>("cover");
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [lastSavedAt, setLastSavedAt] = useState(initial.updatedAt);
  const [publishing, setPublishing] = useState(false);
  const template = getTemplate(event.templateSlug);
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));

  const eventRef = useRef(event);
  eventRef.current = event;
  const dirtyRef = useRef(false);
  const savingRef = useRef(false);
  const persistRef = useRef<() => Promise<void>>(async () => undefined);
  const persistTail = useRef(Promise.resolve());

  persistRef.current = async () => {
    savingRef.current = true;
    setSaving(true);
    const snapshot = eventRef.current;
    try {
      const res = await fetch(`/api/events/${snapshot.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug: snapshot.slug,
          templateSlug: snapshot.templateSlug,
          plan: snapshot.plan,
          modules: snapshot.modules,
          content: snapshot.content,
          paletteOverride: snapshot.paletteOverride,
        }),
      });
      if (!res.ok) {
        dirtyRef.current = true;
        setDirty(true);
        markEditorDirty(snapshot.id);
        return;
      }
      const data = (await res.json()) as { event: InviteEvent };
      setLastSavedAt(data.event.updatedAt);
      if (eventRef.current === snapshot) {
        dirtyRef.current = false;
        setDirty(false);
        markEditorClean(snapshot.id);
        setEvent((prev) => ({
          ...prev,
          updatedAt: data.event.updatedAt,
          published: data.event.published,
          publishedRevision: data.event.publishedRevision,
        }));
      } else {
        dirtyRef.current = true;
        setDirty(true);
        markEditorDirty(snapshot.id);
      }
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };

  function enqueuePersist() {
    persistTail.current = persistTail.current.then(
      () => persistRef.current(),
      () => persistRef.current(),
    );
    return persistTail.current;
  }

  const debouncedSave = useMemo(
    () => createDebounced(() => void enqueuePersist(), SAVE_DEBOUNCE_MS),
    [],
  );

  useEffect(() => {
    const flush = () => {
      if (debouncedSave.pending()) {
        debouncedSave.flush();
        return;
      }
      if (dirtyRef.current) void enqueuePersist();
    };
    const onLeave = (e: BeforeUnloadEvent) => {
      if (!dirtyRef.current) return;
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("pagehide", flush);
    window.addEventListener("beforeunload", onLeave);
    return () => {
      window.removeEventListener("pagehide", flush);
      window.removeEventListener("beforeunload", onLeave);
      flush();
    };
  }, [debouncedSave]);

  function applyChange(next: InviteEvent) {
    setEvent(next);
    dirtyRef.current = true;
    setDirty(true);
    markEditorDirty(next.id);
    debouncedSave();
  }

  function saveNow() {
    if (debouncedSave.pending()) {
      debouncedSave.flush();
      return;
    }
    void enqueuePersist();
  }

  async function publishNow() {
    if (!event.paid || publishing) return;
    setPublishing(true);
    debouncedSave.cancel();
    try {
      await enqueuePersist();
      const snapshot = eventRef.current;
      const res = await fetch(`/api/events/${snapshot.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "publish",
          slug: snapshot.slug,
          templateSlug: snapshot.templateSlug,
          plan: snapshot.plan,
          modules: snapshot.modules,
          content: snapshot.content,
          paletteOverride: snapshot.paletteOverride,
        }),
      });
      const data = (await res.json()) as { event?: InviteEvent; error?: string };
      if (!res.ok || !data.event) return;
      setEvent(data.event);
      setLastSavedAt(data.event.updatedAt);
      dirtyRef.current = false;
      setDirty(false);
      markEditorClean(snapshot.id);
    } finally {
      setPublishing(false);
    }
  }

  async function openPreview(href: string) {
    if (dirtyRef.current || debouncedSave.pending() || savingRef.current) {
      debouncedSave.flush();
      await enqueuePersist();
    }
    window.location.href = href;
  }

  function onDragEnd(ev: DragEndEvent) {
    const { active, over } = ev;
    if (!over || active.id === over.id) return;
    const ids = event.modules.map((m) => m.id);
    const oldIndex = ids.indexOf(active.id as ModuleId);
    const newIndex = ids.indexOf(over.id as ModuleId);
    const modules = arrayMove(event.modules, oldIndex, newIndex);
    applyChange({ ...event, modules });
  }

  function toggle(id: ModuleId) {
    const def = MODULE_CATALOG.find((m) => m.id === id);
    if (def?.locked) return;
    const modules = event.modules.map((m) =>
      m.id === id ? { ...m, enabled: !m.enabled } : m,
    );
    applyChange({ ...event, modules });
  }

  const publishLabel = publishing
    ? "Publicando…"
    : event.published
      ? "Actualizar"
      : "Publicar";

  return (
    <div className="min-h-screen bg-[#ebe3d4] pb-24 lg:pb-8">
      <header className="sticky top-0 z-30 flex items-center justify-between gap-2 border-b border-ink/10 bg-cream/90 px-3 py-3 backdrop-blur sm:px-4">
        <Link href="/" className="shrink-0 font-display text-2xl">
          Moji
        </Link>
        <div className="hidden min-w-0 flex-1 text-center sm:block">
          <p className="text-[10px] uppercase tracking-[0.22em] text-ink/50">Editor en vivo</p>
          <p className="truncate font-display text-xl">
            {template?.name} · {event.content.title}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-3">
          <a
            href={`/i/${event.slug}?preview=1&t=${encodeURIComponent(lastSavedAt)}`}
            onClick={(e) => {
              e.preventDefault();
              void openPreview(`/i/${eventRef.current.slug}?preview=1&t=${encodeURIComponent(new Date().toISOString())}`);
            }}
            className="rounded-full px-2.5 py-2 text-xs uppercase tracking-widest sm:px-3"
          >
            Preview
          </a>
          {event.paid ? (
            <button
              type="button"
              onClick={() => void publishNow()}
              disabled={publishing}
              className="rounded-full bg-ink px-3 py-2 text-xs uppercase tracking-[0.16em] text-cream disabled:opacity-50 sm:px-4"
              title={event.published ? "Actualizar publicación" : "Publicar"}
            >
              <span className="sm:hidden">{publishLabel}</span>
              <span className="hidden sm:inline">
                {publishing
                  ? "Publicando…"
                  : event.published
                    ? "Actualizar publicación"
                    : "Publicar"}
              </span>
            </button>
          ) : (
            <Link
              href={`/checkout/${event.id}`}
              className="rounded-full bg-ink px-3 py-2 text-xs uppercase tracking-[0.16em] text-cream sm:px-4"
            >
              Comprar
            </Link>
          )}
        </div>
      </header>

      <div className="mx-auto grid max-w-6xl gap-6 px-4 py-6 lg:grid-cols-[340px_1fr]">
        <aside className="order-2 rounded-[28px] border border-ink/10 bg-paper p-4 shadow-soft lg:order-1">
          <div className="mb-4 grid grid-cols-3 rounded-full bg-cream p-1 text-[10px] uppercase tracking-[0.14em] sm:text-xs sm:tracking-widest">
            {(["modulos", "contenido", "estilo"] as const).map((id) => (
              <button
                key={id}
                onClick={() => setTab(id)}
                className={cn(
                  "rounded-full py-2",
                  tab === id && "bg-ink text-cream",
                )}
              >
                {id}
              </button>
            ))}
          </div>

          {tab === "modulos" && (
            <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
              <SortableContext items={event.modules.map((m) => m.id)} strategy={verticalListSortingStrategy}>
                <ul className="space-y-2">
                  {event.modules.map((mod) => (
                    <SortableModule
                      key={mod.id}
                      mod={mod}
                      active={highlight === mod.id}
                      onSelect={() => setHighlight(mod.id)}
                      onToggle={() => toggle(mod.id)}
                    />
                  ))}
                </ul>
              </SortableContext>
            </DndContext>
          )}

          {tab === "contenido" && (
            <ContentForm
              content={event.content}
              slug={event.slug}
              modules={event.modules}
              highlight={highlight}
              onHighlight={setHighlight}
              onChange={(content, slug) => applyChange({ ...event, content, slug })}
            />
          )}

          {tab === "estilo" && (
            <ThemePanel
              event={event}
              onChange={(paletteOverride) => applyChange({ ...event, paletteOverride })}
            />
          )}
        </aside>

        <div className="order-1 flex justify-center lg:order-2 lg:sticky lg:top-20 lg:self-start">
          <PhoneFrame>
            <InvitationView event={event} compact highlight={highlight} />
          </PhoneFrame>
        </div>
      </div>

      <div
        className="fixed z-40 flex items-center gap-2"
        style={{
          right: "max(1rem, env(safe-area-inset-right))",
          bottom: "max(1rem, env(safe-area-inset-bottom))",
        }}
      >
        <p className="hidden text-[10px] leading-tight text-ink/40 sm:block">
          Última edición {formatDateTime(lastSavedAt)}
        </p>
        <button
          type="button"
          onClick={saveNow}
          disabled={!dirty || saving}
          className={cn(
            "flex items-center gap-2 rounded-full px-5 py-3 text-xs uppercase tracking-[0.16em] text-cream shadow-phone transition",
            dirty && !saving ? "bg-ink" : "bg-ink/45",
          )}
          aria-label="Guardar cambios"
        >
          <Save size={16} />
          {saving ? "Guardando" : dirty ? "Guardar" : "Guardado"}
        </button>
      </div>
    </div>
  );
}

function SortableModule({
  mod,
  active,
  onSelect,
  onToggle,
}: {
  mod: ModuleState;
  active: boolean;
  onSelect: () => void;
  onToggle: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: mod.id,
  });
  const def = MODULE_CATALOG.find((m) => m.id === mod.id);
  const style = { transform: CSS.Transform.toString(transform), transition };

  return (
    <li
      ref={setNodeRef}
      style={style}
      className={cn(
        "flex items-center gap-2 rounded-2xl border px-2 py-2",
        active ? "border-gold bg-cream" : "border-ink/10",
        isDragging && "opacity-70",
        !mod.enabled && "opacity-50",
      )}
    >
      <button className="cursor-grab text-ink/40" {...attributes} {...listeners} aria-label="Reordenar">
        <GripVertical size={16} />
      </button>
      <button onClick={onSelect} className="min-w-0 flex-1 text-left">
        <p className="text-sm">{moduleLabel(mod.id)}</p>
        <p className="truncate text-[10px] text-ink/45">{def?.description}</p>
      </button>
      {def?.locked ? (
        <Lock size={14} className="text-ink/30" />
      ) : (
        <button onClick={onToggle} className="rounded-full p-1" aria-label="Mostrar u ocultar">
          {mod.enabled ? <Eye size={16} /> : <EyeOff size={16} />}
        </button>
      )}
    </li>
  );
}

function PhoneFrame({ children }: { children: ReactNode }) {
  return (
    <div className="relative w-full max-w-[360px]">
      <div className="absolute -inset-3 hidden rounded-[44px] bg-ink/10 blur-xl sm:block" />
      <div className="relative overflow-hidden rounded-[32px] border-[8px] border-ink bg-ink shadow-phone sm:rounded-[40px] sm:border-[10px]">
        <div className="absolute left-1/2 top-2 z-10 h-5 w-24 -translate-x-1/2 rounded-full bg-black/70" />
        <div className="h-[min(62vh,560px)] overflow-hidden bg-cream lg:h-[720px]">
          {children}
        </div>
      </div>
      <p className="mt-4 text-center text-xs text-ink/50">
        <span className="lg:hidden">Editá abajo: el preview se actualiza al instante.</span>
        <span className="hidden lg:inline">
          Arrastrá módulos a la izquierda: el preview se reordena al instante.
        </span>
      </p>
    </div>
  );
}

function ContentForm({
  content,
  slug,
  modules,
  highlight,
  onHighlight,
  onChange,
}: {
  content: EventContent;
  slug: string;
  modules: ModuleState[];
  highlight: ModuleId;
  onHighlight: (id: ModuleId) => void;
  onChange: (content: EventContent, slug: string) => void;
}) {
  function patchField(key: keyof EventContent, value: string | boolean) {
    if (key === "date" && typeof value === "string") {
      onChange({ ...content, date: withDateInputValue(content.date, value) }, slug);
      return;
    }
    onChange({ ...content, [key]: value }, slug);
  }

  return (
    <div className="max-h-[min(70vh,calc(100dvh-14rem))] space-y-4 overflow-y-auto pr-1">
      <label className="block text-xs">
        Link
        <input
          value={slug}
          onChange={(e) => onChange(content, e.target.value)}
          className="mt-1 w-full rounded-xl border border-ink/10 bg-cream px-3 py-2 text-sm"
        />
      </label>

      {modules.map((mod) => {
        const def = MODULE_CATALOG.find((m) => m.id === mod.id);
        if (!def) return null;
        const active = highlight === mod.id;

        return (
          <section
            key={mod.id}
            className={cn(
              "rounded-2xl border px-3 py-3",
              active ? "border-gold bg-cream/80" : "border-ink/10",
              !mod.enabled && "opacity-55",
            )}
            onFocusCapture={() => onHighlight(mod.id)}
            onClick={() => onHighlight(mod.id)}
          >
            <div className="mb-2 flex items-baseline justify-between gap-2">
              <p className="text-[11px] uppercase tracking-[0.18em] text-ink/55">{def.label}</p>
              {!mod.enabled && (
                <span className="text-[10px] uppercase tracking-widest text-ink/35">Oculto</span>
              )}
            </div>

            {def.fields.length === 0 ? (
              <p className="text-xs text-ink/45">{def.emptyHint ?? "Sin campos editables."}</p>
            ) : (
              <div className="space-y-2">
                {def.fields.map((field) => {
                  const inputClass =
                    "mt-1 w-full rounded-xl border border-ink/10 bg-cream px-3 py-2 text-sm";
                  if (field.kind === "checkbox") {
                    return (
                      <label key={field.key} className="flex items-center gap-2 text-xs">
                        <input
                          type="checkbox"
                          checked={Boolean(content[field.key])}
                          onChange={(e) => patchField(field.key, e.target.checked)}
                          className="h-4 w-4 rounded border-ink/20"
                        />
                        {field.label}
                      </label>
                    );
                  }
                  if (field.kind === "date") {
                    return (
                      <label key={field.key} className="block text-xs">
                        {field.label}
                        <input
                          type="date"
                          value={toDateInputValue(content.date)}
                          onChange={(e) => patchField("date", e.target.value)}
                          className={inputClass}
                        />
                      </label>
                    );
                  }
                  if (field.kind === "textarea") {
                    return (
                      <label key={field.key} className="block text-xs">
                        {field.label}
                        <textarea
                          value={String(content[field.key] ?? "")}
                          onChange={(e) => patchField(field.key, e.target.value)}
                          rows={field.rows ?? 3}
                          className={inputClass}
                        />
                      </label>
                    );
                  }
                  return (
                    <label key={field.key} className="block text-xs">
                      {field.label}
                      <input
                        type={field.kind === "url" ? "url" : "text"}
                        value={String(content[field.key] ?? "")}
                        onChange={(e) => patchField(field.key, e.target.value)}
                        className={inputClass}
                      />
                    </label>
                  );
                })}
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}

function ThemePanel({
  event,
  onChange,
}: {
  event: InviteEvent;
  onChange: (palette: InviteEvent["paletteOverride"]) => void;
}) {
  const template = getTemplate(event.templateSlug);
  const palette = { ...template?.palette, ...event.paletteOverride };
  const keys = ["bg", "paper", "ink", "accent", "muted"] as const;
  return (
    <div className="space-y-4">
      <p className="text-sm text-ink/60">
        Recoloré el set {template?.name} sin perder la ornamentación.
      </p>
      {keys.map((key) => (
        <label key={key} className="flex items-center justify-between text-sm capitalize">
          {key}
          <input
            type="color"
            value={palette[key] ?? "#ffffff"}
            onChange={(e) => onChange({ ...event.paletteOverride, [key]: e.target.value })}
            className="h-9 w-14 cursor-pointer rounded"
          />
        </label>
      ))}
    </div>
  );
}
