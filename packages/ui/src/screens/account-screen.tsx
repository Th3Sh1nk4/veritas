import { CircleCheck, CloudOff, Eye, EyeOff, LogOut, RefreshCw, TriangleAlert } from "lucide-react";
import { useId, useState, type FormEvent, type ReactNode } from "react";
import { Button } from "../components/button";
import { GlassCard } from "../components/card";
import { PageHeader } from "../components/page-header";
import { useAuth } from "../lib/auth";
import { cn } from "../lib/cn";

const MIN_PASSWORD = 10;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function Field({
  label,
  type = "text",
  autoComplete,
  value,
  onChange,
  hint,
}: {
  label: string;
  type?: "email" | "text";
  autoComplete: string;
  value: string;
  onChange: (v: string) => void;
  hint?: string;
}) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="font-semibold">
        {label}
      </label>
      <input
        id={id}
        type={type}
        autoComplete={autoComplete}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-describedby={hint ? `${id}-hint` : undefined}
        className="min-h-12 rounded-xl border border-border-strong bg-background-raised/80 px-4 text-lg"
        required
      />
      {hint && (
        <p id={`${id}-hint`} className="text-sm text-muted">
          {hint}
        </p>
      )}
    </div>
  );
}

function PasswordField({
  label,
  autoComplete,
  value,
  onChange,
  hint,
}: {
  label: string;
  autoComplete: "current-password" | "new-password";
  value: string;
  onChange: (v: string) => void;
  hint?: string;
}) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="font-semibold">
        {label}
      </label>
      <div className="flex gap-2">
        <input
          id={id}
          type={visible ? "text" : "password"}
          autoComplete={autoComplete}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-describedby={hint ? `${id}-hint` : undefined}
          className="min-h-12 w-full rounded-xl border border-border-strong bg-background-raised/80 px-4 text-lg"
          required
        />
        <Button variant="secondary" onClick={() => setVisible((v) => !v)} aria-pressed={visible} className="shrink-0">
          {visible ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
          {visible ? "Ocultar" : "Mostrar"}
        </Button>
      </div>
      {hint && (
        <p id={`${id}-hint`} className="text-sm text-muted">
          {hint}
        </p>
      )}
    </div>
  );
}

function Message({ tone, children }: { tone: "error" | "ok"; children: ReactNode }) {
  const Icon = tone === "error" ? TriangleAlert : CircleCheck;
  return (
    <p
      role={tone === "error" ? "alert" : "status"}
      className={cn("flex gap-2 font-semibold", tone === "error" ? "text-tone-negative" : "text-tone-positive")}
    >
      <Icon aria-hidden="true" className="mt-1 size-5 shrink-0" />
      <span>{children}</span>
    </p>
  );
}

type Mode = "entrar" | "crear" | "recuperar";

function SignedOut() {
  const { signIn, signUp, requestPasswordReset } = useAuth();
  const [mode, setMode] = useState<Mode>("entrar");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setDone(null);
    if (!EMAIL_RE.test(email.trim())) return setError("Escribe un correo electrónico válido, por ejemplo nombre@correo.es.");
    if (mode === "crear" && password.length < MIN_PASSWORD)
      return setError(`La contraseña debe tener al menos ${MIN_PASSWORD} caracteres.`);
    if (mode === "entrar" && !password) return setError("Escribe tu contraseña.");
    setBusy(true);
    try {
      if (mode === "entrar") {
        const r = await signIn(email, password);
        if (r.error) setError(r.error);
      } else if (mode === "crear") {
        const r = await signUp(email, password);
        if (r.error) setError(r.error);
        else if (r.needsConfirmation)
          setDone("Te hemos enviado un correo. Abre el enlace que contiene para confirmar tu cuenta y después vuelve aquí para entrar.");
      } else {
        const r = await requestPasswordReset(email);
        if (r.error) setError(r.error);
        else setDone("Si existe una cuenta con ese correo, recibirás un enlace para crear una contraseña nueva.");
      }
    } finally {
      setBusy(false);
    }
  }

  const titles: Record<Mode, string> = { entrar: "Entrar", crear: "Crear una cuenta", recuperar: "Recuperar la contraseña" };

  return (
    <GlassCard className="max-w-xl">
      <div role="group" aria-label="Opciones de acceso" className="mb-6 flex flex-wrap gap-2">
        {(["entrar", "crear"] as const).map((m) => (
          <Button
            key={m}
            aria-pressed={mode === m}
            variant={mode === m ? "primary" : "ghost"}
            onClick={() => {
              setMode(m);
              setError(null);
              setDone(null);
            }}
          >
            {m === "entrar" ? "Ya tengo cuenta" : "Soy nuevo"}
          </Button>
        ))}
      </div>
      <form onSubmit={submit} noValidate className="flex flex-col gap-5" aria-labelledby="account-form-title">
        <h2 id="account-form-title" className="text-2xl font-semibold">
          {titles[mode]}
        </h2>
        <Field label="Correo electrónico" type="email" autoComplete="email" value={email} onChange={setEmail} />
        {mode !== "recuperar" && (
          <PasswordField
            label="Contraseña"
            autoComplete={mode === "crear" ? "new-password" : "current-password"}
            value={password}
            onChange={setPassword}
            {...(mode === "crear" ? { hint: `Al menos ${MIN_PASSWORD} caracteres. Una frase fácil de recordar funciona bien.` } : {})}
          />
        )}
        {error && <Message tone="error">{error}</Message>}
        {done && <Message tone="ok">{done}</Message>}
        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" size="lg" disabled={busy}>
            {busy ? "Un momento…" : mode === "entrar" ? "Entrar" : mode === "crear" ? "Crear cuenta" : "Enviar enlace"}
          </Button>
          {mode === "entrar" && (
            <Button variant="ghost" onClick={() => setMode("recuperar")}>
              He olvidado mi contraseña
            </Button>
          )}
          {mode === "recuperar" && (
            <Button variant="ghost" onClick={() => setMode("entrar")}>
              Volver
            </Button>
          )}
        </div>
      </form>
    </GlassCard>
  );
}

function Recovery() {
  const { updatePassword } = useAuth();
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  return (
    <GlassCard className="max-w-xl">
      <form
        noValidate
        className="flex flex-col gap-5"
        onSubmit={async (e) => {
          e.preventDefault();
          if (password.length < MIN_PASSWORD) return setError(`La contraseña debe tener al menos ${MIN_PASSWORD} caracteres.`);
          setBusy(true);
          const r = await updatePassword(password);
          setBusy(false);
          setError(r.error);
        }}
      >
        <h2 className="text-2xl font-semibold">Crea una contraseña nueva</h2>
        <PasswordField label="Contraseña nueva" autoComplete="new-password" value={password} onChange={setPassword} />
        {error && <Message tone="error">{error}</Message>}
        <Button type="submit" size="lg" disabled={busy} className="self-start">
          Guardar contraseña
        </Button>
      </form>
    </GlassCard>
  );
}

function SignedIn() {
  const { user, signOut, syncStatus } = useAuth();
  const sync: Record<typeof syncStatus, { icon: typeof CircleCheck; text: string }> = {
    idle: { icon: RefreshCw, text: "Preparando la sincronización…" },
    syncing: { icon: RefreshCw, text: "Sincronizando tus ajustes…" },
    synced: { icon: CircleCheck, text: "Tus ajustes están guardados en tu cuenta y se aplicarán en tus otros dispositivos." },
    error: { icon: TriangleAlert, text: "No se han podido sincronizar tus ajustes. Se siguen guardando en este dispositivo." },
  };
  const Icon = sync[syncStatus].icon;
  return (
    <GlassCard className="flex max-w-xl flex-col gap-5">
      <div>
        <p className="text-muted">Has entrado como</p>
        <p className="text-xl font-semibold break-all">{user?.email}</p>
      </div>
      <p role="status" className={cn("flex gap-2", syncStatus === "error" && "font-semibold text-tone-negative")}>
        <Icon aria-hidden="true" className="mt-1 size-5 shrink-0" />
        {sync[syncStatus].text}
      </p>
      <Button variant="secondary" onClick={() => void signOut()} className="self-start">
        <LogOut aria-hidden="true" />
        Cerrar sesión
      </Button>
    </GlassCard>
  );
}

export function AccountScreen() {
  const { status, configError } = useAuth();
  return (
    <div className="flex flex-col gap-6">
      <PageHeader sectionId="cuenta" />
      {status === "disabled" && (
        <GlassCard className="flex max-w-xl gap-3">
          <CloudOff aria-hidden="true" className="mt-1 size-6 shrink-0" />
          <div>
            <h2 className="text-xl font-semibold">Las cuentas aún no están activadas</h2>
            <p className="mt-2">
              Puedes usar VERITAS sin cuenta. Tus ajustes se guardan en este dispositivo.
            </p>
          </div>
        </GlassCard>
      )}
      {status === "misconfigured" && (
        <GlassCard className="max-w-xl">
          <Message tone="error">Error de configuración: {configError}</Message>
        </GlassCard>
      )}
      {status === "loading" && (
        <GlassCard className="max-w-xl" aria-busy="true">
          <p>Comprobando tu sesión…</p>
        </GlassCard>
      )}
      {status === "signed-out" && <SignedOut />}
      {status === "recovery" && <Recovery />}
      {status === "signed-in" && <SignedIn />}
      <p className="max-w-xl text-sm text-muted">
        Solo guardamos tu correo y tus ajustes. No guardamos tu ideología ni elaboramos perfiles a partir de lo que consultas.
      </p>
    </div>
  );
}
