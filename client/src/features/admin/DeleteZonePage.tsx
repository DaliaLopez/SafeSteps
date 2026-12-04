import { useState } from "react";
import { MapPinOff } from "lucide-react";
import LocationCard from "../../components/admin/ZoneCard";
import { useLocationsContext } from "../../providers/LocationsProvider";
import { useFeedback } from "../../hooks/useFeedback";
import { getErrorMessage } from "../../utils/errors";
import { Page, PageContent, PageHeader } from "../../components/ui/Page";
import { EmptyState, LoadingCards } from "../../components/ui/Feedback";

export default function DeleteZonePage() {
  const { locations, loading, deleteLocation } = useLocationsContext();
  const { toast, confirm } = useFeedback();
  const [deleting, setDeleting] = useState<string | null>(null);
  const [leaving, setLeaving] = useState<string | null>(null);

  const handleDelete = async (id: string, name: string) => {
    const ok = await confirm({
      title: `¿Eliminar "${name}"?`,
      message: "La zona dejará de aparecer en el mapa y en los avisos de lugares.",
      confirmLabel: "Eliminar",
      tone: "danger",
    });
    if (!ok) return;

    setDeleting(id);
    try {
      setLeaving(id);
      await new Promise((resolve) => window.setTimeout(resolve, 280));
      await deleteLocation(id);
      toast("Zona eliminada correctamente");
    } catch (error) {
      console.error(error);
      toast(getErrorMessage(error, "Error al eliminar la zona"), "error");
    } finally {
      setDeleting(null);
      setLeaving(null);
    }
  };

  return (
    <Page>
      <PageHeader
        className="lg:max-w-5xl"
        title="Eliminar zonas"
        subtitle={loading ? "Gestiona las zonas del mapa" : `${locations.length} zonas registradas`}
        backTo="/admin/dashboard"
      />
      <PageContent className="lg:max-w-5xl">
        {loading ? (
          <LoadingCards label="Cargando zonas…" />
        ) : locations.length === 0 ? (
          <EmptyState icon={<MapPinOff size={44} strokeWidth={1.5} />} title="No hay zonas" description="No hay zonas activas registradas en el sistema." />
        ) : (
          <div className="grid gap-4 stagger lg:grid-cols-2 lg:items-start">
            {locations.map((location) => (
              <LocationCard
                key={location.id}
                location={location}
                deleting={deleting === location.id}
                leaving={leaving === location.id}
                onDelete={() => handleDelete(location.id, location.name)}
              />
            ))}
          </div>
        )}
      </PageContent>
    </Page>
  );
}
