import type { ReactNode } from "react";
import { MapPin, Tag, AlertTriangle, FileText, Calendar, CheckCircle2, Clock, XCircle, Archive } from "lucide-react";
import { ReportStatus, Problem, DangerLevel } from "../../../types/student.types";
import type { ReportDTO } from "../../../types/student.types";
import { cn } from "../../../utils/cn";

const PROBLEM_LABELS: Record<Problem, string> = {
    [Problem.OBSTACLE]: "Obstáculo",
    [Problem.DAMAGED_STAIRS]: "Escaleras dañadas",
    [Problem.SLIPPERY_RAMP]: "Rampa resbaladiza",
    [Problem.BROKEN_ELEVATOR]: "Ascensor averiado",
    [Problem.BLOCKED_PATH]: "Camino bloqueado",
};

const DANGER: Record<DangerLevel, { label: string; cls: string }> = {
    [DangerLevel.LOW]: { label: "Bajo", cls: "bg-amber-50 text-amber-600" },
    [DangerLevel.MEDIUM]: { label: "Medio", cls: "bg-orange-50 text-orange-600" },
    [DangerLevel.HIGH]: { label: "Alto", cls: "bg-red-50 text-red-600" },
};

const STATUS: Record<ReportStatus, { cls: string; icon: typeof Clock }> = {
    [ReportStatus.PENDING]: { cls: "bg-brand-50 text-brand-600", icon: Clock },
    [ReportStatus.APPROVED]: { cls: "bg-emerald-50 text-emerald-700", icon: CheckCircle2 },
    [ReportStatus.REJECTED]: { cls: "bg-red-50 text-red-700", icon: XCircle },
    [ReportStatus.RESOLVED]: { cls: "bg-slate-100 text-slate-600", icon: Archive },
};

const Row = ({ icon, iconCls, label, children }: { icon: ReactNode; iconCls: string; label: string; children: ReactNode }) => (
    <div className="flex items-start gap-3">
        <span className={cn("grid size-9 shrink-0 place-items-center rounded-xl", iconCls)} aria-hidden="true">
            {icon}
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span className="text-xs font-medium text-muted">{label}</span>
            {children}
        </div>
    </div>
);

interface ReportCardProps {
    report: ReportDTO;
    /** Botones de acción (aprobar, rechazar, resolver...). */
    actions?: ReactNode;
    /** Animación de salida mientras se quita de la lista. */
    leaving?: boolean;
}

export const ReportCard = ({ report, actions, leaving = false }: ReportCardProps) => {
    const status = STATUS[report.status] ?? STATUS[ReportStatus.PENDING];
    const danger = DANGER[report.danger_level] ?? DANGER[DangerLevel.MEDIUM];

    return (
        <article
            className={cn(
                "rounded-3xl border border-line bg-white p-5 shadow-soft transition-all duration-300",
                leaving ? "pointer-events-none -translate-x-6 scale-95 opacity-0" : "hover:shadow-lift"
            )}
        >
            <div className="mb-4 flex items-center justify-between gap-2">
                <span className={cn("inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold", status.cls)}>
                    <status.icon size={14} aria-hidden="true" />
                    {report.status}
                </span>
                <span className="flex items-center gap-1.5 text-xs text-muted">
                    <Calendar size={14} aria-hidden="true" />
                    {new Date(report.created_at).toLocaleDateString("es-CO", { day: "numeric", month: "short", year: "numeric" })}
                </span>
            </div>

            <div className="flex flex-col gap-4">
                <Row icon={<MapPin size={18} />} iconCls="bg-brand-50 text-brand-500" label="Ubicación">
                    <span className="text-[15px] font-semibold leading-5 text-ink">{report.location_name || "Ubicación no identificada"}</span>
                </Row>

                <div className="grid grid-cols-2 gap-4">
                    <Row icon={<Tag size={18} />} iconCls="bg-violet-50 text-violet-500" label="Problema">
                        <span className="text-sm text-ink-soft">{PROBLEM_LABELS[report.problem_type] ?? "Otro"}</span>
                    </Row>
                    <Row icon={<AlertTriangle size={18} />} iconCls="bg-orange-50 text-orange-500" label="Riesgo">
                        <span className={cn("inline-flex w-fit rounded-full px-2.5 py-0.5 text-xs font-semibold", danger.cls)}>{danger.label}</span>
                    </Row>
                </div>

                {report.description && (
                    <Row icon={<FileText size={18} />} iconCls="bg-slate-100 text-slate-400" label="Descripción">
                        <p className="wrap-break-word text-sm leading-5 text-ink-soft">{report.description}</p>
                    </Row>
                )}
            </div>

            {actions && <div className="mt-5 border-t border-line pt-4">{actions}</div>}
        </article>
    );
};
