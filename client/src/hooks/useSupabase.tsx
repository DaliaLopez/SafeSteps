import { createClient, SupabaseClient } from "@supabase/supabase-js";

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_KEY as string | undefined;

/**
 * Cliente de Supabase usado solo para las actualizaciones en tiempo real.
 * Si faltan las variables de entorno, en lugar de romper toda la app (pantalla
 * en blanco), se usa un cliente "vacío": la app funciona sin tiempo real.
 */
const createRealtimeStub = (): SupabaseClient => {
  console.warn(
    "[SafeSteps] Faltan VITE_SUPABASE_URL / VITE_SUPABASE_KEY: las actualizaciones en tiempo real están desactivadas."
  );
  const channel = {
    on: () => channel,
    subscribe: () => channel,
    unsubscribe: async () => "ok",
  };
  return {
    channel: () => channel,
    removeChannel: async () => "ok",
  } as unknown as SupabaseClient;
};

const supabase: SupabaseClient =
  SUPABASE_URL && SUPABASE_KEY ? createClient(SUPABASE_URL, SUPABASE_KEY) : createRealtimeStub();

const useSupabase = (): SupabaseClient => supabase;

export default useSupabase;
