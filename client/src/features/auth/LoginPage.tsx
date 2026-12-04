import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { getRedirectPathForRole } from "../../routes/routes";
import { AuthLayout } from "../../components/ui/AuthLayout";
import { PasswordField, TextField } from "../../components/ui/Field";
import { Button } from "../../components/ui/Button";
import { InlineAlert } from "../../components/ui/Feedback";
import { getErrorMessage } from "../../utils/errors";
import { isAxiosError } from "axios";

const LoginPage = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.SyntheticEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const user = await login(email.trim(), password);
      navigate(getRedirectPathForRole(user.role));
    } catch (err) {
      setError(
        isAxiosError(err) && err.response?.status === 401
          ? "Correo o contraseña incorrectos"
          : getErrorMessage(err, "No se pudo iniciar sesión")
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Iniciar sesión"
      subtitle="Qué bueno verte de nuevo"
      footer={
        <>
          ¿No tienes cuenta?{" "}
          <Link to="/register" className="font-bold text-brand-500 hover:underline">
            Crear cuenta
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && <InlineAlert>{error}</InlineAlert>}

        <TextField
          label="Correo electrónico"
          type="email"
          autoComplete="email"
          placeholder="tu@email.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />

        <PasswordField
          label="Contraseña"
          autoComplete="current-password"
          placeholder="••••••••"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />

        <Button type="submit" size="lg" fullWidth loading={loading} className="mt-2">
          {loading ? "Ingresando…" : "Iniciar sesión"}
        </Button>
      </form>
    </AuthLayout>
  );
};

export default LoginPage;
