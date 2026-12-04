import { useNavigate } from 'react-router-dom';
import { FileText, TriangleAlert, UserRound } from 'lucide-react';
import { BottomNav, NavAction } from '../ui/BottomNav';

export default function NavbarStudent() {
    const navigate = useNavigate();
    return (
        <BottomNav label="Acciones de estudiante">
            <NavAction label="Reportar un problema" icon={<TriangleAlert size={20} />} onClick={() => navigate('/student/reports/create')} />
            <div className="grid grid-cols-2 gap-2">
                <NavAction label="Mis reportes" icon={<FileText size={18} />} variant="secondary" onClick={() => navigate('/student/reports')} />
                <NavAction label="Perfil" icon={<UserRound size={18} />} variant="soft" onClick={() => navigate('/student/profile')} />
            </div>
        </BottomNav>
    );
}
