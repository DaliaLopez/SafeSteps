export type UserRole = 'admin' | 'student' | 'accessibility';

/** Roles que se pueden elegir al registrarse (admin no). */
export type SignupRole = Exclude<UserRole, 'admin'>;

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  email: string;
  name: string;
  password: string;
  role: SignupRole;
}

export interface AuthResponse {
  session: { access_token: string; refresh_token: string; expires_at?: number };
  user: AuthUser;
}
