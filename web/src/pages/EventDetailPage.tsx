import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  MapPin,
  Package,
  Pencil,
  Trash2,
  Users,
  XCircle,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";

import { EventFormDialog } from "@/components/events/EventFormDialog";
import { GuestManager } from "@/components/guests/GuestManager";
import { AppShell } from "@/components/layout/AppShell";
import { ProductManager } from "@/components/products/ProductManager";
import { Button } from "@/components/ui/Button";
import { ErrorBanner, LoadingBlock } from "@/components/ui/Feedback";
import { ConfirmDialog } from "@/components/ui/Modal";
import { useToast } from "@/components/ui/Toast";
import { api } from "@/lib/api";
import { daysUntil, formatEventDate } from "@/lib/format";
import type { EventItem, EventPayload } from "@/types";

export function EventDetailPage() {
  const { eventId = "" } = useParams();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { notify } = useToast();

  // Each list (guests, products) has its own view.
  const tab = searchParams.get("onglet") === "produits" ? "produits" : "invites";

  const [event, setEvent] = useState<EventItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setEvent(await api.events.get(eventId));
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : "Chargement impossible.");
    } finally {
      setLoading(false);
    }
  }, [eventId]);

  useEffect(() => {
    void load();
  }, [load]);

  const refreshCounters = useCallback(() => {
    api.events
      .get(eventId)
      .then(setEvent)
      .catch(() => undefined);
  }, [eventId]);

  const submit = async (payload: EventPayload) => {
    if (!event) return;
    setSaving(true);
    setFormError(null);
    try {
      setEvent(await api.events.update(event.id, payload));
      notify("Événement mis à jour.");
      setDialogOpen(false);
    } catch (issue) {
      setFormError(issue instanceof Error ? issue.message : "Enregistrement impossible.");
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!event) return;
    setDeleting(true);
    try {
      await api.events.remove(event.id);
      notify("Événement supprimé.");
      navigate("/events");
    } catch (issue) {
      notify(issue instanceof Error ? issue.message : "Suppression impossible.", "error");
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <AppShell>
        <div className="card">
          <LoadingBlock label="Chargement de l'événement…" />
        </div>
      </AppShell>
    );
  }

  if (error || !event) {
    return (
      <AppShell>
        <div className="space-y-4">
          <ErrorBanner message={error ?? "Événement introuvable."} onRetry={() => void load()} />
          <Link to="/events" className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-600">
            <ArrowLeft className="h-4 w-4" />
            Retour aux événements
          </Link>
        </div>
      </AppShell>
    );
  }

  const stats = [
    { label: "Invités", value: event.guest_count, icon: Users, tone: "bg-brand-50 text-brand-600" },
    { label: "Présents", value: event.present_count, icon: CheckCircle2, tone: "bg-emerald-50 text-emerald-600" },
    { label: "Absents", value: event.absent_count, icon: XCircle, tone: "bg-rose-50 text-rose-600" },
    { label: "Produits", value: event.product_count, icon: Package, tone: "bg-amber-50 text-amber-600" },
  ];

  return (
    <AppShell>
      <Link
        to="/events"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 transition hover:text-brand-600"
      >
        <ArrowLeft className="h-4 w-4" />
        Tous les événements
      </Link>

      <section className="relative mt-4 overflow-hidden rounded-2xl bg-gradient-to-br from-brand-700 via-brand-600 to-violet-600 p-6 text-white shadow-sm sm:p-8">
        <div
          aria-hidden
          className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-white/10 blur-2xl"
        />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur">
              <CalendarDays className="h-3.5 w-3.5" />
              {formatEventDate(event.event_date)}
            </span>
            <h1 className="mt-3 text-2xl font-extrabold leading-tight sm:text-3xl">{event.name}</h1>
            <p className="mt-2 flex items-center gap-1.5 text-sm text-white/85">
              <MapPin className="h-4 w-4 shrink-0" />
              {event.location || "Lieu non défini"}
            </p>
            {event.description && (
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-white/75">{event.description}</p>
            )}
            {daysUntil(event.event_date) && (
              <p className="mt-3 inline-flex rounded-lg bg-white/15 px-2.5 py-1 text-xs font-semibold">
                {daysUntil(event.event_date)}
              </p>
            )}
          </div>

          <div className="flex shrink-0 gap-2">
            <Button
              variant="secondary"
              size="sm"
              className="border-white/25 bg-white/15 text-white hover:bg-white/25"
              onClick={() => {
                setFormError(null);
                setDialogOpen(true);
              }}
            >
              <Pencil className="h-4 w-4" />
              Modifier
            </Button>
            <Button
              size="sm"
              className="bg-white/15 text-white hover:bg-rose-500/80"
              onClick={() => setDeleteOpen(true)}
            >
              <Trash2 className="h-4 w-4" />
              Supprimer
            </Button>
          </div>
        </div>
      </section>

      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {stats.map(({ label, value, icon: Icon, tone }) => (
          <div key={label} className="card flex items-center gap-3 p-4">
            <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${tone}`}>
              <Icon className="h-5 w-5" />
            </span>
            <div>
              <p className="text-xl font-extrabold leading-none text-slate-900">{value}</p>
              <p className="mt-1 text-xs font-medium text-slate-500">{label}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-6">
        <div
          role="tablist"
          aria-label="Sections de l'événement"
          className="flex w-full rounded-xl border border-slate-200 bg-white p-1 shadow-sm sm:inline-flex sm:w-auto"
        >
          {[
            { id: "invites", label: "Invités", count: event.guest_count, icon: Users },
            { id: "produits", label: "Produits", count: event.product_count, icon: Package },
          ].map(({ id, label, count, icon: Icon }) => {
            const active = tab === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSearchParams(id === "invites" ? {} : { onglet: id }, { replace: true })}
                className={`inline-flex flex-1 items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition sm:flex-none ${
                  active
                    ? "bg-brand-600 text-white shadow-sm"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                <Icon className="h-4 w-4" />
                {label}
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[11px] font-bold ${
                    active ? "bg-white/20 text-white" : "bg-slate-100 text-slate-500"
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="mt-4" role="tabpanel">
          {tab === "invites" ? (
            <GuestManager eventId={event.id} eventName={event.name} onChanged={refreshCounters} />
          ) : (
            <ProductManager eventId={event.id} eventName={event.name} onChanged={refreshCounters} />
          )}
        </div>
      </div>

      <EventFormDialog
        open={dialogOpen}
        event={event}
        saving={saving}
        error={formError}
        onClose={() => setDialogOpen(false)}
        onSubmit={(payload) => void submit(payload)}
      />

      <ConfirmDialog
        open={deleteOpen}
        title="Supprimer cet événement ?"
        message={`« ${event.name} », ses invités et ses produits seront supprimés définitivement.`}
        loading={deleting}
        onClose={() => setDeleteOpen(false)}
        onConfirm={() => void confirmDelete()}
      />
    </AppShell>
  );
}
