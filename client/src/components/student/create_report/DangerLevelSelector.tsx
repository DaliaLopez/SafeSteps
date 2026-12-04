import { DangerLevel } from '../../../types/student.types';
import { Card } from '../../ui/Card';
import { OptionList, type ChoiceOption } from '../../ui/Choice';
import { SectionTitle } from '../../ui/Page';

interface Props {
    value: DangerLevel;
    onChange: (val: DangerLevel) => void;
}

const LEVELS: ChoiceOption<DangerLevel>[] = [
    { value: DangerLevel.HIGH, label: 'Alto', description: 'Puede causar una caída o lesión.', accentClass: 'bg-red-500' },
    { value: DangerLevel.MEDIUM, label: 'Medio', description: 'Dificulta el paso.', accentClass: 'bg-orange-500' },
    { value: DangerLevel.LOW, label: 'Bajo', description: 'Molestia menor.', accentClass: 'bg-amber-400' },
];

export const DangerLevelSelector = ({ value, onChange }: Props) => (
    <Card className="space-y-4">
        <SectionTitle>Nivel de riesgo</SectionTitle>
        <OptionList label="Nivel de riesgo" options={LEVELS} value={value} onChange={onChange} />
    </Card>
);
