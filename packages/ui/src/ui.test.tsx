import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import axe from "axe-core";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import {
  AppShell,
  HomeScreen,
  NavigationProvider,
  PREFERENCES_STORAGE_KEY,
  PreferencesProvider,
  SearchBox,
  SettingsScreen,
  VerifyScreen,
  type NavigationAdapter,
} from "./index";

function renderWithProviders(ui: ReactNode, nav: Partial<NavigationAdapter> = {}) {
  const navigate = nav.navigate ?? vi.fn();
  const value: NavigationAdapter = {
    Link: ({ href, children, ...rest }) => (
      <a href={href} {...rest}>
        {children}
      </a>
    ),
    pathname: "/",
    ...nav,
    navigate,
  };
  return {
    navigate,
    ...render(
      <PreferencesProvider>
        <NavigationProvider value={value}>{ui}</NavigationProvider>
      </PreferencesProvider>,
    ),
  };
}

async function expectNoAxeViolations(container: HTMLElement) {
  const results = await axe.run(container, {
    // jsdom no calcula estilos reales: el contraste se prueba en design-system y en Playwright.
    rules: { "color-contrast": { enabled: false } },
  });
  const summary = results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`);
  expect(summary).toEqual([]);
}

describe("SearchBox", () => {
  it("muestra un error comprensible y no envía si el texto está vacío", async () => {
    const onSubmit = vi.fn();
    render(<SearchBox onSubmit={onSubmit} />);
    await userEvent.click(screen.getByRole("button", { name: "Verificar" }));
    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByRole("alert")).toHaveTextContent("Escribe al menos unas palabras");
    expect(screen.getByLabelText("¿Qué quieres comprobar?")).toHaveAttribute("aria-invalid", "true");
  });

  it("envía con Intro y detecta enlaces", async () => {
    const onSubmit = vi.fn();
    render(<SearchBox onSubmit={onSubmit} />);
    const field = screen.getByLabelText("¿Qué quieres comprobar?");
    await userEvent.type(field, "https://www.boe.es/");
    expect(screen.getByText("Se analizará como enlace.")).toBeInTheDocument();
    await userEvent.keyboard("{Enter}");
    expect(onSubmit).toHaveBeenCalledWith({ kind: "url", url: "https://www.boe.es/" }, "https://www.boe.es/");
  });

  it("Mayúsculas + Intro no envía", async () => {
    const onSubmit = vi.fn();
    render(<SearchBox onSubmit={onSubmit} />);
    await userEvent.type(screen.getByLabelText("¿Qué quieres comprobar?"), "Primera línea{Shift>}{Enter}{/Shift}");
    expect(onSubmit).not.toHaveBeenCalled();
  });
});

describe("AppShell", () => {
  it("marca la sección activa y ofrece saltar al contenido", () => {
    renderWithProviders(<AppShell>contenido</AppShell>, { pathname: "/historia" });
    const sidebar = screen.getByRole("navigation", { name: "Secciones" });
    expect(within(sidebar).getByRole("link", { name: "Historia" })).toHaveAttribute("aria-current", "page");
    expect(within(sidebar).getByRole("link", { name: "Inicio" })).not.toHaveAttribute("aria-current");
    expect(screen.getByRole("link", { name: "Saltar al contenido" })).toHaveAttribute("href", "#contenido");
  });

  it("abre y cierra el menú completo en móvil", async () => {
    renderWithProviders(<AppShell>contenido</AppShell>);
    await userEvent.click(screen.getByRole("button", { name: "Menú" }));
    const dialog = screen.getByRole("dialog", { name: "Menú de secciones" });
    expect(dialog).toHaveAttribute("open");
    expect(within(dialog).getByRole("link", { name: "Donaciones" })).toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole("button", { name: "Cerrar" }));
    expect(dialog).not.toHaveAttribute("open");
  });
});

describe("pantallas", () => {
  it("el inicio navega al verificador con el texto introducido", async () => {
    const { navigate } = renderWithProviders(<HomeScreen />);
    await userEvent.type(screen.getByLabelText("¿Qué quieres comprobar?"), "Los salarios han subido un 20 %{Enter}");
    expect(navigate).toHaveBeenCalledWith("/verificar?q=Los%20salarios%20han%20subido%20un%2020%20%25");
  });

  it("el verificador no simula resultados: avisa de que el motor no está activo", () => {
    renderWithProviders(<VerifyScreen query="El paro ha bajado" />);
    expect(screen.getByRole("status")).toHaveTextContent("El motor de verificación aún no está activo");
  });

  it.each([
    ["inicio", <HomeScreen key="h" />],
    ["verificar", <VerifyScreen key="v" query="Ejemplo de afirmación" />],
    ["ajustes", <SettingsScreen key="s" />],
  ])("la pantalla %s no tiene infracciones de accesibilidad detectables", async (_, screenEl) => {
    const { container } = renderWithProviders(<AppShell>{screenEl}</AppShell>);
    await screen.findAllByRole("navigation");
    await expectNoAxeViolations(container);
  });
});

describe("preferencias", () => {
  it("aplica y guarda el tamaño de texto y el tema", async () => {
    renderWithProviders(<SettingsScreen />);
    await userEvent.click(await screen.findByRole("radio", { name: /Muy grande/ }));
    await userEvent.click(screen.getByRole("radio", { name: /Oscura/ }));
    expect(document.documentElement.dataset.textSize).toBe("muy-grande");
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(JSON.parse(localStorage.getItem(PREFERENCES_STORAGE_KEY)!)).toMatchObject({
      textSize: "muy-grande",
      theme: "dark",
    });
  });

  it("activa el alto contraste", async () => {
    renderWithProviders(<SettingsScreen />);
    await userEvent.click(await screen.findByRole("checkbox", { name: /Alto contraste/ }));
    expect(document.documentElement.dataset.contrast).toBe("high");
  });
});
