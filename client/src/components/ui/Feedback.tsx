import type { ReactNode } from 'react';
import { AlertCircle, CheckCircle2, Info } from 'lucide-react';
import { cn } from '../../utils/cn';

interface EmptyStateProps {
    icon: ReactNode;
    title: string;
    description?: ReactNode;
    tone?: 'neutral' | 'success';
}

export const EmptyState = ({ icon, title, description, tone = 'neutral' }: EmptyStateProps) => (
    <div className="flex flex-col items-center px-8 py-14 text-center animate-scale-in">
        <div
            className={cn(
                'mb-5 grid size-24 place-items-center rounded-[32px] shadow-soft animate-float',
                tone === 'success' ? 'bg-emerald-50 text-emerald-500' : 'bg-white text-slate-300'
            )}
            aria-hidden="true"
        >
            {icon}
        </div>
        <h2 className="mb-1 text-lg font-bold text-ink">{title}</h2>
        {description && <p className="max-w-xs text-sm leading-relaxed text-muted">{description}</p>}
    </div>
);

/** Tarjetas "fantasma" mientras carga una lista. */
export const LoadingCards = ({ count = 3, label = 'Cargando…' }: { count?: number; label?: string }) => (
    <div role="status" aria-label={label} className="space-y-4">
        {Array.from({ length: count }, (_, i) => (
            <div key={i} className="rounded-3xl border border-line bg-white p-6 shadow-soft">
                <div className="flex items-center gap-3">
                    <div className="skeleton size-10 rounded-full" />
                    <div className="flex-1 space-y-2">
                        <div className="skeleton h-3 w-1/3" />
                        <div className="skeleton h-4 w-2/3" />
                    </div>
                </div>
                <div className="skeleton mt-5 h-3 w-full" />
                <div className="skeleton mt-2 h-3 w-4/5" />
            </div>
        ))}
        <span className="sr-only">{label}</span>
    </div>
);

const ALERT_TONES = {
    error: { cls: 'border-red-100 bg-red-50 text-red-700', icon: AlertCircle },
    success: { cls: 'border-emerald-100 bg-emerald-50 text-emerald-800', icon: CheckCircle2 },
    info: { cls: 'border-brand-100 bg-brand-50 text-brand-700', icon: Info },
};

interface InlineAlertProps {
    tone?: keyof typeof ALERT_TONES;
    title?: string;
    children: ReactNode;
}

export const InlineAlert = ({ tone = 'error', title, children }: InlineAlertProps) => {
    const { cls, icon: Icon } = ALERT_TONES[tone];
    return (
        <div
            role={tone === 'error' ? 'alert' : 'status'}
            className={cn('flex gap-3 rounded-2xl border p-4 text-sm', cls, tone === 'error' ? 'animate-shake' : 'animate-fade-up')}
        >
            <Icon size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
            <div>
                {title && <p className="font-bold">{title}</p>}
                <div className={cn(title && 'mt-0.5 text-xs opacity-90')}>{children}</div>
            </div>
        </div>
    );
};
