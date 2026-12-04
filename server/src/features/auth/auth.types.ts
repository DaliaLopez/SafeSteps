export const UserRole = {
    ADMIN: 'admin',
    STUDENT: 'student',
    ACCESSIBILITY: 'accessibility',
} as const;


export type UserRole = typeof UserRole[keyof typeof UserRole];

/**
 * Roles que se pueden elegir al registrarse. Los administradores no se
 * registran desde la app: se asignan directamente en la base de datos.
 */
export const PUBLIC_SIGNUP_ROLES = [UserRole.STUDENT, UserRole.ACCESSIBILITY] as const;
export type PublicSignupRole = typeof PUBLIC_SIGNUP_ROLES[number];

export const isPublicSignupRole = (role: unknown): role is PublicSignupRole =>
    typeof role === 'string' && (PUBLIC_SIGNUP_ROLES as readonly string[]).includes(role);

export interface CreateUserDTO {
    email: string;
    name: string;
    password: string;
    role: PublicSignupRole;
}

export interface AuthenticateUserDTO {
    email: string;
    password: string;
}