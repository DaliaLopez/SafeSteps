import { useState, type ReactNode } from 'react';
import { useIsDesktop } from '../../hooks/useMediaQuery';
import { ChevronUp } from 'lucide-react';
import type { ButtonVariant } from './Button';
import { cn } from '../../utils/cn';

const ACTION_VARIANTS: Record<Extract<ButtonVariant, 'primary' | 'secondary' | 'soft'>, string> = {
    primary: 'bg-brand-500 text-white shadow-brand hover:bg-brand-600',
    secondary: 'bg-slate-700 text-white hover:bg-slate-800',
    soft: 'bg-brand-400 text-white hover:bg-brand-500',
};

interface NavActionProps {
    label: string;
    icon?: ReactNode;
    onClick: () => void;
    variant?: keyof typeof ACTION_VARIANTS;
    /** Botones más altos y texto más grande (pantallas para baja visión). */
    large?: boolean;
    ariaLabel?: string;
}

export const NavAction = ({ label, icon, onClick, variant = 'primary', large = false, ariaLabel }: NavActionProps) => (
    <button
        type="button"
        onClick={onClick}
        aria-label={ariaLabel}
        className={cn(
            'flex w-full items-center justify-center gap-2 rounded-3xl font-bold transition-all duration-200',
            'hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.97] focus-visible:ring-4 focus-visible:ring-brand-200',
            large ? 'min-h-15 text-base' : 'min-h-12 text-sm',
            ACTION_VARIANTS[variant]
        )}
    >
        {icon && <span aria-hidden="true">{icon}</span>}
        <span>{label}</span>
    </button>
);

interface BottomNavProps {
    children: ReactNode;
    /** Acciones extra que se despliegan con la flecha (móvil). */
    more?: ReactNode;
    label?: string;
    className?: string;
}

/** Barra inferior de acciones (todas las pantallas con mapa). */
export const BottomNav = ({ children, more, label = 'Acciones', className }: BottomNavProps) => {
    const [expanded, setExpanded] = useState(false);
    // En computador/tablet hay espacio: todas las acciones visibles
    const isDesktop = useIsDesktop();
    const open = expanded || isDesktop;
    return (
        <nav
            aria-label={label}
            className={cn(
                'relative z-[1100] -mt-10 shrink-0 rounded-t-[40px] bg-white px-6 pt-3 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-nav animate-slide-up',
                'md:mt-0 md:w-full md:rounded-[32px] md:border md:border-line md:p-5 md:shadow-soft md:animate-fade-up',
                className
            )}
        >
            {more ? (
                <div className="mb-2 flex justify-center md:hidden">
                    <button
                        type="button"
                        onClick={() => setExpanded((v) => !v)}
                        aria-expanded={expanded}
                        aria-label={expanded ? 'Mostrar menos opciones' : 'Mostrar más opciones'}
                        className="grid h-7 w-14 place-items-center rounded-full bg-slate-100 text-slate-400 transition-colors hover:bg-slate-200 hover:text-ink"
                    >
                        <ChevronUp size={20} className={cn('transition-transform duration-300', expanded && 'rotate-180')} />
                    </button>
                </div>
            ) : (
                <div className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-slate-200 md:hidden" aria-hidden="true" />
            )}

            <div className="mx-auto flex max-w-md flex-col gap-2 md:max-w-none">
                {children}
                {more && (
                    <div
                        className={cn(
                            'grid transition-[grid-template-rows,opacity] duration-300 ease-out-expo',
                            open ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
                        )}
                        inert={!open}
                    >
                        <div className="flex min-h-0 flex-col gap-2 overflow-hidden">{more}</div>
                    </div>
                )}
            </div>
        </nav>
    );
};
