import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import useSupabase from "../hooks/useSupabase";
import { useAuth } from "../context/AuthContext";
import {
  getLocationsService,
  deleteLocationService,
  type Location,
} from "../services/locations.service";

interface LocationsContextType {
  locations: Location[];
  loading: boolean;
  refresh: () => Promise<void>;
  deleteLocation: (id: string) => Promise<void>;
}

const LocationsContext = createContext<LocationsContextType | undefined>(undefined);

export const LocationsProvider = ({ children }: { children: ReactNode }) => {
  const [locations, setLocations] = useState<Location[]>([]);
  const [loading, setLoading] = useState(true);
  const supabase = useSupabase();
  const { token } = useAuth();

  const refresh = useCallback(
    () =>
      getLocationsService()
        .then(setLocations)
        .catch((err) => console.error("Error al cargar las zonas:", err))
        .finally(() => setLoading(false)),
    []
  );

  useEffect(() => {
    // Las zonas requieren sesión: se cargan al iniciar sesión y se limpian al cerrarla
    if (!token) return;

    refresh();

    const channel = supabase
      .channel("realtime-locations-changes")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "locations" },
        () => {
          refresh();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [supabase, token, refresh]);

  const deleteLocation = async (id: string) => {
    await deleteLocationService(id);
    setLocations((prev) => prev.filter((loc) => loc.id !== id));
  };

  return (
    <LocationsContext.Provider
      value={{
        // Sin sesión no hay zonas (las de la sesión anterior no se muestran)
        locations: token ? locations : [],
        loading: token ? loading : false,
        refresh,
        deleteLocation,
      }}
    >
      {children}
    </LocationsContext.Provider>
  );
};

// eslint-disable-next-line react-refresh/only-export-components
export const useLocationsContext = () => {
  const context = useContext(LocationsContext);
  if (context === undefined) {
    throw new Error("useLocationsContext debe ser usado dentro de un LocationsProvider");
  }
  return context;
};
