import { BRAND, MANIFESTO, SECTIONS, VERDICTS, type SectionId } from "@veritas/shared";
import { createInvestigation, InvestigationError } from "@veritas/api-client";
import { detectVerificationInput, VerificationInputSchema, type VerificationInput } from "@veritas/validation";
import { ArrowRight, Paperclip, SearchCheck, ShieldCheck, Type } from "lucide-react";
import { useState } from "react";
import { Button, ButtonLink } from "../components/button";
import { GlassCard } from "../components/card";
import { FilePicker, type ValidFile } from "../components/file-picker";
import { ImageTextReader } from "../components/image-text-reader";
import { createTesseractRecognizer, OCR_MIME, type Recognizer } from "../lib/ocr";
import { cn } from "../lib/cn";
import { LogoMark } from "../components/logo";
import { PageHeader } from "../components/page-header";
import { DailyReflection } from "../components/daily-reflection";
import { PlannedFeature } from "../components/planned-feature";
import { PreferencesPanel } from "../components/preferences-panel";
import { SearchBox } from "../components/search-box";
import { VerdictBadge } from "../components/verdict-badge";
import { SECTION_ICONS } from "../lib/icons";
import { useAuth } from "../lib/auth";
import { useNavigation } from "../lib/navigation-context";
import { investigationHref, MyInvestigations } from "./investigation-screen";
import { SECTION_PLANS } from "./section-plans";

export function verifyHref(raw: string): string {
  return `${SECTIONS.verificar.path}?q=${encodeURIComponent(raw.trim())}`;
}

function SectionCard({ id }: { id: SectionId }) {
  const { Link } = useNavigation();
  const section = SECTIONS[id];
  const Icon = SECTION_ICONS[section.icon];
  return (
    <Link
      href={section.path}
      className="glass group flex h-full flex-col gap-3 rounded-2xl p-5 text-foreground no-underline transition-[box-shadow,transform] duration-300 hover:-translate-y-0.5 hover:shadow-raised"
    >
      <span className="inline-flex size-11 items-center justify-center rounded-xl bg-primary text-primary-foreground">
        <Icon aria-hidden="true" className="size-5" />
      </span>
      <span className="font-serif text-xl font-semibold">{section.label}</span>
      <span className="text-muted">{section.description}</span>
      <span className="mt-auto inline-flex items-center gap-1 font-semibold underline-offset-4 group-hover:underline">
        Entrar <ArrowRight aria-hidden="true" className="size-4 transition-transform group-hover:translate-x-0.5" />
      </span>
    </Link>
  );
}

export function HomeScreen() {
  const { navigate } = useNavigation();
  return (
    <div className="flex flex-col gap-12">
      <section aria-labelledby="hero-title" className="animate-rise flex flex-col items-center pt-4 text-center sm:pt-10">
        <LogoMark className="mb-5 size-16" />
        <h1 id="hero-title" className="text-4xl font-semibold tracking-[0.14em] sm:text-6xl">
          {BRAND.name}
        </h1>
        <p className="mt-4 font-serif text-2xl sm:text-3xl">{BRAND.motto}</p>
        <p className="mt-2 text-lg text-muted">{BRAND.secondaryMotto}</p>
        <SearchBox className="mt-10 max-w-3xl text-left" onSubmit={(_, raw) => navigate(verifyHref(raw))} />
        <div className="mt-2 flex flex-wrap justify-center gap-3">
          <ButtonLink href={`${SECTIONS.verificar.path}?modo=archivo`} variant="secondary">
            <Paperclip aria-hidden="true" />
            Verificar una imagen, documento o vídeo
          </ButtonLink>
          <ButtonLink href={SECTIONS.acerca.path} variant="ghost">
            Cómo trabajamos
          </ButtonLink>
        </div>
      </section>

      <section aria-label="Actualidad y reflexión" className="grid gap-6 lg:grid-cols-[3fr_2fr]">
        <PlannedFeature
          title="Comparación de coberturas"
          phase={6}
          items={["Cómo cuentan varios medios una misma noticia, con enlace al original", "Solo con los medios que lo autoricen"]}
        />
        <DailyReflection />
      </section>

      <section aria-labelledby="explora-title">
        <h2 id="explora-title" className="mb-5 text-2xl font-semibold">
          Explora
        </h2>
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {(["auditoria", "legislacion", "historia", "pensamiento-critico", "actualidad", "biblioteca"] as const).map((id) => (
            <li key={id}>
              <SectionCard id={id} />
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

export type VerifyMode = "texto" | "archivo";

const defaultRecognizer = createTesseractRecognizer();

export function VerifyScreen({
  query = "",
  mode: initialMode = "texto",
  recognize = defaultRecognizer,
}: {
  query?: string;
  mode?: VerifyMode;
  /** Lector de texto en imágenes; se puede sustituir en las pruebas. */
  recognize?: Recognizer;
}) {
  const { navigate } = useNavigation();
  const [mode, setMode] = useState<VerifyMode>(query.trim() ? "texto" : initialMode);
  const [file, setFile] = useState<ValidFile | null>(null);
  const [fileSubmitted, setFileSubmitted] = useState(false);
  const trimmed = query.trim();
  const parsed = trimmed ? VerificationInputSchema.safeParse(detectVerificationInput(trimmed)) : null;
  const { status: authStatus, client, user } = useAuth();
  const [submit, setSubmit] = useState<SubmitState>({ kind: "idle" });

  async function startVerification(input: VerificationInput) {
    if (authStatus === "disabled" || authStatus === "misconfigured") return setSubmit({ kind: "unavailable" });
    if (!client || !user) return setSubmit({ kind: "needs-account" });
    setSubmit({ kind: "sending" });
    try {
      const id = await createInvestigation(client, user.id, input);
      navigate(investigationHref(id));
    } catch (e) {
      setSubmit({ kind: "error", message: e instanceof InvestigationError ? e.message : "No se ha podido enviar la verificación." });
    }
  }

  return (
    <div>
      <PageHeader sectionId="verificar" />

      <fieldset className="mb-6">
        <legend className="mb-3 text-lg font-semibold">¿Qué quieres verificar?</legend>
        <div className="glass inline-flex flex-wrap gap-1 rounded-2xl p-1">
          {(
            [
              ["texto", "Texto o enlace", Type],
              ["archivo", "Imagen, documento, audio o vídeo", Paperclip],
            ] as const
          ).map(([value, label, Icon]) => (
            <label
              key={value}
              className={cn(
                "inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl px-4 font-semibold transition-colors has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring",
                mode === value ? "bg-primary text-primary-foreground shadow-card" : "hover:bg-foreground/8",
              )}
            >
              <input
                type="radio"
                name="verify-mode"
                value={value}
                checked={mode === value}
                onChange={() => setMode(value)}
                className="sr-only"
              />
              <Icon aria-hidden="true" className="size-5" />
              {label}
            </label>
          ))}
        </div>
      </fieldset>

      {mode === "texto" ? (
        <SearchBox
          key={query}
          defaultValue={query}
          size="compact"
          label="Afirmación, noticia o enlace"
          onSubmit={(input) => void startVerification(input)}
        />
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (file) setFileSubmitted(true);
          }}
          className="flex flex-col gap-4"
        >
          <FilePicker
            value={file}
            onChange={(f) => {
              setFile(f);
              setFileSubmitted(false);
            }}
          />
          {file && (
            <Button type="submit" size="lg" className="self-start">
              <SearchCheck aria-hidden="true" />
              Verificar archivo
            </Button>
          )}
        </form>
      )}

      {mode === "archivo" && file && fileSubmitted && OCR_MIME.has(file.type.mime) && (
        <ImageTextReader
          key={`${file.file.name}-${file.file.size}-${file.file.lastModified}`}
          image={file.file}
          recognize={recognize}
          onVerify={(text) => navigate(verifyHref(text))}
        />
      )}
      {mode === "archivo" && file && fileSubmitted && !OCR_MIME.has(file.type.mime) && (
        <GlassCard className="mt-6" role="status">
          <h2 className="text-xl font-semibold">Archivo comprobado</h2>
          <p className="mt-2">
            {file.type.label} válido.{" "}
            {file.type.mime === "image/heic" ? (
              <>
                <strong>Todavía no se puede leer el texto de las fotos HEIC</strong> (el formato de los iPhone). Haz una captura de pantalla
                de la foto o guárdala como JPEG y vuelve a intentarlo.
              </>
            ) : (
              <>
                <strong>El análisis de este tipo de archivo aún no está activo.</strong> Por ahora VERITAS lee el texto de imágenes PNG,
                JPEG, WebP y GIF.
              </>
            )}{" "}
            El archivo no se ha subido ni guardado: sigue solo en tu dispositivo.
          </p>
        </GlassCard>
      )}

      {mode === "texto" && <VerifyStatus state={submit} hasQuery={!!parsed?.success} />}

      <HowItWorks />

      <MyInvestigations />

      <section aria-labelledby="clasificaciones-title" className="mt-10">
        <h2 id="clasificaciones-title" className="mb-2 text-2xl font-semibold">
          Qué significa cada clasificación
        </h2>
        <p className="mb-5 max-w-2xl text-muted">
          No todas las afirmaciones necesitan una etiqueta. Cuando no sea posible llegar a una conclusión, VERITAS lo dirá y explicará por
          qué.
        </p>
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {VERDICTS.map((v) => (
            <li key={v} className="glass rounded-2xl p-4">
              <VerdictBadge verdict={v} showExplanation />
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

export function SectionScreen({ sectionId }: { sectionId: SectionId }) {
  const plan = SECTION_PLANS[sectionId];
  return (
    <div>
      <PageHeader sectionId={sectionId} />
      {plan && <PlannedFeature title={plan.title} phase={SECTIONS[sectionId].availableInPhase} items={plan.items} />}
    </div>
  );
}

export function SettingsScreen() {
  return (
    <div>
      <PageHeader sectionId="ajustes" />
      <PreferencesPanel />
    </div>
  );
}

export function AboutScreen() {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader sectionId="acerca" />
      <GlassCard>
        <h2 className="text-2xl font-semibold">Manifiesto</h2>
        <ol className="mt-4 flex list-none flex-col gap-3">
          {MANIFESTO.map((line, i) => (
            <li key={line} className="flex gap-4">
              <span aria-hidden="true" className="w-6 shrink-0 text-right font-serif text-lg font-semibold text-muted">
                {i + 1}.
              </span>
              <span className="text-lg">{line}</span>
            </li>
          ))}
        </ol>
      </GlassCard>
      <GlassCard>
        <h2 className="text-2xl font-semibold">Imparcialidad en el procedimiento</h2>
        <p className="mt-3">
          VERITAS no favorece a ningún partido, gobierno ni movimiento. La imparcialidad está en el método, no en forzar conclusiones
          equilibradas: si una afirmación es falsa, se dice, venga de donde venga; si es verdadera, se reconoce.
        </p>
        <p className="mt-3">
          Las conclusiones se pueden cuestionar, y los errores se corrigen de forma visible: cada investigación conservará su historial de
          cambios.
        </p>
      </GlassCard>
    </div>
  );
}

export function DonationsScreen() {
  const principles = [
    "VERITAS es gratuita y no tiene publicidad.",
    "No se venden datos ni se comercializan perfiles de usuarios.",
    "Las donaciones nunca dan influencia editorial.",
    "Los ingresos y los gastos se publicarán en informes periódicos.",
  ];
  return (
    <div className="flex flex-col gap-6">
      <PageHeader sectionId="donaciones" />
      <GlassCard>
        <h2 className="flex items-center gap-2 text-2xl font-semibold">
          <ShieldCheck aria-hidden="true" className="size-6" /> Compromisos
        </h2>
        <ul className="mt-4 flex flex-col gap-2">
          {principles.map((p) => (
            <li key={p} className="flex gap-2">
              <span aria-hidden="true" className="mt-2.5 size-1.5 shrink-0 rounded-full bg-accent" />
              {p}
            </li>
          ))}
        </ul>
      </GlassCard>
      <PlannedFeature
        title="Financiación transparente"
        phase={SECTIONS.donaciones.availableInPhase}
        items={[
          "Donaciones puntuales y recurrentes",
          "Objetivos de financiación",
          "Costes de infraestructura, IA y mantenimiento",
          "Informes periódicos",
        ]}
      >
        <p>Los pagos no están activados. No se muestran cifras porque todavía no existen datos reales.</p>
      </PlannedFeature>
    </div>
  );
}

export function NotFoundScreen() {
  return (
    <GlassCard className="mx-auto mt-10 max-w-xl text-center">
      <h1 className="text-3xl font-semibold">Página no encontrada</h1>
      <p className="mt-3 text-muted">La dirección no existe o ha cambiado.</p>
      <ButtonLink href="/" className="mt-6">
        Volver al inicio
      </ButtonLink>
    </GlassCard>
  );
}

type SubmitState =
  { kind: "idle" } | { kind: "sending" } | { kind: "needs-account" } | { kind: "unavailable" } | { kind: "error"; message: string };

function VerifyStatus({ state, hasQuery }: { state: SubmitState; hasQuery: boolean }) {
  if (state.kind === "sending")
    return (
      <GlassCard className="mt-6" aria-busy="true">
        <p role="status">Enviando la verificación…</p>
      </GlassCard>
    );
  if (state.kind === "needs-account")
    return (
      <GlassCard className="mt-6" role="status">
        <h2 className="text-xl font-semibold">Necesitas una cuenta gratuita</h2>
        <p className="mt-2">
          Cada verificación consulta fuentes y utiliza inteligencia artificial, lo que cuesta dinero de las donaciones. Con una cuenta
          podemos poner un límite justo por persona y guardar tu historial.
        </p>
        <ButtonLink href="/cuenta" className="mt-4">
          Entrar o crear una cuenta
        </ButtonLink>
      </GlassCard>
    );
  if (state.kind === "unavailable")
    return (
      <GlassCard className="mt-6" role="status">
        <p>El verificador no está disponible en esta instalación porque las cuentas no están configuradas.</p>
      </GlassCard>
    );
  if (state.kind === "error")
    return (
      <GlassCard className="mt-6">
        <p role="alert" className="font-semibold text-tone-negative">
          {state.message}
        </p>
      </GlassCard>
    );
  if (hasQuery)
    return (
      <p className="mt-3 text-muted" role="status">
        Revisa el texto y pulsa «Verificar» para empezar la investigación.
      </p>
    );
  return null;
}

function HowItWorks() {
  const { Link } = useNavigation();
  const steps = [
    ["Identifica", "Separa las afirmaciones concretas y distingue hechos, opiniones, predicciones y acusaciones."],
    ["Investiga", "Busca documentos originales, datos oficiales y estudios, a favor y en contra."],
    ["Comprueba", "Descarga cada fuente y verifica que las citas aparecen literalmente. Las que no, se marcan."],
    ["Concluye", "Clasifica cada afirmación solo si hay evidencia suficiente, explica por qué y muestra sus límites."],
  ] as const;
  return (
    <GlassCard className="mt-8">
      <h2 className="text-xl font-semibold">Cómo investiga VERITAS</h2>
      <ol className="mt-4 grid gap-4 sm:grid-cols-2">
        {steps.map(([title, text], i) => (
          <li key={title} className="flex gap-3">
            <span
              aria-hidden="true"
              className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-primary font-bold text-primary-foreground"
            >
              {i + 1}
            </span>
            <span>
              <strong className="block">{title}</strong>
              {text}
            </span>
          </li>
        ))}
      </ol>
      <p className="mt-4 text-sm text-muted">
        El análisis de imágenes, documentos PDF, audio y vídeo llegará en la Fase 4. Ya puedes usar las{" "}
        <Link href="/auditoria-estadistica" className="font-semibold text-foreground underline">
          herramientas de auditoría estadística
        </Link>
        .
      </p>
    </GlassCard>
  );
}
