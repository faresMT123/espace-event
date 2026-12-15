import { useEffect, useState, type FormEvent } from "react";

import { Button } from "@/components/ui/Button";
import { FormError, Input, Textarea } from "@/components/ui/Field";
import { Modal } from "@/components/ui/Modal";
import { PRODUCT_STATUSES, productStatusMeta } from "@/lib/productStatus";
import type { Product, ProductPayload, ProductStatus } from "@/types";

interface ProductFormDialogProps {
  open: boolean;
  product: Product | null;
  saving: boolean;
  error: string | null;
  onClose: () => void;
  onSubmit: (payload: ProductPayload) => void;
}

export function ProductFormDialog({ open, product, saving, error, onClose, onSubmit }: ProductFormDialogProps) {
  const [name, setName] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [company, setCompany] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [status, setStatus] = useState<ProductStatus>("discussion");
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setName(product?.name ?? "");
    setQuantity(String(product?.quantity ?? 1));
    setCompany(product?.company ?? "");
    setDescription(product?.description ?? "");
    setPrice(product?.price != null ? String(product.price) : "");
    setStatus(product?.status ?? "discussion");
    setLocalError(null);
  }, [open, product]);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!name.trim()) {
      setLocalError("Le nom du produit est obligatoire.");
      return;
    }
    const parsedQuantity = Number.parseInt(quantity, 10);
    if (Number.isNaN(parsedQuantity) || parsedQuantity < 0) {
      setLocalError("La quantité doit être un nombre positif.");
      return;
    }
    let parsedPrice: number | null = null;
    const trimmedPrice = price.trim().replace(",", ".");
    if (trimmedPrice !== "") {
      parsedPrice = Number(trimmedPrice);
      if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
        setLocalError("Le prix doit être un nombre positif.");
        return;
      }
    }
    setLocalError(null);
    onSubmit({
      name: name.trim(),
      quantity: parsedQuantity,
      company: company.trim() ? company.trim() : null,
      description: description.trim() ? description.trim() : null,
      price: parsedPrice,
      status,
    });
  };

  return (
    <Modal
      open={open}
      title={product ? "Modifier le produit" : "Nouveau produit"}
      description="Nom, quantité, prix, société, description et étape du produit."
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" type="button" onClick={onClose}>
            Annuler
          </Button>
          <Button type="submit" form="product-form" loading={saving}>
            {product ? "Enregistrer" : "Ajouter le produit"}
          </Button>
        </>
      }
    >
      <form id="product-form" onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Nom du produit"
          required
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="Chaises dorées"
          autoFocus
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Quantité"
            required
            type="number"
            min={0}
            step={1}
            inputMode="numeric"
            value={quantity}
            onChange={(event) => setQuantity(event.target.value)}
          />
          <Input
            label="Prix (DT)"
            optional
            type="number"
            min={0}
            step="0.01"
            inputMode="decimal"
            value={price}
            onChange={(event) => setPrice(event.target.value)}
            placeholder="0"
          />
        </div>
        <Input
          label="Société du produit"
          optional
          value={company}
          onChange={(event) => setCompany(event.target.value)}
          placeholder="Location Fête"
        />
        <div>
          <label htmlFor="product-status" className="field-label">
            Étape
          </label>
          <select
            id="product-status"
            value={status}
            onChange={(event) => setStatus(event.target.value as ProductStatus)}
            className="input"
          >
            {PRODUCT_STATUSES.map((option) => (
              <option key={option} value={option}>
                {productStatusMeta[option].label}
              </option>
            ))}
          </select>
        </div>
        <Textarea
          label="Description ou note"
          optional
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          placeholder="Couleur, dimensions, remarques…"
        />
        <FormError>{localError ?? error}</FormError>
      </form>
    </Modal>
  );
}
