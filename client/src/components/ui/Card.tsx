import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '../../utils/cn';

interface CardProps extends HTMLAttributes<HTMLDivElement> {
    children: ReactNode;
    padded?: boolean;
    interactive?: boolean;
}

/** Tarjeta blanca estándar de la app. */
export const Card = ({ children, className, padded = true, interactive = false, ...rest }: CardProps) => (
    <div
        className={cn(
            'rounded-3xl border border-line bg-white shadow-soft',
            padded && 'p-6',
            interactive && 'transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lift',
            className
        )}
        {...rest}
    >
        {children}
    </div>
);
