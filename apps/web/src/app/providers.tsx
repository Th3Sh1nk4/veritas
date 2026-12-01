"use client";

import { createVeritasSupabase } from "@veritas/api-client";
import { AppShell, AuthProvider, NavigationProvider, PreferencesProvider, type LinkProps } from "@veritas/ui";
import NextLink from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useMemo, useState, type ReactNode } from "react";

function Link({ href, ...rest }: LinkProps) {
  return <NextLink href={href} {...rest} />;
}

/** Conecta los componentes compartidos con el enrutador de Next.js y con Supabase. */
export function Providers({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const nav = useMemo(() => ({ Link, pathname, navigate: (href: string) => router.push(href) }), [pathname, router]);
  // Un único cliente por pestaña. Next.js sustituye estas variables públicas al compilar.
  const [supabase] = useState(() =>
    createVeritasSupabase({
      url: process.env.NEXT_PUBLIC_SUPABASE_URL,
      anonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    }),
  );
  const redirectTo = typeof window === "undefined" ? undefined : `${window.location.origin}/cuenta`;

  return (
    <PreferencesProvider>
      <AuthProvider setup={supabase} redirectTo={redirectTo}>
        <NavigationProvider value={nav}>
          <AppShell>{children}</AppShell>
        </NavigationProvider>
      </AuthProvider>
    </PreferencesProvider>
  );
}
