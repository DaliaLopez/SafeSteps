import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import logo from '../../assets/LogoAzul.png';

interface AuthLayoutProps {
    title: string;
    subtitle: string;
    children: ReactNode;
    footer: ReactNode;
}

/** Marco común de inicio de sesión y registro. */
export const AuthLayout = ({ title, subtitle, children, footer }: AuthLayoutProps) => (
    <div className="relative flex min-h-dvh items-center justify-center overflow-hidden bg-surface px-4 py-10">
        <div className="pointer-events-none absolute -top-40 left-1/2 h-80 w-[140%] -translate-x-1/2 rounded-b-[50%] bg-linear-to-b from-brand-500 to-brand-400 opacity-95" aria-hidden="true" />
        <div className="pointer-events-none absolute -top-10 -right-16 size-56 rounded-full bg-white/10 blur-2xl animate-float" aria-hidden="true" />

        <div className="relative w-full max-w-sm animate-fade-up">
            <div className="rounded-[36px] border border-line bg-white px-6 pt-8 pb-7 shadow-lift md:px-8">
                <div className="mb-6 flex flex-col items-center text-center">
                    <Link to="/" aria-label="Ir al inicio" className="mb-3 rounded-full transition-transform duration-300 hover:scale-105">
                        <img src={logo} alt="SafeSteps" className="size-24 object-contain animate-pop" />
                    </Link>
                    <h1 className="text-2xl font-bold text-ink">{title}</h1>
                    <p className="mt-1 text-sm text-muted">{subtitle}</p>
                </div>
                {children}
            </div>
            <p className="mt-5 text-center text-sm text-muted">{footer}</p>
        </div>
    </div>
);
