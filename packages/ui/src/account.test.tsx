import type { SupabaseSetup } from "@veritas/api-client";
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { AccountScreen, AuthProvider, PREFERENCES_STORAGE_KEY, PreferencesProvider, usePreferences } from "./index";

type Listener = (event: string, session: { user: { id: string; email: string } } | null) => void;

/**
 * Doble de prueba MÍNIMO del cliente de Supabase: solo los métodos que usa AuthProvider.
 * Sirve para probar la interfaz; la integración real se prueba contra el proyecto de Supabase.
 */
function fakeSupabase(opts: { session?: { user: { id: string; email: string } } | null; remotePrefs?: Record<string, unknown> | null } = {}) {
  let listener: Listener = () => {};
  const upsert = vi.fn(async () => ({ error: null }));
  const auth = {
    getSession: vi.fn(async () => ({ data: { session: opts.session ?? null } })),
    onAuthStateChange: vi.fn((cb: Listener) => {
      listener = cb;
      return { data: { subscription: { unsubscribe: () => {} } } };
    }),
    signInWithPassword: vi.fn(async () => ({ error: { code: "invalid_credentials", message: "Invalid login credentials" } })),
    signUp: vi.fn(async () => ({ data: { session: null }, error: null })),
    signOut: vi.fn(async () => ({ error: null })),
    resetPasswordForEmail: vi.fn(async () => ({ error: null })),
    updateUser: vi.fn(async () => ({ error: null })),
  };
  const query = {
    select: () => query,
    eq: () => query,
    maybeSingle: async () => ({ data: opts.remotePrefs ?? null, error: null }),
    upsert,
  };
  const client = { auth, schema: () => ({ from: () => query }) };
  return {
    setup: { status: "ok", client } as unknown as SupabaseSetup,
    auth,
    upsert,
    emit: (event: string, session: Parameters<Listener>[1]) => listener(event, session),
  };
}

function ThemeProbe() {
  const { preferences } = usePreferences();
  return <output data-testid="theme">{preferences.theme}</output>;
}

function renderAccount(setup: SupabaseSetup) {
  return render(
    <PreferencesProvider>
      <AuthProvider setup={setup} redirectTo="http://localhost:3000/cuenta">
        <AccountScreen />
        <ThemeProbe />
      </AuthProvider>
    </PreferencesProvider>,
  );
}

describe("Mi cuenta", () => {
  it("sin configuración, explica que VERITAS funciona sin cuenta", () => {
    renderAccount({ status: "missing" });
    expect(screen.getByText("Las cuentas aún no están activadas")).toBeInTheDocument();
  });

  it("con una clave secreta configurada, muestra el error y no crea sesión", () => {
    renderAccount({ status: "invalid", message: "Se ha configurado una clave SECRETA" });
    expect(screen.getByRole("alert")).toHaveTextContent("clave SECRETA");
  });

  it("valida el correo antes de llamar al servidor", async () => {
    const fake = fakeSupabase();
    renderAccount(fake.setup);
    await userEvent.type(await screen.findByLabelText("Correo electrónico"), "no-es-un-correo");
    await userEvent.click(screen.getByRole("button", { name: "Entrar" }));
    expect(screen.getByRole("alert")).toHaveTextContent("correo electrónico válido");
    expect(fake.auth.signInWithPassword).not.toHaveBeenCalled();
  });

  it("muestra un error comprensible si las credenciales no son correctas", async () => {
    const fake = fakeSupabase();
    renderAccount(fake.setup);
    await userEvent.type(await screen.findByLabelText("Correo electrónico"), "ana@example.org");
    await userEvent.type(screen.getByLabelText("Contraseña"), "una contraseña");
    await userEvent.click(screen.getByRole("button", { name: "Entrar" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("El correo o la contraseña no son correctos.");
  });

  it("al crear cuenta exige 10 caracteres y avisa de que hay que confirmar el correo", async () => {
    const fake = fakeSupabase();
    renderAccount(fake.setup);
    await userEvent.click(await screen.findByRole("button", { name: "Soy nuevo" }));
    await userEvent.type(screen.getByLabelText("Correo electrónico"), "ana@example.org");
    await userEvent.type(screen.getByLabelText("Contraseña"), "corta");
    await userEvent.click(screen.getByRole("button", { name: "Crear cuenta" }));
    expect(screen.getByRole("alert")).toHaveTextContent("al menos 10 caracteres");
    expect(fake.auth.signUp).not.toHaveBeenCalled();

    await userEvent.type(screen.getByLabelText("Contraseña"), " y más larga");
    await userEvent.click(screen.getByRole("button", { name: "Crear cuenta" }));
    expect(await screen.findByText(/Te hemos enviado un correo/)).toBeInTheDocument();
    expect(screen.getAllByRole("status").map((s) => s.textContent).join(" ")).toContain("Te hemos enviado un correo");
    expect(fake.auth.signUp).toHaveBeenCalledWith({
      email: "ana@example.org",
      password: "corta y más larga",
      options: { emailRedirectTo: "http://localhost:3000/cuenta" },
    });
  });

  it("el botón Mostrar revela la contraseña", async () => {
    renderAccount(fakeSupabase().setup);
    const field = await screen.findByLabelText("Contraseña");
    expect(field).toHaveAttribute("type", "password");
    await userEvent.click(screen.getByRole("button", { name: "Mostrar" }));
    expect(field).toHaveAttribute("type", "text");
  });

  it("al entrar, aplica las preferencias guardadas en la cuenta", async () => {
    const fake = fakeSupabase({
      session: { user: { id: "u1", email: "ana@example.org" } },
      remotePrefs: { user_id: "u1", theme: "dark", text_size: "grande", motion: "system", reading_level: "resumen", high_contrast: false },
    });
    renderAccount(fake.setup);
    expect(await screen.findByText("ana@example.org")).toBeInTheDocument();
    await waitFor(() => expect(screen.getByTestId("theme")).toHaveTextContent("dark"));
    expect(document.documentElement.dataset.textSize).toBe("grande");
    expect(await screen.findByText(/ajustes están guardados en tu cuenta/)).toBeInTheDocument();
    expect(fake.upsert).not.toHaveBeenCalled();
  });

  it("si la cuenta no tiene preferencias, sube las del dispositivo", async () => {
    localStorage.setItem(PREFERENCES_STORAGE_KEY, JSON.stringify({ theme: "light", textSize: "muy-grande" }));
    const fake = fakeSupabase({ session: { user: { id: "u2", email: "luis@example.org" } }, remotePrefs: null });
    renderAccount(fake.setup);
    await waitFor(() => expect(fake.upsert).toHaveBeenCalledTimes(1));
    expect(fake.upsert).toHaveBeenCalledWith(
      expect.objectContaining({ user_id: "u2", theme: "light", text_size: "muy-grande" }),
      { onConflict: "user_id" },
    );
  });

  it("el enlace de recuperación muestra el formulario de contraseña nueva", async () => {
    const fake = fakeSupabase();
    renderAccount(fake.setup);
    await screen.findByLabelText("Correo electrónico");
    act(() => fake.emit("PASSWORD_RECOVERY", { user: { id: "u3", email: "eva@example.org" } }));
    expect(await screen.findByRole("heading", { name: "Crea una contraseña nueva" })).toBeInTheDocument();
  });
});
