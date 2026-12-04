import type { ReactNode } from 'react';
import { cn } from '../../utils/cn';

interface ToggleRowProps {
    label: string;
    description?: string;
    icon?: ReactNode;
    checked: boolean;
    onChange: () => void;
    onFocus?: () => void;
}

/** Interruptor accesible (role="switch") dentro de una tarjeta. */
export const ToggleRow = ({ label, description, icon, checked, onChange, onFocus }: ToggleRowProps) => (
    <div className="flex items-center justify-between gap-4 rounded-3xl border border-line bg-white p-5 shadow-soft">
        <div className="flex min-w-0 items-center gap-4">
            {icon && (
                <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-brand-50 text-brand-500" aria-hidden="true">
                    {icon}
                </span>
            )}
            <span className="min-w-0">
                <span className="block font-semibold text-ink">{label}</span>
                {description && <span className="mt-0.5 block text-xs text-muted">{description}</span>}
            </span>
        </div>
        <button
            type="button"
            role="switch"
            aria-checked={checked}
            aria-label={label}
            onClick={onChange}
            onFocus={onFocus}
            className={cn(
                'relative h-8 w-14 shrink-0 rounded-full transition-colors duration-300',
                checked ? 'bg-brand-500' : 'bg-slate-200'
            )}
        >
            <span
                className={cn(
                    'absolute top-1 left-1 size-6 rounded-full bg-white shadow-md transition-transform duration-300 ease-spring',
                    checked ? 'translate-x-6' : 'translate-x-0'
                )}
            />
        </button>
    </div>
);
