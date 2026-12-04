import type { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { cn } from '../../utils/cn';

interface PageProps {
    children: ReactNode;
    className?: string;
}

/** Contenedor de toda pantalla secundaria: mismo fondo y entrada animada. */
export const Page = ({ children, className }: PageProps) => (
    <div className={cn('min-h-dvh bg-surface pb-12', className)}>{children}</div>
);

interface PageHeaderProps {
    title: string;
    subtitle?: string;
    /** Ruta a la que vuelve la flecha. Sin ella, vuelve a la pantalla anterior. */
    backTo?: string;
    onBackFocus?: () => void;
    action?: ReactNode;
}

export const PageHeader = ({ title, subtitle, backTo, onBackFocus, action }: PageHeaderProps) => {
    const navigate = useNavigate();
    return (
        <header className="mx-auto flex w-full max-w-md items-center gap-4 px-6 pt-8 pb-6 animate-slide-down">
            <button
                type="button"
                onClick={() => (backTo ? navigate(backTo) : navigate(-1))}
                onFocus={onBackFocus}
                aria-label="Volver"
                className="group grid size-12 shrink-0 place-items-center rounded-full border border-line bg-white shadow-soft transition-all duration-200 hover:-translate-x-0.5 hover:shadow-lift active:scale-90"
            >
                <ArrowLeft size={22} className="text-ink transition-transform duration-200 group-hover:-translate-x-0.5" />
            </button>
            <div className="min-w-0 flex-1">
                <h1 className="truncate text-2xl font-bold text-ink">{title}</h1>
                {subtitle && <p className="mt-0.5 text-sm text-muted">{subtitle}</p>}
            </div>
            {action}
        </header>
    );
};

export const PageContent = ({ children, className }: PageProps) => (
    <main className={cn('mx-auto w-full max-w-md space-y-6 px-6 animate-fade-up', className)}>{children}</main>
);

export const SectionTitle = ({ children, hint }: { children: ReactNode; hint?: string }) => (
    <div className="ml-1">
        <h2 className="text-base font-semibold text-ink">{children}</h2>
        {hint && <p className="mt-1 text-xs leading-relaxed text-muted">{hint}</p>}
    </div>
);
