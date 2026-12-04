import type { UserRole } from '../types/auth.types';

export const ROLE_LABELS: Record<UserRole, string> = {
    admin: 'Administrador',
    student: 'Estudiante',
    accessibility: 'Persona con discapacidad',
};

export const roleLabel = (role: string | undefined | null) =>
    (role && ROLE_LABELS[role as UserRole]) || 'Usuario';
