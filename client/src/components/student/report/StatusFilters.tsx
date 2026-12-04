import { ReportStatus } from '../../../types/student.types';
import { SegmentedControl } from '../../ui/Choice';

interface StatusFiltersProps {
    activeTab: ReportStatus;
    onTabChange: (status: ReportStatus) => void;
}

const TABS = [
    { label: 'Pendientes', value: ReportStatus.PENDING },
    { label: 'Aprobados', value: ReportStatus.APPROVED },
    { label: 'Rechazados', value: ReportStatus.REJECTED },
];

export const StatusFilters = ({ activeTab, onTabChange }: StatusFiltersProps) => (
    <SegmentedControl label="Filtrar por estado" options={TABS} value={activeTab} onChange={onTabChange} />
);
