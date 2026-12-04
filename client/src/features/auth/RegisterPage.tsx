import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Accessibility, GraduationCap } from "lucide-react";
import { registerService } from "../../services/auth.service";
import { getErrorMessage } from "../../utils/errors";
import { AuthLayout } from "../../components/ui/AuthLayout";
import { PasswordField, TextField } from "../../components/ui/Field";
import { Button } from "../../components/ui/Button";
import { OptionList, type ChoiceOption } from "../../components/ui/Choice";
import { InlineAlert } from "../../components/ui/Feedback";
import { useFeedback } from "../../hooks/useFeedback";
import type { SignupRole } from "../../types/auth.types";

// Solo estudiantes y personas con discapacidad pueden crear cuenta.
// Los administradores se asignan directamente en la base de datos.
const ROLE_OPTIONS: ChoiceOption<SignupRole>[] = [
  {
    value: "student",
    label: "Estudiante",
    description: "Reporta obstáculos que encuentres en el campus.",
    icon: <GraduationCap size={20} />,
  },
  {
    value: "accessibility",
    label: "Persona con discapacidad",
    description: "Recibe alertas por voz al acercarte a un obstáculo.",
    icon: <Accessibility size={20} />,
  },
];

export default function RegisterPage() {
  const navigate = useNavigate();
  const { toast } = useFeedback();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [role, setRole] = useState<SignupRole>("student");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const mismatch = confirm.length > 0 && password !== confirm;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password !== confirm) {
      setError("Las contraseñas no coinciden");
      return;
    }
    setLoading(true);
    try {
      await registerService({ name: name.trim(), email: email.trim(), password, role });
      toast("Cuenta creada. Ya puedes iniciar sesión.");
      navigate("/login");
    } catch (err) {
      setError(getErrorMessage(err, "Error al registrarse"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Crear cuenta"
      subtitle="Únete a la comunidad SafeSteps"
      footer={
        <>
          ¿Ya tienes cuenta?{" "}
          <Link to="/login" className="font-bold text-brand-500 hover:underline">
            Inicia sesión
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && <InlineAlert>{error}</InlineAlert>}

        <TextField
          label="Nombre completo"
          autoComplete="name"
          placeholder="Tu nombre"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />

        <TextField
          label="Correo electrónico"
          type="email"
          autoComplete="email"
          placeholder="ejemplo@correo.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />

        <PasswordField
          label="Contraseña"
          autoComplete="new-password"
          placeholder="Mínimo 6 caracteres"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          minLength={6}
        />

        <PasswordField
          label="Confirmar contraseña"
          autoComplete="new-password"
          placeholder="Repite la contraseña"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          error={mismatch ? "Las contraseñas no coinciden" : null}
          required
        />

        <fieldset className="space-y-2">
          <legend className="mb-2 ml-1 text-sm font-semibold text-ink-soft">¿Cómo usarás SafeSteps?</legend>
          <OptionList label="Tipo de cuenta" options={ROLE_OPTIONS} value={role} onChange={setRole} />
        </fieldset>

        <Button type="submit" size="lg" fullWidth loading={loading} disabled={mismatch} className="mt-2">
          {loading ? "Creando cuenta…" : "Crear cuenta"}
        </Button>
      </form>
    </AuthLayout>
  );
}
