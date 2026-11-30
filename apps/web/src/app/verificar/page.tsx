import { SECTIONS } from "@veritas/shared";
import type { Metadata } from "next";
import { VerifyScreen } from "../screens";

export const metadata: Metadata = { title: SECTIONS.verificar.label };

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { q } = await searchParams;
  const query = typeof q === "string" ? q.slice(0, 20_000) : "";
  return <VerifyScreen query={query} />;
}
