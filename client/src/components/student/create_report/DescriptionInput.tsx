import { Card } from '../../ui/Card';
import { TextAreaField } from '../../ui/Field';

interface Props {
    value: string;
    onChange: (val: string) => void;
    label?: string;
    placeholder?: string;
}

const MAX = 300;

export const DescriptionInput = ({ value, onChange, label = 'Descripción', placeholder = 'Describe el problema que encontraste…' }: Props) => (
    <Card>
        <TextAreaField
            label={label}
            placeholder={placeholder}
            value={value}
            maxLength={MAX}
            hint={`${value.length}/${MAX}`}
            onChange={(e) => onChange(e.target.value)}
        />
    </Card>
);
