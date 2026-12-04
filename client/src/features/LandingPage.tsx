import { Link } from "react-router-dom";
import { MapPinned, ShieldCheck, Volume2 } from "lucide-react";
import logo from "../assets/LogoBlanco.png";

const FEATURES = [
  { icon: ShieldCheck, label: "Reportes verificados" },
  { icon: Volume2, label: "Alertas por voz" },
  { icon: MapPinned, label: "GPS en tiempo real" },
];

export default function LandingPage() {
  return (
    <div className="relative flex min-h-dvh w-full items-center justify-center overflow-hidden bg-linear-to-b from-brand-500 via-brand-400 to-surface bg-size-[100%_200%] px-6 animate-gradient">
      <div className="pointer-events-none absolute -top-24 -left-20 size-72 rounded-full bg-white/15 blur-3xl animate-float" aria-hidden="true" />
      <div className="pointer-events-none absolute bottom-10 -right-24 size-80 rounded-full bg-brand-200/40 blur-3xl animate-float [animation-delay:-3s]" aria-hidden="true" />

      <main className="relative w-full max-w-sm text-center">
        <div className="mb-10">
          <div className="relative mx-auto mb-5 size-32">
            <span className="absolute inset-0 rounded-full bg-white/20 animate-ring" aria-hidden="true" />
            <img src={logo} alt="" className="relative size-full object-contain animate-pop" />
          </div>

          <h1 className="text-5xl font-light tracking-tight text-white animate-fade-up">
            Safe<span className="font-extrabold">Steps</span>
          </h1>
          <p className="mx-auto mt-3 max-w-xs text-base text-white/90 animate-fade-up [animation-delay:120ms]">
            Camina el campus con confianza. Alertas de obstáculos cuando más las necesitas.
          </p>
        </div>

        <ul className="mb-10 flex justify-center gap-2 stagger" aria-label="Características">
          {FEATURES.map(({ icon: Icon, label }) => (
            <li key={label} className="flex flex-col items-center gap-1.5 rounded-2xl bg-white/15 px-3 py-3 text-[11px] font-semibold text-white backdrop-blur-sm">
              <Icon size={20} aria-hidden="true" />
              {label}
            </li>
          ))}
        </ul>

        <div className="flex flex-col gap-3 animate-fade-up [animation-delay:250ms]">
          <Link
            to="/login"
            className="flex h-14 w-full items-center justify-center rounded-3xl bg-white text-base font-bold text-brand-600 shadow-lift transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.97]"
          >
            Iniciar sesión
          </Link>
          <Link
            to="/register"
            className="flex h-14 w-full items-center justify-center rounded-3xl border-2 border-white/70 text-base font-bold text-white transition-all duration-200 hover:-translate-y-0.5 hover:bg-white/10 active:scale-[0.97]"
          >
            Crear cuenta
          </Link>
        </div>
      </main>
    </div>
  );
}
