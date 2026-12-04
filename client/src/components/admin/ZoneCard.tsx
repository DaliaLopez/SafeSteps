import { Trash2, MapPin, FileText, Tag } from "lucide-react";
import type { Location } from "../../services/locations.service";
import { ZONE_LABELS } from "../../utils/zones";
import { Button } from "../ui/Button";
import { cn } from "../../utils/cn";

interface LocationCardProps {
  location: Location;
  onDelete: (id: string) => void;
  deleting?: boolean;
  leaving?: boolean;
}

export default function LocationCard({ location, onDelete, deleting = false, leaving = false }: LocationCardProps) {
  return (
    <article
      className={cn(
        "rounded-3xl border border-line bg-white p-5 shadow-soft transition-all duration-300",
        leaving ? "pointer-events-none -translate-x-6 scale-95 opacity-0" : "hover:shadow-lift"
      )}
    >
      <div className="flex items-start gap-3">
        <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-brand-50 text-brand-500" aria-hidden="true">
          <MapPin size={20} />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="text-base font-bold leading-tight text-ink">{location.name}</h2>
          <span className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-violet-50 px-2.5 py-0.5 text-xs font-semibold text-violet-600">
            <Tag size={12} aria-hidden="true" />
            {ZONE_LABELS[location.type] ?? location.type}
          </span>
        </div>
      </div>

      <p className="mt-4 flex gap-2 text-sm leading-5 text-ink-soft">
        <FileText size={16} className="mt-0.5 shrink-0 text-slate-300" aria-hidden="true" />
        <span className="wrap-break-word">{location.description || "Sin descripción"}</span>
      </p>

      <div className="mt-5 border-t border-line pt-4">
        <Button variant="danger" fullWidth icon={<Trash2 size={18} />} loading={deleting} onClick={() => onDelete(location.id)}>
          Eliminar zona
        </Button>
      </div>
    </article>
  );
}
