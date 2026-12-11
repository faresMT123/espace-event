import { useEffect, useState, type FormEvent } from "react";

import { Button } from "@/components/ui/Button";
import { FormError, Input, Textarea } from "@/components/ui/Field";
import { Modal } from "@/components/ui/Modal";
import type { EventItem, EventPayload } from "@/types";

interface EventFormDialogProps {
  open: boolean;
  event: EventItem | null;
  saving: boolean;
  error: string | null;
  onClose: () => void;
  onSubmit: (payload: EventPayload) => void;
}

export function EventFormDialog({ open, event, saving, error, onClose, onSubmit }: EventFormDialogProps) {
  const [name, setName] = useState("");
  const [eventDate, setEventDate] = useState("");
  const [location, setLocation] = useState("");
  const [description, setDescription] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setName(event?.name ?? "");
    setEventDate(event?.event_date ?? "");
    setLocation(event?.location ?? "");
    setDescription(event?.description ?? "");
    setLocalError(null);
  }, [open, event]);

  const handleSubmit = (formEvent: FormEvent) => {
    formEvent.preventDefault();
    if (!name.trim()) {
      setLocalError("Le nom de l'événement est obligatoire.");
      return;
    }
    setLocalError(null);
    onSubmit({
      name: name.trim(),
      event_date: eventDate || null,
      location: location.trim() || null,
      description: description.trim() || null,
    });
  };

  return (
    <Modal
      open={open}
      title={event ? "Modifier l'événement" : "Nouvel événement"}
      description="Le jour de l'événement porte la liste des invités et les produits."
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" type="button" onClick={onClose}>
            Annuler
          </Button>
          <Button type="submit" form="event-form" loading={saving}>
            {event ? "Enregistrer" : "Créer l'événement"}
          </Button>
        </>
      }
    >
      <form id="event-form" onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Nom de l'événement"
          required
          value={name}
          onChange={(changeEvent) => setName(changeEvent.target.value)}
          placeholder="Gala annuel 2026"
          autoFocus
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Date"
            type="date"
            optional
            value={eventDate}
            onChange={(changeEvent) => setEventDate(changeEvent.target.value)}
          />
          <Input
            label="Lieu"
            optional
            value={location}
            onChange={(changeEvent) => setLocation(changeEvent.target.value)}
            placeholder="Palais des Congrès, Tunis"
          />
        </div>
        <Textarea
          label="Description"
          optional
          value={description}
          onChange={(changeEvent) => setDescription(changeEvent.target.value)}
          placeholder="Programme, informations pratiques…"
        />
        <FormError>{localError ?? error}</FormError>
      </form>
    </Modal>
  );
}
