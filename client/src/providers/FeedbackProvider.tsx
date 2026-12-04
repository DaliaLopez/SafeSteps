import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { FeedbackContext, type ConfirmOptions, type ToastTone } from '../context/feedbackContext';
import { Button } from '../components/ui/Button';
import { cn } from '../utils/cn';

interface ToastItem {
    id: number;
    message: string;
    tone: ToastTone;
}

const TOAST_STYLES: Record<ToastTone, { icon: typeof Info; cls: string }> = {
    success: { icon: CheckCircle2, cls: 'text-emerald-500' },
    error: { icon: AlertCircle, cls: 'text-red-500' },
    info: { icon: Info, cls: 'text-brand-500' },
};

const TOAST_DURATION_MS = 3500;

/**
 * Reemplaza alert() y confirm() del navegador por avisos y diálogos con el
 * diseño de la app. Los avisos se anuncian a lectores de pantalla (aria-live).
 */
export const FeedbackProvider = ({ children }: { children: ReactNode }) => {
    const [toasts, setToasts] = useState<ToastItem[]>([]);
    const [dialog, setDialog] = useState<(ConfirmOptions & { resolve: (ok: boolean) => void }) | null>(null);
    const nextId = useRef(1);
    const confirmButtonRef = useRef<HTMLButtonElement>(null);

    const dismiss = useCallback((id: number) => setToasts((list) => list.filter((t) => t.id !== id)), []);

    const toast = useCallback(
        (message: string, tone: ToastTone = 'success') => {
            const id = nextId.current++;
            setToasts((list) => [...list.slice(-2), { id, message, tone }]);
            window.setTimeout(() => dismiss(id), TOAST_DURATION_MS);
        },
        [dismiss]
    );

    const confirm = useCallback(
        (options: ConfirmOptions) => new Promise<boolean>((resolve) => setDialog({ ...options, resolve })),
        []
    );

    const closeDialog = useCallback(
        (ok: boolean) => {
            dialog?.resolve(ok);
            setDialog(null);
        },
        [dialog]
    );

    useEffect(() => {
        if (!dialog) return;
        confirmButtonRef.current?.focus();
        const onKey = (event: KeyboardEvent) => {
            if (event.key === 'Escape') closeDialog(false);
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [dialog, closeDialog]);

    const value = useMemo(() => ({ toast, confirm }), [toast, confirm]);

    return (
        <FeedbackContext.Provider value={value}>
            {children}

            <div
                className="pointer-events-none fixed inset-x-0 top-0 z-[2000] flex flex-col items-center gap-2 px-4 pt-[max(1rem,env(safe-area-inset-top))]"
                aria-live="polite"
                role="status"
            >
                {toasts.map((item) => {
                    const { icon: Icon, cls } = TOAST_STYLES[item.tone];
                    return (
                        <div
                            key={item.id}
                            className="pointer-events-auto flex w-full max-w-sm items-center gap-3 rounded-2xl border border-line bg-white/95 px-4 py-3 shadow-lift backdrop-blur animate-toast-in"
                        >
                            <Icon size={20} className={cn('shrink-0', cls)} aria-hidden="true" />
                            <p className="flex-1 text-sm font-medium text-ink">{item.message}</p>
                            <button
                                type="button"
                                onClick={() => dismiss(item.id)}
                                aria-label="Cerrar aviso"
                                className="grid size-8 place-items-center rounded-xl text-slate-400 hover:bg-slate-100 hover:text-ink"
                            >
                                <X size={16} />
                            </button>
                        </div>
                    );
                })}
            </div>

            {dialog && (
                <div className="fixed inset-0 z-[2100] flex items-end justify-center p-4 sm:items-center">
                    <button
                        type="button"
                        aria-label="Cancelar"
                        onClick={() => closeDialog(false)}
                        className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm animate-fade-in"
                    />
                    <div
                        role="alertdialog"
                        aria-modal="true"
                        aria-labelledby="confirm-title"
                        aria-describedby={dialog.message ? 'confirm-message' : undefined}
                        className="relative w-full max-w-sm rounded-[32px] bg-white p-6 shadow-lift animate-scale-in"
                    >
                        <h2 id="confirm-title" className="text-lg font-bold text-ink">{dialog.title}</h2>
                        {dialog.message && (
                            <p id="confirm-message" className="mt-2 text-sm leading-relaxed text-muted">{dialog.message}</p>
                        )}
                        <div className="mt-6 grid grid-cols-2 gap-3">
                            <Button variant="outline" onClick={() => closeDialog(false)}>
                                {dialog.cancelLabel ?? 'Cancelar'}
                            </Button>
                            <Button
                                ref={confirmButtonRef}
                                variant={dialog.tone === 'danger' ? 'danger' : dialog.tone === 'success' ? 'success' : 'primary'}
                                onClick={() => closeDialog(true)}
                            >
                                {dialog.confirmLabel ?? 'Confirmar'}
                            </Button>
                        </div>
                    </div>
                </div>
            )}
        </FeedbackContext.Provider>
    );
};
