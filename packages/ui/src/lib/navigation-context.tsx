import { createContext, useContext, type AnchorHTMLAttributes, type ComponentType, type ReactNode } from "react";

/**
 * Los componentes compartidos no dependen de Next.js ni de React Router.
 * Cada app inyecta su propio componente de enlace, la ruta actual y una función para navegar.
 */
export type LinkProps = AnchorHTMLAttributes<HTMLAnchorElement> & { href: string; children?: ReactNode };

export interface NavigationAdapter {
  Link: ComponentType<LinkProps>;
  pathname: string;
  navigate: (href: string) => void;
}

const DefaultLink: ComponentType<LinkProps> = ({ href, children, ...rest }) => (
  <a href={href} {...rest}>
    {children}
  </a>
);

const NavigationContext = createContext<NavigationAdapter>({
  Link: DefaultLink,
  pathname: "/",
  navigate: (href) => {
    window.location.assign(href);
  },
});

export function NavigationProvider({ value, children }: { value: NavigationAdapter; children: ReactNode }) {
  return <NavigationContext.Provider value={value}>{children}</NavigationContext.Provider>;
}

export function useNavigation(): NavigationAdapter {
  return useContext(NavigationContext);
}
