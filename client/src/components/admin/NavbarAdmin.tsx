import { useNavigate } from "react-router-dom";
import { Plus, Trash2, ClipboardList, BellRing, UserRound } from "lucide-react";
import { BottomNav, NavAction } from "../ui/BottomNav";

export default function NavbarAdmin() {
  const navigate = useNavigate();

  return (
    <BottomNav
      label="Acciones de administración"
      more={
        <>
          <NavAction label="Reportes pendientes" icon={<ClipboardList size={20} />} variant="secondary" onClick={() => navigate("/admin/reports")} />
          <NavAction label="Alertas activas" icon={<BellRing size={20} />} variant="secondary" onClick={() => navigate("/admin/alerts")} />
          <NavAction label="Ver perfil" icon={<UserRound size={20} />} variant="soft" onClick={() => navigate("/admin/profile")} />
        </>
      }
    >
      <div className="grid grid-cols-2 gap-2">
        <NavAction label="Agregar zona" icon={<Plus size={20} />} onClick={() => navigate("/admin/add-zone")} />
        <NavAction label="Eliminar zona" icon={<Trash2 size={20} />} onClick={() => navigate("/admin/delete-zone")} />
      </div>
    </BottomNav>
  );
}
