import { CalendarDays, MapPin, Package, Pencil, Trash2, Users } from "lucide-react";
import { Link } from "react-router-dom";

import { Button } from "@/components/ui/Button";
import { daysUntil, formatShortDate } from "@/lib/format";
import type { EventItem } from "@/types";

interface EventCardProps {
  event: EventItem;
  onEdit: (event: EventItem) => void;
  onDelete: (event: EventItem) => void;
}

export function EventCard({ event, onEdit, onDelete }: EventCardProps) {
  const remaining = daysUntil(event.event_date);

  return (
    <article className="card group relative flex flex-col overflow-hidden p-5 transition hover:border-brand-200 hover:shadow-md">
      <Link
        to={`/events/${event.id}`}
        className="absolute inset-0 rounded-2xl focus:outline-none focus-visible:ring-4 focus-visible:ring-brand-500/20"
        aria-label={`Ouvrir ${event.name}`}
      />

      <div className="flex items-start justify-between gap-3">
        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
          <CalendarDays className="h-5 w-5" />
        </span>
        <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-600">
          {formatShortDate(event.event_date)}
        </span>
      </div>

      <h3 className="mt-3 line-clamp-2 text-base font-bold leading-snug text-slate-900">{event.name}</h3>
      <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
        <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
        <span className="truncate">{event.location || "Lieu non défini"}</span>
      </p>
      {remaining && <p className="mt-2 text-xs font-semibold text-brand-600">{remaining}</p>}

      <div className="mt-4 flex flex-1 items-end">
        <div className="flex w-full flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-lg bg-slate-50 px-2 py-1 text-xs font-medium text-slate-600">
            <Users className="h-3.5 w-3.5 text-slate-400" />
            {event.guest_count} invité{event.guest_count > 1 ? "s" : ""}
          </span>
          <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2 py-1 text-xs font-medium text-emerald-700">
            {event.present_count} présent{event.present_count > 1 ? "s" : ""}
          </span>
          <span className="inline-flex items-center gap-1 rounded-lg bg-slate-50 px-2 py-1 text-xs font-medium text-slate-600">
            <Package className="h-3.5 w-3.5 text-slate-400" />
            {event.product_count}
          </span>
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
        <span className="text-xs font-semibold text-brand-600 group-hover:underline">Ouvrir la liste →</span>
        <div className="flex gap-0.5">
          <Button
            variant="ghost"
            size="icon"
            aria-label={`Modifier ${event.name}`}
            onClick={() => onEdit(event)}
          >
            <Pencil className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label={`Supprimer ${event.name}`}
            className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
            onClick={() => onDelete(event)}
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </article>
  );
}
