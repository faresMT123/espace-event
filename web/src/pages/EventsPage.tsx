import { CalendarPlus, Package, Sparkles, Users } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

import { EventCard } from "@/components/events/EventCard";
import { EventFormDialog } from "@/components/events/EventFormDialog";
import { AppShell } from "@/components/layout/AppShell";
import { Button } from "@/components/ui/Button";
import { EmptyState, ErrorBanner, LoadingBlock } from "@/components/ui/Feedback";
import { ConfirmDialog } from "@/components/ui/Modal";
import { useToast } from "@/components/ui/Toast";
import { api } from "@/lib/api";
import type { EventItem, EventPayload } from "@/types";

export function EventsPage() {
  const { notify } = useToast();

  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<EventItem | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [pendingDelete, setPendingDelete] = useState<EventItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setEvents(await api.events.list());
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : "Chargement impossible.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const submit = async (payload: EventPayload) => {
    setSaving(true);
    setFormError(null);
    try {
      if (editing) {
        const updated = await api.events.update(editing.id, payload);
        setEvents((current) => current.map((item) => (item.id === updated.id ? updated : item)));
        notify("Événement mis à jour.");
      } else {
        const created = await api.events.create(payload);
        setEvents((current) => [created, ...current]);
        notify("Événement créé.");
      }
      setDialogOpen(false);
    } catch (issue) {
      setFormError(issue instanceof Error ? issue.message : "Enregistrement impossible.");
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    setDeleting(true);
    try {
      await api.events.remove(pendingDelete.id);
      setEvents((current) => current.filter((item) => item.id !== pendingDelete.id));
      notify("Événement supprimé.");
      setPendingDelete(null);
    } catch (issue) {
      notify(issue instanceof Error ? issue.message : "Suppression impossible.", "error");
    } finally {
      setDeleting(false);
    }
  };

  const totalGuests = events.reduce((sum, item) => sum + item.guest_count, 0);
  const totalProducts = events.reduce((sum, item) => sum + item.product_count, 0);

  return (
    <AppShell>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-brand-600">
            <Sparkles className="h-3.5 w-3.5" />
            Tableau de bord
          </p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Vos événements
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Chaque événement contient sa liste d'invités et ses produits.
          </p>
        </div>
        <Button
          onClick={() => {
            setEditing(null);
            setFormError(null);
            setDialogOpen(true);
          }}
          className="w-full sm:w-auto"
        >
          <CalendarPlus className="h-4 w-4" />
          Nouvel événement
        </Button>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
        {[
          { label: "Événements", value: events.length, icon: CalendarPlus, tone: "text-brand-600 bg-brand-50" },
          { label: "Invités au total", value: totalGuests, icon: Users, tone: "text-emerald-600 bg-emerald-50" },
          { label: "Produits au total", value: totalProducts, icon: Package, tone: "text-amber-600 bg-amber-50" },
        ].map(({ label, value, icon: Icon, tone }) => (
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
        {error ? (
          <ErrorBanner message={error} onRetry={() => void load()} />
        ) : loading ? (
          <div className="card">
            <LoadingBlock label="Chargement des événements…" />
          </div>
        ) : events.length === 0 ? (
          <div className="card">
            <EmptyState
              icon={CalendarPlus}
              title="Aucun événement pour le moment"
              message="Créez votre premier événement pour ajouter des invités et des produits."
              action={
                <Button
                  onClick={() => {
                    setEditing(null);
                    setFormError(null);
                    setDialogOpen(true);
                  }}
                >
                  <CalendarPlus className="h-4 w-4" />
                  Créer un événement
                </Button>
              }
            />
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {events.map((event) => (
              <EventCard
                key={event.id}
                event={event}
                onEdit={(item) => {
                  setEditing(item);
                  setFormError(null);
                  setDialogOpen(true);
                }}
                onDelete={setPendingDelete}
              />
            ))}
          </div>
        )}
      </div>

      <EventFormDialog
        open={dialogOpen}
        event={editing}
        saving={saving}
        error={formError}
        onClose={() => setDialogOpen(false)}
        onSubmit={(payload) => void submit(payload)}
      />

      <ConfirmDialog
        open={pendingDelete !== null}
        title="Supprimer cet événement ?"
        message={
          pendingDelete
            ? `« ${pendingDelete.name} », ses invités et ses produits seront supprimés définitivement.`
            : ""
        }
        loading={deleting}
        onClose={() => setPendingDelete(null)}
        onConfirm={() => void confirmDelete()}
      />
    </AppShell>
  );
}
