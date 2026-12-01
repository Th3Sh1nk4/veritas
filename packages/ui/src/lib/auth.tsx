import {
  authErrorMessage,
  fetchRemotePreferences,
  saveRemotePreferences,
  type SupabaseSetup,
  type VeritasSupabase,
} from "@veritas/api-client";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { usePreferences } from "./preferences";

export type AuthStatus =
  | "disabled" //       la instalación no tiene Supabase configurado: VERITAS funciona sin cuentas
  | "misconfigured" //  configuración incorrecta (se explica en configError)
  | "loading"
  | "signed-out"
  | "signed-in"
  | "recovery"; //      la persona ha abierto el enlace para crear una contraseña nueva

export type SyncStatus = "idle" | "syncing" | "synced" | "error";

export interface AuthUser {
  id: string;
  email: string | null;
}

type Result = { error: string | null };

interface AuthContextValue {
  status: AuthStatus;
  user: AuthUser | null;
  /** Cliente de Supabase (null si las cuentas no están configuradas). */
  client: VeritasSupabase | null;
  configError: string | null;
  syncStatus: SyncStatus;
  signIn: (email: string, password: string) => Promise<Result>;
  signUp: (email: string, password: string) => Promise<Result & { needsConfirmation: boolean }>;
  signOut: () => Promise<Result>;
  requestPasswordReset: (email: string) => Promise<Result>;
  updatePassword: (password: string) => Promise<Result>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const NOT_AVAILABLE: Result = { error: "Las cuentas no están disponibles en esta instalación." };

/**
 * Gestiona la sesión y sincroniza las preferencias con la cuenta.
 * Debe ir dentro de <PreferencesProvider>.
 *
 * Sincronización: al entrar, si la cuenta ya tiene preferencias se aplican en este dispositivo;
 * si no tiene, se suben las del dispositivo. Después, cada cambio se guarda en la cuenta.
 */
export function AuthProvider({
  setup,
  redirectTo,
  children,
}: {
  setup: SupabaseSetup;
  /** URL a la que vuelven los enlaces de los correos (confirmación, recuperación). */
  redirectTo?: string | undefined;
  children: ReactNode;
}) {
  const client: VeritasSupabase | null = setup.status === "ok" ? setup.client : null;
  const [status, setStatus] = useState<AuthStatus>(
    setup.status === "ok" ? "loading" : setup.status === "missing" ? "disabled" : "misconfigured",
  );
  const [user, setUser] = useState<AuthUser | null>(null);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>("idle");
  const { preferences, ready, replacePreferences } = usePreferences();
  const lastSynced = useRef<string | null>(null);
  const syncedUserId = useRef<string | null>(null);

  // Sesión
  useEffect(() => {
    if (!client) return;
    let active = true;
    void client.auth.getSession().then(({ data }) => {
      if (!active) return;
      const u = data.session?.user;
      setUser(u ? { id: u.id, email: u.email ?? null } : null);
      setStatus((s) => (s === "recovery" ? s : u ? "signed-in" : "signed-out"));
    });
    const { data } = client.auth.onAuthStateChange((event, session) => {
      const u = session?.user;
      setUser(u ? { id: u.id, email: u.email ?? null } : null);
      if (event === "PASSWORD_RECOVERY") setStatus("recovery");
      else setStatus((s) => (s === "recovery" && u ? s : u ? "signed-in" : "signed-out"));
    });
    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, [client]);

  // Sincronización inicial al entrar
  useEffect(() => {
    if (!client || !user || !ready || status !== "signed-in" || syncedUserId.current === user.id) return;
    syncedUserId.current = user.id;
    setSyncStatus("syncing");
    void (async () => {
      try {
        const remote = await fetchRemotePreferences(client, user.id);
        if (remote) {
          lastSynced.current = JSON.stringify(remote);
          replacePreferences(remote);
        } else {
          await saveRemotePreferences(client, user.id, preferences);
          lastSynced.current = JSON.stringify(preferences);
        }
        setSyncStatus("synced");
      } catch {
        setSyncStatus("error");
      }
    })();
  }, [client, user, ready, status, preferences, replacePreferences]);

  // Guardar cambios posteriores (con una pequeña espera para agrupar cambios seguidos)
  useEffect(() => {
    if (!client || !user || status !== "signed-in" || syncedUserId.current !== user.id || lastSynced.current === null) return;
    const serialized = JSON.stringify(preferences);
    if (serialized === lastSynced.current) return;
    const timer = setTimeout(() => {
      setSyncStatus("syncing");
      saveRemotePreferences(client, user.id, preferences)
        .then(() => {
          lastSynced.current = serialized;
          setSyncStatus("synced");
        })
        .catch(() => setSyncStatus("error"));
    }, 600);
    return () => clearTimeout(timer);
  }, [client, user, status, preferences]);

  const signIn = useCallback<AuthContextValue["signIn"]>(
    async (email, password) => {
      if (!client) return NOT_AVAILABLE;
      const { error } = await client.auth.signInWithPassword({ email: email.trim(), password });
      return { error: error ? authErrorMessage(error) : null };
    },
    [client],
  );

  const signUp = useCallback<AuthContextValue["signUp"]>(
    async (email, password) => {
      if (!client) return { ...NOT_AVAILABLE, needsConfirmation: false };
      const { data, error } = await client.auth.signUp({
        email: email.trim(),
        password,
        options: redirectTo ? { emailRedirectTo: redirectTo } : {},
      });
      if (error) return { error: authErrorMessage(error), needsConfirmation: false };
      return { error: null, needsConfirmation: !data.session };
    },
    [client, redirectTo],
  );

  const signOut = useCallback<AuthContextValue["signOut"]>(async () => {
    if (!client) return NOT_AVAILABLE;
    const { error } = await client.auth.signOut();
    syncedUserId.current = null;
    lastSynced.current = null;
    setSyncStatus("idle");
    return { error: error ? authErrorMessage(error) : null };
  }, [client]);

  const requestPasswordReset = useCallback<AuthContextValue["requestPasswordReset"]>(
    async (email) => {
      if (!client) return NOT_AVAILABLE;
      const { error } = await client.auth.resetPasswordForEmail(email.trim(), redirectTo ? { redirectTo } : {});
      // Por privacidad, el mensaje es el mismo exista o no la cuenta; solo se informa de límites o red.
      if (error && (error.status === 429 || /fetch|network/i.test(error.message))) return { error: authErrorMessage(error) };
      return { error: null };
    },
    [client, redirectTo],
  );

  const updatePassword = useCallback<AuthContextValue["updatePassword"]>(
    async (password) => {
      if (!client) return NOT_AVAILABLE;
      const { error } = await client.auth.updateUser({ password });
      if (!error) setStatus("signed-in");
      return { error: error ? authErrorMessage(error) : null };
    },
    [client],
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      status,
      user,
      client,
      configError: setup.status === "invalid" ? setup.message : null,
      syncStatus,
      signIn,
      signUp,
      signOut,
      requestPasswordReset,
      updatePassword,
    }),
    [status, user, client, setup, syncStatus, signIn, signUp, signOut, requestPasswordReset, updatePassword],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth debe usarse dentro de <AuthProvider>.");
  return ctx;
}
