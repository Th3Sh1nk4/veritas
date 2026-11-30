"use client";

import { AppShell, NavigationProvider, PreferencesProvider, type LinkProps } from "@veritas/ui";
import NextLink from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useMemo, type ReactNode } from "react";

function Link({ href, ...rest }: LinkProps) {
  return <NextLink href={href} {...rest} />;
}

/** Conecta los componentes compartidos con el enrutador de Next.js. */
export function Providers({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const nav = useMemo(() => ({ Link, pathname, navigate: (href: string) => router.push(href) }), [pathname, router]);
  return (
    <PreferencesProvider>
      <NavigationProvider value={nav}>
        <AppShell>{children}</AppShell>
      </NavigationProvider>
    </PreferencesProvider>
  );
}
