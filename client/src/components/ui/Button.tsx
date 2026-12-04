import type { ButtonHTMLAttributes, ReactNode, Ref } from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '../../utils/cn';

export type ButtonVariant = 'primary' | 'secondary' | 'soft' | 'danger' | 'success' | 'ghost' | 'outline';

const VARIANTS: Record<ButtonVariant, string> = {
    primary: 'bg-brand-500 text-white shadow-brand hover:bg-brand-600',
    secondary: 'bg-slate-700 text-white shadow-soft hover:bg-slate-800',
    soft: 'bg-brand-400 text-white shadow-soft hover:bg-brand-500',
    danger: 'bg-red-500 text-white shadow-[0_12px_24px_-8px_rgb(239_68_68/0.45)] hover:bg-red-600',
    success: 'bg-emerald-500 text-white shadow-[0_12px_24px_-8px_rgb(16_185_129/0.45)] hover:bg-emerald-600',
    ghost: 'bg-brand-50 text-brand-500 hover:bg-brand-100',
    outline: 'border border-line bg-white text-ink shadow-soft hover:border-brand-200',
};

const SIZES = {
    sm: 'h-10 px-4 text-sm rounded-2xl gap-2',
    md: 'h-12 px-5 text-sm rounded-2xl gap-2',
    lg: 'h-14 px-6 text-base rounded-3xl gap-3',
};

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
    variant?: ButtonVariant;
    size?: keyof typeof SIZES;
    loading?: boolean;
    icon?: ReactNode;
    fullWidth?: boolean;
    ref?: Ref<HTMLButtonElement>;
}

export const Button = ({
    variant = 'primary',
    size = 'md',
    loading = false,
    icon,
    fullWidth = false,
    className,
    children,
    disabled,
    type = 'button',
    ...rest
}: ButtonProps) => (
    <button
        type={type}
        disabled={disabled || loading}
        aria-busy={loading || undefined}
        className={cn(
            'relative inline-flex select-none items-center justify-center font-semibold transition-all duration-200',
            'hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.97]',
            'disabled:pointer-events-none disabled:opacity-50 disabled:shadow-none',
            VARIANTS[variant],
            SIZES[size],
            fullWidth && 'w-full',
            className
        )}
        {...rest}
    >
        {loading ? <Loader2 size={18} className="animate-spin" aria-hidden="true" /> : icon}
        {children}
    </button>
);
