import { Accessibility, ArrowUpDown, Bath, Building2, Footprints, Route, UtensilsCrossed } from "lucide-react";
import { LocationType } from "../../types/accessibility.types";
import { ZONE_LABELS } from "../../utils/zones";
import { OptionList, type ChoiceOption } from "../ui/Choice";
import { SectionTitle } from "../ui/Page";

interface LocationTypeSelectorProps {
  selectedType: LocationType | null;
  onSelect: (type: LocationType) => void;
}

const ICONS: Record<LocationType, React.ReactNode> = {
  [LocationType.BUILDING]: <Building2 size={28} />,
  [LocationType.RAMP]: <Accessibility size={28} />,
  [LocationType.STAIRS]: <Footprints size={28} />,
  [LocationType.BATHROOM]: <Bath size={28} />,
  [LocationType.CAFETERIA]: <UtensilsCrossed size={28} />,
  [LocationType.ELEVATOR]: <ArrowUpDown size={28} />,
  [LocationType.WALKWAY]: <Route size={28} />,
};

const OPTIONS: ChoiceOption<LocationType>[] = Object.values(LocationType).map((value) => ({
  value,
  label: ZONE_LABELS[value] ?? value,
  icon: ICONS[value],
}));

export default function LocationTypeSelector({ selectedType, onSelect }: LocationTypeSelectorProps) {
  return (
    <section className="space-y-3">
      <SectionTitle>Tipo de zona</SectionTitle>
      <OptionList label="Tipo de zona" options={OPTIONS} value={selectedType} onChange={onSelect} columns={2} />
    </section>
  );
}
