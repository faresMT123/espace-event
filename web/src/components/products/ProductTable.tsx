import { Pencil, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/Button";
import type { Product, ProductStatus } from "@/types";

interface ProductTableProps {
  products: Product[];
  onEdit: (product: Product) => void;
  onDelete: (product: Product) => void;
  busyStatusId: string | null;
  onStatusChange: (product: Product, status: ProductStatus) => void;
}

function ProductStatusOptions({
  product,
  busy,
  onChange,
}: {
  product: Product;
  busy: boolean;
  onChange: (product: Product, status: ProductStatus) => void;
}) {
  return (
    <fieldset disabled={busy} className="flex flex-col gap-1">
      <legend className="sr-only">Statut de {product.name}</legend>
      <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-600">
        <input
          type="checkbox"
          checked={product.status === "delivered"}
          aria-label={`Livrée : ${product.name}`}
          onChange={(event) => {
            if (event.currentTarget.checked) onChange(product, "delivered");
          }}
          className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
        />
        Livrée
      </label>
      <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-600">
        <input
          type="checkbox"
          checked={product.status === "in_progress"}
          aria-label={`En cours : ${product.name}`}
          onChange={(event) => {
            if (event.currentTarget.checked) onChange(product, "in_progress");
          }}
          className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
        />
        En cours
      </label>
    </fieldset>
  );
}

export function ProductTable({ products, onEdit, onDelete, busyStatusId, onStatusChange }: ProductTableProps) {
  return (
    <>
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full min-w-[640px] border-collapse text-sm">
          <thead className="table-head">
            <tr>
              <th className="px-4 py-3 font-semibold">Produit</th>
              <th className="px-4 py-3 font-semibold">Quantité</th>
              <th className="px-4 py-3 font-semibold">Société</th>
              <th className="px-4 py-3 font-semibold">Statut</th>
              <th className="px-4 py-3 text-right font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {products.map((product) => (
              <tr key={product.id} className="transition hover:bg-slate-50/70">
                <td className="px-4 py-3 font-semibold text-slate-800">{product.name}</td>
                <td className="px-4 py-3">
                  <span className="inline-flex min-w-10 justify-center rounded-lg bg-slate-100 px-2 py-1 text-xs font-bold text-slate-700">
                    {product.quantity}
                  </span>
                </td>
                <td className="px-4 py-3 text-slate-600">
                  {product.company ?? <span className="text-slate-300">—</span>}
                </td>
                <td className="px-4 py-3">
                  <ProductStatusOptions
                    product={product}
                    busy={busyStatusId === product.id}
                    onChange={onStatusChange}
                  />
                </td>
                <td className="px-4 py-3">
                  <div className="flex justify-end gap-1">
                    <Button variant="ghost" size="icon" aria-label="Modifier" onClick={() => onEdit(product)}>
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label="Supprimer"
                      className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                      onClick={() => onDelete(product)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ul className="divide-y divide-slate-100 md:hidden">
        {products.map((product) => (
          <li key={product.id} className="flex items-center justify-between gap-3 px-4 py-4">
            <div className="min-w-0">
              <p className="truncate font-semibold text-slate-800">{product.name}</p>
              <p className="truncate text-xs text-slate-500">
                {product.company ?? "Société non renseignée"} · Qté {product.quantity}
              </p>
              <div className="mt-2">
                <ProductStatusOptions
                  product={product}
                  busy={busyStatusId === product.id}
                  onChange={onStatusChange}
                />
              </div>
            </div>
            <div className="flex shrink-0 gap-0.5">
              <Button variant="ghost" size="icon" aria-label="Modifier" onClick={() => onEdit(product)}>
                <Pencil className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Supprimer"
                className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                onClick={() => onDelete(product)}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
