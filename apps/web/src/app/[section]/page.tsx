import { SECTIONS, type SectionId } from "@veritas/shared";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AboutScreen, CriticalThinkingScreen, HistoryScreen, LibraryScreen, AccountScreen, AuditScreen, DataScreen, LegislationScreen, NewsScreen, DonationsScreen, SectionScreen, SettingsScreen } from "../screens";

/** Secciones servidas por esta ruta dinámica (inicio y verificar tienen página propia). */
const ROUTED: SectionId[] = [
  "actualidad",
  "legislacion",
  "historia",
  "pensamiento-critico",
  "biblioteca",
  "datos",
  "donaciones",
  "ajustes",
  "cuenta",
  "auditoria",
  "acerca",
];

function findSection(slug: string): SectionId | undefined {
  return ROUTED.find((id) => SECTIONS[id].path === `/${slug}`);
}

export const dynamicParams = false;

export function generateStaticParams() {
  return ROUTED.map((id) => ({ section: SECTIONS[id].path.slice(1) }));
}

export async function generateMetadata({ params }: { params: Promise<{ section: string }> }): Promise<Metadata> {
  const id = findSection((await params).section);
  return id ? { title: SECTIONS[id].label, description: SECTIONS[id].description } : {};
}

export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ section: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const id = findSection((await params).section);
  if (!id) notFound();
  switch (id) {
    case "ajustes":
      return <SettingsScreen />;
    case "acerca":
      return <AboutScreen />;
    case "cuenta":
      return <AccountScreen />;
    case "auditoria":
      return <AuditScreen />;
    case "datos":
      return <DataScreen />;
    case "actualidad":
      return <NewsScreen />;
    case "pensamiento-critico":
      return <CriticalThinkingScreen />;
    case "biblioteca":
      return <LibraryScreen />;
    case "historia":
      return <HistoryScreen />;
    case "legislacion": {
      const normId = (await searchParams).id;
      const value = typeof normId === "string" ? normId.slice(0, 40) : undefined;
      return <LegislationScreen key={value ?? "buscar"} normId={value} />;
    }
    case "donaciones":
      return <DonationsScreen />;
    default:
      return <SectionScreen sectionId={id} />;
  }
}
