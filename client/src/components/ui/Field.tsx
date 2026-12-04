import { useId, useState, type InputHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { cn } from '../../utils/cn';

const INPUT_BASE =
    'w-full rounded-2xl border border-slate-200 bg-slate-50/70 px-4 py-3 text-sm text-ink placeholder:text-slate-400 ' +
    'outline-none transition-all duration-200 focus:border-brand-500 focus:bg-white focus:ring-4 focus:ring-brand-100';

interface FieldShellProps {
    id: string;
    label: string;
    hint?: string;
    error?: string | null;
    children: React.ReactNode;
}

const FieldShell = ({ id, label, hint, error, children }: FieldShellProps) => (
    <div className="flex flex-col gap-1.5">
        <label htmlFor={id} className="ml-1 text-sm font-semibold text-ink-soft">
            {label}
        </label>
        {children}
        {error ? (
            <p className="ml-1 text-xs text-red-600 animate-fade-in" role="alert">{error}</p>
        ) : hint ? (
            <p className="ml-1 text-xs text-muted">{hint}</p>
        ) : null}
    </div>
);

interface TextFieldProps extends InputHTMLAttributes<HTMLInputElement> {
    label: string;
    hint?: string;
    error?: string | null;
}

export const TextField = ({ label, hint, error, id, className, ...rest }: TextFieldProps) => {
    const autoId = useId();
    const inputId = id ?? autoId;
    return (
        <FieldShell id={inputId} label={label} hint={hint} error={error}>
            <input id={inputId} className={cn(INPUT_BASE, error && 'border-red-300', className)} {...rest} />
        </FieldShell>
    );
};

export const PasswordField = ({ label, hint, error, id, className, ...rest }: TextFieldProps) => {
    const autoId = useId();
    const inputId = id ?? autoId;
    const [visible, setVisible] = useState(false);
    return (
        <FieldShell id={inputId} label={label} hint={hint} error={error}>
            <div className="relative">
                <input
                    id={inputId}
                    type={visible ? 'text' : 'password'}
                    className={cn(INPUT_BASE, 'pr-12', error && 'border-red-300', className)}
                    {...rest}
                />
                <button
                    type="button"
                    onClick={() => setVisible((v) => !v)}
                    aria-label={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                    aria-pressed={visible}
                    className="absolute right-2 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-xl text-slate-400 transition-colors hover:bg-slate-100 hover:text-ink"
                >
                    {visible ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
            </div>
        </FieldShell>
    );
};

interface TextAreaFieldProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
    label: string;
    hint?: string;
}

export const TextAreaField = ({ label, hint, id, className, ...rest }: TextAreaFieldProps) => {
    const autoId = useId();
    const inputId = id ?? autoId;
    return (
        <FieldShell id={inputId} label={label} hint={hint}>
            <textarea id={inputId} rows={4} className={cn(INPUT_BASE, 'min-h-32 resize-none', className)} {...rest} />
        </FieldShell>
    );
};
