import { createClient } from '@supabase/supabase-js';
import { SUPABASE_SERVICE_ROLE_KEY, SUPABASE_URL } from '.';

// En el servidor nunca debe guardarse ni refrescarse una sesión: este cliente
// se comparte entre todas las peticiones, así que sin estas opciones el login
// de un usuario quedaría guardado en memoria y "contaminaría" al siguiente.
const serverAuthOptions = {
    auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
    },
};

// Cliente con privilegios de servicio: validar tokens y administrar usuarios.
export const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, serverAuthOptions);

// Cliente que se crea por petición para login / refresh de sesión, de modo que
// ninguna sesión de usuario quede asociada al cliente de servicio compartido.
export const createAuthClient = () =>
    createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, serverAuthOptions);
