import { useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { CheckCircle2, MapPinPlus } from "lucide-react";
import { MapContainer, TileLayer, Polygon, Popup } from "react-leaflet";
import { DrawingOverlay, type LatLng } from "../../components/map/DrawingOverlay";
import { UserLocationLayer } from "../../components/map/UserLocationLayer";
import LocationTypeSelector from "../../components/admin/LocationTypeSelector";
import { DescriptionInput } from "../../components/student/create_report/DescriptionInput";
import { createLocationService } from "../../services/locations.service";
import { useLocationsContext } from "../../providers/LocationsProvider";
import { LocationType } from "../../types/accessibility.types";
import { zoneToLatLngs, ZONE_LABELS } from "../../utils/zones";
import { getErrorMessage } from "../../utils/errors";
import { CAMPUS_CENTER } from "../../utils/campus";
import { useFeedback } from "../../hooks/useFeedback";
import { Page, PageContent, PageHeader } from "../../components/ui/Page";
import { Card } from "../../components/ui/Card";
import { TextField } from "../../components/ui/Field";
import { Button } from "../../components/ui/Button";
import { InlineAlert } from "../../components/ui/Feedback";

/** WKT con coordenadas en orden (lng lat) y el anillo cerrado. */
const toWKT = (points: LatLng[]) => {
  const ring = [...points, points[0]];
  return `POLYGON((${ring.map((p) => `${p.lng} ${p.lat}`).join(", ")}))`;
};

export default function AddZonePage() {
  const navigate = useNavigate();
  const { locations, refresh } = useLocationsContext();
  const { toast } = useFeedback();

  const [zoneName, setZoneName] = useState("");
  const [description, setDescription] = useState("");
  const [selectedType, setSelectedType] = useState<LocationType | null>(null);
  const [boundaryPoints, setBoundaryPoints] = useState<LatLng[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showMapSuccessNotice, setShowMapSuccessNotice] = useState(false);
  const formSectionRef = useRef<HTMLDivElement>(null);

  const handleSaveZone = async () => {
    setError(null);
    if (!zoneName.trim()) return setError("Ingresa el nombre de la zona.");
    if (!selectedType) return setError("Selecciona un tipo de zona.");
    if (boundaryPoints.length < 3) return setError("Dibuja en el mapa un polígono de al menos 3 puntos.");

    setIsSaving(true);
    try {
      await createLocationService({
        name: zoneName.trim(),
        boundary: toWKT(boundaryPoints),
        type: selectedType,
        description: description.trim() || undefined,
      });
      await refresh();

      toast("¡Zona creada con éxito!");
      navigate("/admin/dashboard");
    } catch (err) {
      console.error(err);
      setError(getErrorMessage(err, "Error al guardar la zona en el servidor."));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Page>
      <PageHeader className="lg:max-w-6xl" title="Agregar zona" subtitle="Dibuja el área en el mapa" />

      <PageContent className="lg:grid lg:max-w-6xl lg:grid-cols-[minmax(0,1fr)_400px] lg:items-start lg:gap-6 lg:space-y-0">
        <Card padded={false} className="overflow-hidden p-3 lg:sticky lg:top-6">
          <div className="relative h-96 w-full overflow-hidden rounded-[22px] md:h-[28rem] lg:h-[calc(100dvh-13rem)]">
            <MapContainer
              center={CAMPUS_CENTER}
              zoom={18}
              maxZoom={20}
              style={{ height: "100%", width: "100%" }}
            >
              <TileLayer
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                maxNativeZoom={19}
                maxZoom={20}
              />

              {/* Zonas existentes con su forma real (antes se dibujaban cuadrados falsos) */}
              {locations.map((zone) => {
                const rings = zoneToLatLngs(zone);
                if (rings.length === 0) return null;
                return (
                  <Polygon
                    key={zone.id}
                    positions={rings}
                    pathOptions={{
                      color: "#9CA3AF",
                      fillColor: "#6B7280",
                      fillOpacity: 0.15,
                      weight: 1.5,
                      dashArray: "3, 5",
                    }}
                  >
                    <Popup>
                      <div className="p-1 text-xs">
                        <p className="font-bold text-ink">{zone.name}</p>
                        <p className="text-[11px] text-muted">{ZONE_LABELS[zone.type] ?? zone.type}</p>
                      </div>
                    </Popup>
                  </Polygon>
                );
              })}

              <UserLocationLayer followMode="off" />

              <DrawingOverlay
                onSave={(points) => {
                  setBoundaryPoints(points);
                  setShowMapSuccessNotice(true);
                  setError(null);
                  setTimeout(() => {
                    formSectionRef.current?.scrollIntoView({ behavior: "smooth" });
                  }, 150);
                }}
                onCancel={() => {
                  setBoundaryPoints([]);
                  setShowMapSuccessNotice(false);
                }}
              />

              {boundaryPoints.length >= 3 && (
                <Polygon
                  positions={boundaryPoints}
                  interactive={false}
                  pathOptions={{ color: "#16A34A", fillColor: "#16A34A", fillOpacity: 0.2, weight: 3 }}
                />
              )}
            </MapContainer>
          </div>
          <p className="mt-3 px-2 pb-1 text-xs text-muted">
            Consejo: acerca el mapa al máximo y marca las esquinas en orden (en el sentido de las agujas del reloj o al revés).
          </p>
        </Card>

        <div className="space-y-6">
        {showMapSuccessNotice && (
          <InlineAlert tone="success" title={`¡Zona delimitada! (${boundaryPoints.length} puntos)`}>
            Completa el nombre y el tipo de zona para registrarla.
          </InlineAlert>
        )}

        <div ref={formSectionRef} className="scroll-mt-6 space-y-6">
          <Card>
            <TextField
              id="zone-name"
              label="Nombre de la zona"
              placeholder="Ej: Bloque B, primer piso"
              value={zoneName}
              onChange={(e) => setZoneName(e.target.value)}
            />
          </Card>

          <LocationTypeSelector
            selectedType={selectedType}
            onSelect={setSelectedType}
          />

          <DescriptionInput
            value={description}
            onChange={setDescription}
            placeholder="Detalles útiles del lugar (opcional)…"
          />
        </div>

        {error && <InlineAlert>{error}</InlineAlert>}

        <Button
          size="lg"
          fullWidth
          loading={isSaving}
          disabled={boundaryPoints.length < 3}
          icon={boundaryPoints.length >= 3 ? <CheckCircle2 size={20} /> : <MapPinPlus size={20} />}
          onClick={handleSaveZone}
        >
          {isSaving ? "Guardando zona…" : boundaryPoints.length < 3 ? "Primero dibuja la zona en el mapa" : "Registrar zona"}
        </Button>
        </div>
      </PageContent>
    </Page>
  );
}
