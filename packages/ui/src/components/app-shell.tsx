import {
  BRAND,
  MOBILE_TAB_NAV,
  PRIMARY_NAV,
  SECONDARY_NAV,
  SECTIONS,
  sectionForPath,
  type SectionId,
} from "@veritas/shared";
import { Menu, X } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "../lib/cn";
import { SECTION_ICONS } from "../lib/icons";
import { useNavigation } from "../lib/navigation-context";
import { Logo } from "./logo";

const MAIN_ID = "contenido";

function NavItem({ id, onNavigate, compact = false }: { id: SectionId; onNavigate?: () => void; compact?: boolean }) {
  const { Link, pathname } = useNavigation();
  const section = SECTIONS[id];
  const Icon = SECTION_ICONS[section.icon];
  const active = sectionForPath(pathname)?.id === id;
  return (
    <Link
      href={section.path}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={cn(
        "group flex min-h-11 items-center gap-3 rounded-xl px-3 py-2 font-medium no-underline transition-colors",
        active ? "bg-primary text-primary-foreground shadow-card" : "text-foreground hover:bg-foreground/8",
        compact && "min-h-14 flex-col justify-center gap-0.5 px-1 py-1 text-xs",
      )}
    >
      <Icon aria-hidden="true" className={cn("shrink-0", compact ? "size-6" : "size-5")} />
      <span>{section.label}</span>
    </Link>
  );
}

function NavLists({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <>
      <ul className="flex flex-col gap-1">
        {PRIMARY_NAV.map((id) => (
          <li key={id}>
            <NavItem id={id} onNavigate={onNavigate} />
          </li>
        ))}
      </ul>
      <hr className="my-4 border-border" />
      <ul className="flex flex-col gap-1">
        {SECONDARY_NAV.map((id) => (
          <li key={id}>
            <NavItem id={id} onNavigate={onNavigate} />
          </li>
        ))}
      </ul>
    </>
  );
}

/**
 * Estructura común de todas las pantallas.
 * - Escritorio y tableta horizontal (≥ 1024 px): barra lateral con todas las secciones y su nombre.
 * - Móvil y tableta vertical: barra superior + barra inferior con accesos rápidos y botón «Menú».
 */
export function AppShell({ children }: { children: ReactNode }) {
  const { Link, pathname } = useNavigation();
  const [menuOpen, setMenuOpen] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (menuOpen && !dialog.open) dialog.showModal();
    if (!menuOpen && dialog.open) dialog.close();
  }, [menuOpen]);

  // Cerrar el menú al cambiar de página.
  useEffect(() => setMenuOpen(false), [pathname]);

  const closeMenu = () => setMenuOpen(false);

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[17.5rem_1fr]">
      <a
        href={`#${MAIN_ID}`}
        className="sr-only z-50 rounded-xl bg-primary px-4 py-3 font-semibold text-primary-foreground focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Saltar al contenido
      </a>

      {/* Barra lateral (pantallas grandes) */}
      <aside className="hidden lg:block">
        <div className="glass sticky top-0 flex h-dvh flex-col overflow-y-auto rounded-none border-y-0 border-l-0 px-4 py-6">
          {/* Sin aria-label: el nombre accesible incluye el texto visible (WCAG 2.5.3). */}
          <Link href="/" className="mb-8 rounded-xl px-2 text-foreground no-underline">
            <Logo showMotto />
            <span className="sr-only"> (ir al inicio)</span>
          </Link>
          <nav aria-label="Secciones">
            <NavLists />
          </nav>
          <p className="mt-auto px-3 pt-6 text-xs text-muted">{BRAND.secondaryMotto}</p>
        </div>
      </aside>

      {/* Barra superior (móvil y tableta) */}
      <header className="glass sticky top-0 z-30 flex items-center justify-between rounded-none border-x-0 border-t-0 px-4 py-2 pt-[max(0.5rem,env(safe-area-inset-top))] lg:hidden">
        <Link href="/" className="rounded-xl text-foreground no-underline">
          <Logo />
          <span className="sr-only"> (ir al inicio)</span>
        </Link>
      </header>

      <div className="flex min-w-0 flex-col">
        {/* Hasta el lanzamiento: deja claro qué funciona y qué no (sin simular nada). */}
        <p role="note" className="border-b border-border bg-foreground/5 px-4 py-2 text-center text-sm sm:px-8">
          <strong className="font-semibold">Versión de pruebas.</strong> Algunas secciones están en desarrollo y el verificador
          todavía no analiza afirmaciones. Los datos oficiales que se muestran son reales.
        </p>
        <main id={MAIN_ID} tabIndex={-1} className="mx-auto w-full max-w-6xl flex-1 px-4 pt-6 pb-28 outline-none sm:px-8 lg:pt-12 lg:pb-12">
          {children}
        </main>
        <footer className="mx-auto w-full max-w-6xl px-4 pb-32 text-sm text-muted sm:px-8 lg:pb-8">
          <p>
            <strong className="font-semibold text-foreground">{BRAND.motto}</strong> Gratuita, sin publicidad y sin venta de datos.
          </p>
        </footer>
      </div>

      {/* Barra inferior (móvil y tableta) */}
      <nav
        aria-label="Accesos rápidos"
        className="glass-strong fixed inset-x-0 bottom-0 z-30 rounded-none border-x-0 border-b-0 px-2 pt-1 pb-[max(0.25rem,env(safe-area-inset-bottom))] lg:hidden"
      >
        <ul className="mx-auto grid max-w-xl grid-cols-4 gap-1">
          {MOBILE_TAB_NAV.map((id) => (
            <li key={id}>
              <NavItem id={id} compact />
            </li>
          ))}
          <li>
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-haspopup="dialog"
              aria-expanded={menuOpen}
              className="flex min-h-14 w-full flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-xs font-medium hover:bg-foreground/8"
            >
              <Menu aria-hidden="true" className="size-6" />
              Menú
            </button>
          </li>
        </ul>
      </nav>

      <dialog
        ref={dialogRef}
        aria-label="Menú de secciones"
        onClose={closeMenu}
        onClick={(e) => {
          if (e.target === e.currentTarget) closeMenu();
        }}
        className="glass-strong m-0 ml-auto h-dvh max-h-none w-[min(22rem,100vw)] max-w-none rounded-none border-y-0 border-r-0 p-0 text-foreground backdrop:bg-black/40"
      >
        <div className="flex h-full flex-col overflow-y-auto px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-6">
          <div className="mb-6 flex items-center justify-between">
            <Logo />
            <button
              type="button"
              onClick={closeMenu}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-border-strong px-3 font-semibold"
            >
              <X aria-hidden="true" className="size-5" />
              Cerrar
            </button>
          </div>
          <nav aria-label="Todas las secciones">
            <NavLists onNavigate={closeMenu} />
          </nav>
        </div>
      </dialog>
    </div>
  );
}
