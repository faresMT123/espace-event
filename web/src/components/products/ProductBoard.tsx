import { Pencil, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/Button";
import { formatPrice } from "@/lib/format";
import { PRODUCT_STATUSES, productStatusMeta } from "@/lib/productStatus";
import type { Product, ProductStatus } from "@/types";

interface ProductBoardProps {
  products: Product[];
  onEdit: (product: Product) => void;
  onDelete: (product: Product) => void;
  busyStatusId: string | null;
  onStatusChange: (product: Product, status: ProductStatus) => void;
}

/** Four columns: one per production step. */
export function ProductBoard({ products, onEdit, onDelete, busyStatusId, onStatusChange }: ProductBoardProps) {
  return (
    <div className="grid gap-4 p-4 sm:p-5 lg:grid-cols-2 xl:grid-cols-4">
      {PRODUCT_STATUSES.map((status) => {
        const meta = productStatusMeta[status];
        const items = products.filter((product) => product.status === status);
        return (
          <section
            key={status}
            aria-label={meta.label}
            className={`flex flex-col rounded-2xl border ${meta.column}`}
          >
            <header
              className={`flex items-center justify-between gap-2 rounded-t-2xl border-b px-3 py-2.5 ${meta.header}`}
            >
              <h3 className="flex items-center gap-2 text-sm font-bold">
                <span className={`h-2 w-2 shrink-0 rounded-full ${meta.dot}`} />
                {meta.label}
              </h3>
              <span className="rounded-full bg-white/75 px-2 py-0.5 text-xs font-bold">{items.length}</span>
            </header>

            <ul className="flex flex-1 flex-col gap-2 p-2.5">
              {items.length === 0 ? (
                <li className="rounded-xl border border-dashed border-slate-200 bg-white/60 px-3 py-6 text-center text-xs text-slate-400">
                  Aucun produit
                </li>
              ) : (
                items.map((product) => (
                  <li key={product.id} className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="break-words text-sm font-semibold text-slate-800">{product.name}</p>
                        <p className="mt-0.5 break-words text-xs text-slate-500">
                          Qté {product.quantity}
                          {product.company ? ` · ${product.company}` : ""}
                        </p>
                        {product.price != null && (
                          <p className="mt-1 text-xs font-semibold text-slate-700">
                            Prix : {formatPrice(product.price)}
                          </p>
                        )}
                        {product.description && (
                          <p className="mt-1 whitespace-pre-line break-words text-xs text-slate-600">
                            {product.description}
                          </p>
                        )}
                      </div>
                      <div className="flex shrink-0 gap-0.5">
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`Modifier ${product.name}`}
                          onClick={() => onEdit(product)}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`Supprimer ${product.name}`}
                          className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                          onClick={() => onDelete(product)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>

                    <label className="mt-2 block">
                      <span className="sr-only">Étape de {product.name}</span>
                      <select
                        value={product.status}
                        disabled={busyStatusId === product.id}
                        onChange={(event) => onStatusChange(product, event.target.value as ProductStatus)}
                        className="input px-2.5 py-1.5 text-xs"
                      >
                        {PRODUCT_STATUSES.map((option) => (
                          <option key={option} value={option}>
                            {productStatusMeta[option].label}
                          </option>
                        ))}
                      </select>
                    </label>
                  </li>
                ))
              )}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
