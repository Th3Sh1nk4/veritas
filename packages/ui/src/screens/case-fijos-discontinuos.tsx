import { IneClient, INDICATORS, loadIndicator, SOURCE_TERMS, type IndicatorData, type IndicatorPoint } from "@veritas/source-connectors";
import { ExternalLink, RefreshCw } from "lucide-react";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { Button } from "../components/button";
import { GlassCard } from "../components/card";
import { LineChart } from "../components/line-chart";
import { VerdictBadge } from "../components/verdict-badge";

/**
 * Caso de estudio: fijos discontinuos y cifras de paro.
 * Todas las cifras se calculan en directo con series oficiales del INE; los textos legales se citan
 * del BOE. Lo que no se ha podido verificar se dice explícitamente.
 * Fecha del análisis (revisar y actualizar el historial si cambian las conclusiones).
 */
export const CASE_FD_ANALYSIS_DATE = "2026-12-02";
export const CASE_FD_ANCHOR = "caso-fijos-discontinuos";
const BASE_YEAR = 2021;

const fmtK = (v: number) => `${Math.round(v * 1000).toLocaleString("es-ES")} personas`;
const fmtPct = (v: number) => `${v.toLocaleString("es-ES", { maximumFractionDigits: 2 })} %`;

/** Punto de un trimestre concreto (1-4) de un año. */
export function quarterPoint(points: IndicatorPoint[], year: number, quarter: number): IndicatorPoint | undefined {
  const month = String((quarter - 1) * 3 + 1).padStart(2, "0");
  return points.find((p) => p.date === `${year}-${month}-01`);
}

/** Último año con dato para un trimestre dado. */
export function latestForQuarter(points: IndicatorPoint[], quarter: number): IndicatorPoint | undefined {
  const month = `-${String((quarter - 1) * 3 + 1).padStart(2, "0")}-01`;
  return [...points].reverse().find((p) => p.date.endsWith(month));
}

function Source({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 underline">
      {children}
      <ExternalLink aria-hidden="true" className="size-3.5" />
      <span className="sr-only">(se abre en una ventana nueva)</span>
    </a>
  );
}

type State = { kind: "loading" } | { kind: "error"; message: string } | { kind: "ready"; fd: IndicatorData; paro: IndicatorData };

export function FijosDiscontinuosCase({ client }: { client: IneClient }) {
  const [state, setState] = useState<State>({ kind: "loading" });
  const load = useCallback(() => {
    setState({ kind: "loading" });
    const byId = (id: string) => INDICATORS.find((i) => i.id === id)!;
    Promise.all([loadIndicator(byId("fijos-discontinuos"), { ine: client }), loadIndicator(byId("paro"), { ine: client })])
      .then(([fd, paro]) => setState({ kind: "ready", fd, paro }))
      .catch((e: unknown) => setState({ kind: "error", message: e instanceof Error ? e.message : "No se han podido cargar los datos del INE." }));
  }, [client]);
  useEffect(load, [load]);

  let data: ReactNode;
  if (state.kind === "loading") data = <p aria-busy="true">Cargando datos del INE…</p>;
  else if (state.kind === "error")
    data = (
      <div className="flex flex-col items-start gap-3">
        <p role="alert" className="font-semibold text-tone-negative">{state.message}</p>
        <Button variant="secondary" onClick={load}>
          <RefreshCw aria-hidden="true" /> Reintentar
        </Button>
      </div>
    );
  else {
    const { fd, paro } = state;
    const fdBase = quarterPoint(fd.points, BASE_YEAR, 3);
    const fdNext = quarterPoint(fd.points, BASE_YEAR + 1, 3);
    const fdLast = latestForQuarter(fd.points, 3);
    const rows = [1, 3].map((q) => ({ q, base: quarterPoint(paro.points, BASE_YEAR, q), last: latestForQuarter(paro.points, q) }));
    data = (
      <div className="flex flex-col gap-5">
        <section>
          <h4 className="text-lg font-semibold">1. Los contratos fijos discontinuos casi se han duplicado</h4>
          {fdBase && fdNext && fdLast && (
            <p className="mt-1">
              Según la EPA, en el tercer trimestre de {BASE_YEAR} había unas {fmtK(fdBase.value)} asalariadas con contrato fijo discontinuo; un año después,
              unas {fmtK(fdNext.value)}; y en {fdLast.label}, unas {fmtK(fdLast.value)} ({((fdLast.value / fdBase.value - 1) * 100).toLocaleString("es-ES", { maximumFractionDigits: 0 })} % más que en {BASE_YEAR}).
            </p>
          )}
          <LineChart
            className="mt-3"
            points={fd.points.filter((p) => p.date >= "2016-01-01")}
            title="Asalariados con contrato fijo discontinuo (miles, EPA)"
            formatValue={(v) => `${v.toLocaleString("es-ES", { maximumFractionDigits: 1 })} mil`}
          />
          <p className="mt-2">
            El aumento coincide con la reforma laboral de diciembre de {BASE_YEAR}, que reescribió el artículo 16 del Estatuto de los Trabajadores y
            amplió los usos de este contrato, por ejemplo a trabajos intermitentes y contratas (
            <Source href="https://www.boe.es/buscar/act.php?id=BOE-A-2021-21788">Real Decreto-ley 32/2021, BOE-A-2021-21788</Source>).
          </p>
        </section>

        <section>
          <h4 className="text-lg font-semibold">2. El paro de la EPA también ha bajado, incluso en invierno</h4>
          <p className="mt-1">
            Las cifras de la EPA son estimaciones a partir de una muestra. La EPA es una encuesta a hogares con criterios internacionales: no depende de cómo se clasifique a nadie en las oficinas de empleo. El primer
            trimestre es temporada baja para muchos fijos discontinuos.
          </p>
          <table className="mt-3 w-full max-w-xl text-left">
            <caption className="sr-only">Tasa de paro de la EPA en el mismo trimestre de {BASE_YEAR} y del último año disponible</caption>
            <thead>
              <tr className="border-b border-border">
                <th scope="col" className="py-2">Trimestre</th>
                <th scope="col" className="py-2 text-right">{BASE_YEAR}</th>
                <th scope="col" className="py-2 text-right">Último año</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ q, base, last }) => (
                <tr key={q} className="border-b border-border">
                  <th scope="row" className="py-2 font-normal">{q === 1 ? "1.º (invierno)" : "3.º (verano)"}</th>
                  <td className="py-2 text-right tabular-nums">{base ? fmtPct(base.value) : "—"}</td>
                  <td className="py-2 text-right tabular-nums">{last ? `${fmtPct(last.value)} (${last.label})` : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <p className="text-sm text-muted">
          {SOURCE_TERMS.ine.derivedAttribution}: series EPA416748 (asalariados fijos discontinuos) y EPA423474 (tasa de paro).{" "}
          <Source href="https://www.ine.es/jaxiT3/Tabla.htm?t=65197">Tabla 65197</Source> ·{" "}
          <Source href="https://www.ine.es/jaxiT3/Tabla.htm?t=65219">Tabla 65219</Source>
        </p>
      </div>
    );
  }

  return (
    <GlassCard>
      <h2 id={CASE_FD_ANCHOR} className="scroll-mt-24 text-2xl font-semibold">
        Caso de estudio: ¿baja el paro por los fijos discontinuos?
      </h2>
      <p className="mt-2 max-w-3xl text-muted">
        Desde la reforma laboral se repite que el paro baja porque las personas con contrato fijo discontinuo que no están trabajando no cuentan como
        paradas. Analizamos qué se puede comprobar con datos oficiales y qué no.
      </p>

      <div className="mt-5 flex flex-col gap-6">
        <section>
          <h3 className="text-xl font-semibold">Hay dos cifras de paro</h3>
          <ul className="mt-2 flex flex-col gap-2">
            <li>
              <strong>Paro registrado (SEPE):</strong> personas inscritas como demandantes de empleo que cumplen los criterios de una norma
              administrativa. Es aquí donde se plantea la duda sobre los fijos discontinuos.
            </li>
            <li>
              <strong>Paro de la EPA (INE):</strong> encuesta trimestral a hogares con criterios internacionales (OIT): pregunta si la persona
              trabajó, si busca empleo y si está disponible.
            </li>
          </ul>
        </section>

        <section>
          <h3 className="text-xl font-semibold">Lo que dicen los datos</h3>
          <div className="mt-3">{data}</div>
        </section>

        <section>
          <h3 className="text-xl font-semibold">Lo que dice la norma del paro registrado</h3>
          <p className="mt-2">
            El paro registrado se define en la{" "}
            <Source href="https://www.boe.es/diario_boe/txt.php?id=BOE-A-1985-4112">Orden de 11 de marzo de 1985 (BOE-A-1985-4112)</Source>. Entre
            otros colectivos, excluye a las «personas que, estando ocupadas, demandan otro empleo». La orden{" "}
            <strong>no menciona a los trabajadores fijos discontinuos</strong>: cómo se les clasifica fuera de temporada depende de cómo se aplica ese
            criterio, no de una norma nueva.
          </p>
        </section>

        <section>
          <h3 className="text-xl font-semibold">Lo que no hemos podido verificar</h3>
          <ul className="mt-2 flex flex-col gap-2">
            <li>
              <strong>Cuántos fijos discontinuos sin actividad están inscritos y no figuran como parados registrados.</strong> Es la cifra clave del
              debate. Corresponde a las estadísticas del Ministerio de Trabajo; no hemos podido obtenerla de una fuente oficial. Pendiente.
            </li>
            <li>
              <strong>Cómo clasifica la EPA a un fijo discontinuo fuera de temporada</strong> (ocupado ausente, parado o inactivo). La metodología del
              INE define como ocupado a quien está ausente de su empleo «con un fuerte vínculo», pero no lo aplica expresamente a este caso.
              Pendiente de confirmar con el INE.
            </li>
          </ul>
        </section>

        <section>
          <h3 className="text-xl font-semibold">Valoración provisional</h3>
          <ul className="mt-3 flex flex-col gap-4">
            <li className="rounded-xl border border-border p-4">
              <p className="font-serif text-lg font-semibold">«El paro ha bajado solo porque los fijos discontinuos sin trabajo no cuentan como parados»</p>
              <VerdictBadge verdict="no-demostrado" className="mt-2" />
              <p className="mt-2">
                La tasa de paro de la EPA, que no depende de cómo se registre a nadie en las oficinas de empleo, también ha bajado desde {BASE_YEAR},
                incluso en invierno. Eso indica que la bajada no se explica únicamente por la forma de contar el paro registrado. Para medir qué parte
                del descenso del paro registrado se debe a este efecto falta la cifra oficial de fijos discontinuos inactivos.
              </p>
            </li>
            <li className="rounded-xl border border-border p-4">
              <p className="font-serif text-lg font-semibold">«El paro registrado no cuenta como parados a los fijos discontinuos que están sin trabajar»</p>
              <VerdictBadge verdict="evidencia-insuficiente" className="mt-2" />
              <p className="mt-2">
                La norma de 1985 no menciona a este colectivo y no hemos encontrado todavía un documento oficial que establezca cómo se le clasifica ni
                cuántas personas afecta. Si se confirma, la afirmación sería cierta y la cifra de paro registrado debería leerse junto a ese dato.
              </p>
            </li>
          </ul>
          <p className="mt-4 text-sm text-muted">
            Análisis de VERITAS con datos consultados el {new Date(`${CASE_FD_ANALYSIS_DATE}T12:00:00Z`).toLocaleDateString("es-ES", { dateStyle: "long" })}.
            Las cifras se actualizan solas con cada publicación del INE; las valoraciones se revisarán cuando se obtengan los datos pendientes, y
            cualquier cambio quedará registrado. Una cifra que «baja» o «sube» no prueba por sí sola una intención de engañar.
          </p>
        </section>
      </div>
    </GlassCard>
  );
}
