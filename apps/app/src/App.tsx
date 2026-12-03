import { SECTIONS, type SectionId } from "@veritas/shared";
import { createVeritasSupabase } from "@veritas/api-client";
import {
  AboutScreen,
  AccountScreen,
  AuditScreen,
  DataScreen,
  AppShell,
  AuthProvider,
  CriticalThinkingScreen,
  LibraryScreen,
  DonationsScreen,
  HomeScreen,
  InvestigationScreen,
  LegislationScreen,
  NewsScreen,
  NavigationProvider,
  NotFoundScreen,
  PreferencesProvider,
  SectionScreen,
  SettingsScreen,
  SourcesProvider,
  VerifyScreen,
  type LinkProps,
} from "@veritas/ui";
import { useEffect, useMemo } from "react";
import { Link as RouterLink, Route, Routes, useLocation, useNavigate, useParams, useSearchParams } from "react-router";
import { sources } from "./sources";
import { UpdateNotice } from "./update-notice";

function Link({ href, ...rest }: LinkProps) {
  return <RouterLink to={href} {...rest} />;
}

function InvestigationRoute() {
  const { id = "" } = useParams();
  return <InvestigationScreen key={id} id={id} />;
}

function LegislationRoute() {
  const [params] = useSearchParams();
  const id = params.get("id")?.slice(0, 40) ?? undefined;
  return <LegislationScreen key={id ?? "buscar"} normId={id} />;
}

function VerifyRoute() {
  const [params] = useSearchParams();
  const query = (params.get("q") ?? "").slice(0, 20_000);
  return <VerifyScreen key={params.toString()} query={query} mode={params.get("modo") === "archivo" ? "archivo" : "texto"} />;
}

const PLAIN_SECTIONS: SectionId[] = ["historia"];

// Las apps nativas no pueden recibir los enlaces de los correos (eso llegará con los enlaces
// profundos en la Fase 9): sin redirectTo, Supabase usa la «Site URL» del proyecto (la web).
const supabase = createVeritasSupabase({
  url: import.meta.env.NEXT_PUBLIC_SUPABASE_URL,
  anonKey: import.meta.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
});

const TITLES: Record<string, string> = Object.fromEntries(Object.values(SECTIONS).map((s) => [s.path, s.label]));

export function App() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const nav = useMemo(() => ({ Link, pathname, navigate: (href: string) => navigate(href) }), [pathname, navigate]);

  // Título de la ventana y del documento (lo anuncian los lectores de pantalla al cambiar de página).
  useEffect(() => {
    const label = pathname === "/" ? null : TITLES[pathname];
    document.title = label ? `${label} · VERITAS` : "VERITAS — La verdad no tiene partido.";
    window.scrollTo({ top: 0 });
  }, [pathname]);

  return (
    <PreferencesProvider>
      <AuthProvider setup={supabase}>
        <SourcesProvider value={sources}>
          <NavigationProvider value={nav}>
            <AppShell>
              <UpdateNotice />
              <Routes>
                <Route path="/" element={<HomeScreen />} />
                <Route path={SECTIONS.verificar.path} element={<VerifyRoute />} />
                <Route path="/investigacion/:id" element={<InvestigationRoute />} />
                {PLAIN_SECTIONS.map((id) => (
                  <Route key={id} path={SECTIONS[id].path} element={<SectionScreen sectionId={id} />} />
                ))}
                <Route path={SECTIONS.ajustes.path} element={<SettingsScreen />} />
                <Route path={SECTIONS.cuenta.path} element={<AccountScreen />} />
                <Route path={SECTIONS.auditoria.path} element={<AuditScreen />} />
                <Route path={SECTIONS.datos.path} element={<DataScreen />} />
                <Route path={SECTIONS.legislacion.path} element={<LegislationRoute />} />
                <Route path={SECTIONS.actualidad.path} element={<NewsScreen />} />
                <Route path={SECTIONS["pensamiento-critico"].path} element={<CriticalThinkingScreen />} />
                <Route path={SECTIONS.biblioteca.path} element={<LibraryScreen />} />
                <Route path={SECTIONS.acerca.path} element={<AboutScreen />} />
                <Route path={SECTIONS.donaciones.path} element={<DonationsScreen />} />
                <Route path="*" element={<NotFoundScreen />} />
              </Routes>
            </AppShell>
          </NavigationProvider>
        </SourcesProvider>
      </AuthProvider>
    </PreferencesProvider>
  );
}
