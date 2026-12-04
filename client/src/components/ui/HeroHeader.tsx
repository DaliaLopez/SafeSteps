import type { ReactNode } from 'react';
import logoBlanco from '../../assets/LogoBlanco.png';

interface HeroHeaderProps {
    title: ReactNode;
    icon?: ReactNode;
    children?: ReactNode;
}

/** Encabezado azul de las pantallas principales (con mapa). */
export const HeroHeader = ({ title, icon, children }: HeroHeaderProps) => (
    <header className="relative overflow-hidden rounded-b-[40px] bg-linear-to-br from-brand-500 via-brand-600 to-brand-700 bg-size-[200%_200%] px-8 pt-12 pb-20 text-white shadow-lift animate-gradient md:rounded-[32px] md:px-7 md:pt-8 md:pb-8">
        <div className="pointer-events-none absolute -left-10 -bottom-16 size-48 rounded-full bg-white/10 blur-2xl" aria-hidden="true" />
        <div className="pointer-events-none absolute right-1 top-2 size-40 animate-float md:-right-4 md:size-36" aria-hidden="true">
            <img src={logoBlanco} alt="" className="size-full object-contain opacity-15" />
        </div>

        <div className="relative z-10 flex items-start gap-4 animate-fade-up">
            {icon && <div className="mt-1 shrink-0" aria-hidden="true">{icon}</div>}
            <div className="flex min-w-0 flex-col items-start gap-2 text-left">
                <h1 className="text-2xl font-bold text-white">{title}</h1>
                {children}
            </div>
        </div>
    </header>
);
