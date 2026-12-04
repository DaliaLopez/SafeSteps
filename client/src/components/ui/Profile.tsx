import type { LucideIcon } from 'lucide-react';
import { ChevronRight, UserRound } from 'lucide-react';
import type { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCountUp } from '../../hooks/useCountUp';
import { roleLabel } from '../../utils/roles';
import { cn } from '../../utils/cn';

export const Avatar = ({ size = 'md' }: { size?: 'md' | 'lg' }) => (
    <div
        className={cn(
            'relative grid shrink-0 place-items-center rounded-full bg-linear-to-br from-brand-400 to-brand-600 text-white shadow-brand',
            size === 'lg' ? 'size-24' : 'size-16'
        )}
        aria-hidden="true"
    >
        <span className="absolute inset-0 rounded-full bg-brand-400 animate-ring" />
        <UserRound size={size === 'lg' ? 44 : 30} strokeWidth={1.75} className="relative" />
    </div>
);

export const RoleBadge = ({ role }: { role?: string }) => (
    <span className="inline-flex rounded-full bg-brand-100 px-3 py-1 text-xs font-semibold text-brand-600">{roleLabel(role)}</span>
);

interface UserCardProps {
    name?: string;
    email?: string;
    role?: string;
}

export const UserCard = ({ name, email, role }: UserCardProps) => (
    <div className="flex items-center gap-5 rounded-3xl border border-line bg-white p-6 shadow-soft">
        <Avatar />
        <div className="min-w-0">
            <h2 className="truncate text-xl font-bold text-ink">{name || 'Usuario'}</h2>
            <p className="mb-3 truncate text-sm text-muted">{email}</p>
            <RoleBadge role={role} />
        </div>
    </div>
);

export type StatTone = 'blue' | 'green' | 'amber' | 'red' | 'purple' | 'orange';

const STAT_TONES: Record<StatTone, string> = {
    blue: 'bg-brand-50 text-brand-500',
    green: 'bg-emerald-50 text-emerald-500',
    amber: 'bg-amber-50 text-amber-500',
    red: 'bg-red-50 text-red-500',
    purple: 'bg-violet-50 text-violet-500',
    orange: 'bg-orange-50 text-orange-500',
};

interface StatCardProps {
    label: string;
    value: number;
    icon: LucideIcon;
    tone: StatTone;
}

export const StatCard = ({ label, value, icon: Icon, tone }: StatCardProps) => {
    const shown = useCountUp(value);
    return (
        <div className="flex flex-col items-center gap-1 rounded-3xl border border-line bg-white p-4 text-center shadow-soft transition-transform duration-300 hover:-translate-y-1">
            <span className={cn('mb-1 grid size-10 place-items-center rounded-2xl', STAT_TONES[tone])} aria-hidden="true">
                <Icon size={20} />
            </span>
            <span className="text-2xl font-black tabular-nums text-ink" aria-hidden="true">{shown}</span>
            <span className="text-xs leading-tight text-muted">
                <span className="sr-only">{value} </span>
                {label}
            </span>
        </div>
    );
};

interface MenuOptionProps {
    label: string;
    description?: string;
    icon: ReactNode;
    path: string;
    onFocus?: () => void;
}

export const MenuOption = ({ label, description, icon, path, onFocus }: MenuOptionProps) => {
    const navigate = useNavigate();
    return (
        <button
            type="button"
            onClick={() => navigate(path)}
            onFocus={onFocus}
            className="group flex w-full items-center gap-4 rounded-2xl border border-line bg-white p-3 pr-4 text-left shadow-soft transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lift active:scale-[0.98]"
        >
            <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-brand-50 text-brand-500 transition-colors duration-200 group-hover:bg-brand-500 group-hover:text-white" aria-hidden="true">
                {icon}
            </span>
            <span className="min-w-0 flex-1">
                <span className="block font-semibold text-ink">{label}</span>
                {description && <span className="block text-xs text-muted">{description}</span>}
            </span>
            <ChevronRight size={18} className="text-slate-300 transition-transform duration-200 group-hover:translate-x-1 group-hover:text-brand-500" aria-hidden="true" />
        </button>
    );
};
