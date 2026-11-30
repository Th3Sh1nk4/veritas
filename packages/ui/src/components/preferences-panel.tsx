import type { UserPreferences } from "@veritas/validation";
import { Check } from "lucide-react";
import { useId, type ReactNode } from "react";
import { cn } from "../lib/cn";
import { usePreferences } from "../lib/preferences";
import { Button } from "./button";
import { GlassCard } from "./card";

interface Option<V extends string> {
  value: V;
  label: string;
  description?: string;
  preview?: ReactNode;
}

function RadioCards<K extends keyof UserPreferences, V extends UserPreferences[K] & string>({
  name,
  legend,
  help,
  options,
  value,
  onChange,
}: {
  name: K;
  legend: string;
  help?: string;
  options: Option<V>[];
  value: V;
  onChange: (value: V) => void;
}) {
  const helpId = useId();
  return (
    <fieldset aria-describedby={help ? helpId : undefined}>
      <legend className="mb-1 text-lg font-semibold">{legend}</legend>
      {help && (
        <p id={helpId} className="mb-3 text-muted">
          {help}
        </p>
      )}
      <div className="grid gap-3 sm:grid-cols-3">
        {options.map((opt) => {
          const checked = opt.value === value;
          return (
            <label
              key={opt.value}
              className={cn(
                "relative flex min-h-16 cursor-pointer flex-col gap-1 rounded-xl border-2 p-4 transition-colors has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-3 has-[:focus-visible]:outline-ring",
                checked ? "border-foreground bg-surface" : "border-border-strong/60 hover:border-border-strong",
              )}
            >
              <input
                type="radio"
                name={String(name)}
                value={opt.value}
                checked={checked}
                onChange={() => onChange(opt.value)}
                className="sr-only"
              />
              <span className="flex items-center justify-between gap-2 font-semibold">
                {opt.label}
                {checked && <Check aria-hidden="true" className="size-5" />}
              </span>
              {opt.preview}
              {opt.description && <span className="text-sm text-muted">{opt.description}</span>}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

/** Ajustes de accesibilidad y lectura. Se guardan en este dispositivo (y se sincronizarán con la cuenta más adelante). */
export function PreferencesPanel() {
  const { preferences, ready, setPreference, resetPreferences } = usePreferences();
  const contrastId = useId();

  if (!ready) {
    return (
      <GlassCard aria-busy="true">
        <p>Cargando tus ajustes…</p>
      </GlassCard>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <GlassCard>
        <RadioCards
          name="textSize"
          legend="Tamaño del texto"
          help="Afecta a toda la aplicación. Puedes combinarlo con el zoom de tu dispositivo."
          value={preferences.textSize}
          onChange={(v) => setPreference("textSize", v)}
          options={[
            { value: "normal", label: "Normal", preview: <span aria-hidden="true" className="font-serif text-xl">Aa</span> },
            { value: "grande", label: "Grande", preview: <span aria-hidden="true" className="font-serif text-2xl">Aa</span> },
            { value: "muy-grande", label: "Muy grande", preview: <span aria-hidden="true" className="font-serif text-3xl">Aa</span> },
          ]}
        />
      </GlassCard>

      <GlassCard>
        <RadioCards
          name="theme"
          legend="Apariencia"
          value={preferences.theme}
          onChange={(v) => setPreference("theme", v)}
          options={[
            { value: "system", label: "Automática", description: "Igual que tu dispositivo." },
            { value: "light", label: "Clara", description: "Fondo marfil." },
            { value: "dark", label: "Oscura", description: "Fondo azul pizarra." },
          ]}
        />
        <div className="mt-6 flex items-start gap-3">
          <input
            id={contrastId}
            type="checkbox"
            checked={preferences.highContrast}
            onChange={(e) => setPreference("highContrast", e.target.checked)}
            className="mt-1 size-6 shrink-0 accent-[var(--v-foreground)]"
          />
          <label htmlFor={contrastId}>
            <span className="block font-semibold">Alto contraste</span>
            <span className="text-muted">Elimina transparencias y refuerza bordes y textos secundarios.</span>
          </label>
        </div>
      </GlassCard>

      <GlassCard>
        <RadioCards
          name="readingLevel"
          legend="Nivel de lectura de los informes"
          help="Elige cuánto detalle quieres ver primero. Los hechos son los mismos en los tres niveles y siempre podrás abrir el análisis completo."
          value={preferences.readingLevel}
          onChange={(v) => setPreference("readingLevel", v)}
          options={[
            { value: "resumen", label: "Resumen", description: "La conclusión en pocas líneas." },
            { value: "sencilla", label: "Explicación sencilla", description: "Lenguaje claro, sin tecnicismos." },
            { value: "completa", label: "Análisis completo", description: "Metodología, fuentes y limitaciones." },
          ]}
        />
      </GlassCard>

      <GlassCard>
        <RadioCards
          name="motion"
          legend="Animaciones"
          value={preferences.motion}
          onChange={(v) => setPreference("motion", v)}
          options={[
            { value: "system", label: "Automáticas", description: "Según tu dispositivo." },
            { value: "reduced", label: "Reducidas", description: "Sin movimientos ni transiciones." },
            { value: "full", label: "Completas", description: "Transiciones suaves." },
          ]}
        />
      </GlassCard>

      <div className="flex flex-wrap items-center gap-4">
        <Button variant="secondary" onClick={resetPreferences}>
          Restablecer ajustes
        </Button>
        <p role="status" className="text-sm text-muted">
          Los cambios se guardan automáticamente en este dispositivo.
        </p>
      </div>
    </div>
  );
}
