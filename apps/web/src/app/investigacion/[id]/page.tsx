import type { Metadata } from "next";
import { InvestigationScreen } from "../../screens";

export const metadata: Metadata = { title: "Investigación", robots: { index: false } };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  // Un identificador mal formado no llega a la base de datos.
  return <InvestigationScreen key={id} id={UUID.test(id) ? id : "00000000-0000-0000-0000-000000000000"} />;
}
