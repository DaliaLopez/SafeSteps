import { Ban, Construction, Footprints, TrendingDown, ArrowUpDown } from 'lucide-react';
import { Problem } from '../../../types/student.types';
import { Card } from '../../ui/Card';
import { OptionList, type ChoiceOption } from '../../ui/Choice';
import { SectionTitle } from '../../ui/Page';

interface Props {
    value: Problem;
    onChange: (val: Problem) => void;
}

const OPTIONS: ChoiceOption<Problem>[] = [
    { value: Problem.OBSTACLE, label: 'Obstáculo', icon: <Construction size={20} /> },
    { value: Problem.DAMAGED_STAIRS, label: 'Escaleras dañadas', icon: <Footprints size={20} /> },
    { value: Problem.SLIPPERY_RAMP, label: 'Rampa resbaladiza', icon: <TrendingDown size={20} /> },
    { value: Problem.BROKEN_ELEVATOR, label: 'Ascensor averiado', icon: <ArrowUpDown size={20} /> },
    { value: Problem.BLOCKED_PATH, label: 'Camino bloqueado', icon: <Ban size={20} /> },
];

export const ProblemTypeSelector = ({ value, onChange }: Props) => (
    <Card className="space-y-4">
        <SectionTitle>Tipo de problema</SectionTitle>
        <OptionList label="Tipo de problema" options={OPTIONS} value={value} onChange={onChange} />
    </Card>
);
