import type { ReactNode } from 'react';
import { Check } from 'lucide-react';
import { cn } from '../../utils/cn';

export interface ChoiceOption<T extends string> {
    value: T;
    label: string;
    description?: string;
    icon?: ReactNode;
    badge?: string;
    /** Color del punto/acento (p. ej. niveles de riesgo). */
    accentClass?: string;
}

interface OptionListProps<T extends string> {
    label: string;
    options: ChoiceOption<T>[];
    value: T | null;
    onChange: (value: T) => void;
    onOptionFocus?: (option: ChoiceOption<T>) => void;
    columns?: 1 | 2;
}

/** Lista de opciones excluyentes (radio) con estilo de tarjeta. */
export const OptionList = <T extends string>({
    label,
    options,
    value,
    onChange,
    onOptionFocus,
    columns = 1,
}: OptionListProps<T>) => (
    <div role="radiogroup" aria-label={label} className={cn('grid gap-3', columns === 2 ? 'grid-cols-2' : 'grid-cols-1')}>
        {options.map((option) => {
            const selected = value === option.value;
            return (
                <button
                    key={option.value}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => onChange(option.value)}
                    onFocus={() => onOptionFocus?.(option)}
                    className={cn(
                        'group relative flex w-full items-center gap-3 rounded-2xl border-2 px-4 py-3.5 text-left transition-all duration-200 active:scale-[0.98]',
                        columns === 2 && 'flex-col justify-center py-5 text-center',
                        selected
                            ? 'border-brand-500 bg-brand-500 text-white shadow-brand'
                            : 'border-transparent bg-white text-ink shadow-soft hover:-translate-y-0.5 hover:border-brand-200'
                    )}
                >
                    {option.icon ? (
                        <span
                            className={cn(
                                'grid shrink-0 place-items-center transition-transform duration-300 group-active:scale-90',
                                columns === 2 ? 'text-3xl' : cn('size-10 rounded-xl', selected ? 'bg-white/20' : 'bg-brand-50 text-brand-500')
                            )}
                            aria-hidden="true"
                        >
                            {option.icon}
                        </span>
                    ) : columns === 1 ? (
                        <span
                            aria-hidden="true"
                            className={cn(
                                'grid size-6 shrink-0 place-items-center rounded-full border-2 transition-all duration-200',
                                selected ? 'border-white bg-white text-brand-500' : 'border-slate-300'
                            )}
                        >
                            {selected && <Check size={14} strokeWidth={3} className="animate-pop" />}
                        </span>
                    ) : null}

                    <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-2 text-sm font-semibold">
                            {option.accentClass && (
                                <span aria-hidden="true" className={cn('size-2.5 rounded-full', selected ? 'bg-white' : option.accentClass)} />
                            )}
                            {option.label}
                            {option.badge && (
                                <span
                                    className={cn(
                                        'rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide',
                                        selected ? 'bg-white/20 text-white' : 'bg-brand-50 text-brand-500'
                                    )}
                                >
                                    {option.badge}
                                </span>
                            )}
                        </span>
                        {option.description && (
                            <span className={cn('mt-0.5 block text-xs leading-relaxed', selected ? 'text-blue-100' : 'text-muted')}>
                                {option.description}
                            </span>
                        )}
                    </span>
                </button>
            );
        })}
    </div>
);

interface SegmentedControlProps<T extends string> {
    label: string;
    options: { value: T; label: string }[];
    value: T;
    onChange: (value: T) => void;
}

/** Pestañas con indicador deslizante (Hoy / Semana / Mes, filtros...). */
export const SegmentedControl = <T extends string>({ label, options, value, onChange }: SegmentedControlProps<T>) => {
    const index = Math.max(0, options.findIndex((o) => o.value === value));
    return (
        <div role="tablist" aria-label={label} className="relative flex rounded-2xl border border-line bg-white p-1 shadow-soft">
            <span
                aria-hidden="true"
                className="absolute inset-y-1 left-1 rounded-xl bg-brand-500 shadow-brand transition-transform duration-300 ease-out-expo"
                style={{ width: `calc((100% - 0.5rem) / ${options.length})`, transform: `translateX(${index * 100}%)` }}
            />
            {options.map((option) => {
                const selected = option.value === value;
                return (
                    <button
                        key={option.value}
                        type="button"
                        role="tab"
                        aria-selected={selected}
                        onClick={() => onChange(option.value)}
                        className={cn(
                            'relative z-10 h-10 flex-1 rounded-xl text-sm font-semibold transition-colors duration-200',
                            selected ? 'text-white' : 'text-muted hover:text-ink'
                        )}
                    >
                        {option.label}
                    </button>
                );
            })}
        </div>
    );
};
