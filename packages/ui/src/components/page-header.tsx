import type { SectionId } from "@veritas/shared";
import { SECTIONS } from "@veritas/shared";
import type { ReactNode } from "react";
import { SECTION_ICONS } from "../lib/icons";

export function PageHeader({ sectionId, children }: { sectionId: SectionId; children?: ReactNode }) {
  const section = SECTIONS[sectionId];
  const Icon = SECTION_ICONS[section.icon];
  return (
    <header className="animate-rise mb-8">
      <div className="mb-4 inline-flex size-12 items-center justify-center rounded-2xl glass">
        <Icon aria-hidden="true" className="size-6" />
      </div>
      <h1 className="text-3xl font-semibold sm:text-4xl">{section.label}</h1>
      <p className="mt-3 max-w-2xl text-lg text-muted">{section.description}</p>
      {children}
    </header>
  );
}
