import { cva, type VariantProps } from "class-variance-authority";
import { forwardRef, type ButtonHTMLAttributes } from "react";
import { cn } from "../lib/cn";
import { useNavigation, type LinkProps } from "../lib/navigation-context";

/**
 * Botones: área táctil mínima de 44 px (48 px en tamaño grande), texto visible siempre
 * y estado de foco claramente visible.
 */
export const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition-[background-color,box-shadow,transform] duration-200 disabled:cursor-not-allowed disabled:opacity-60 active:translate-y-px [&_svg]:size-5 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        primary:
          "bg-primary text-primary-foreground shadow-card hover:shadow-raised hover:brightness-110",
        secondary:
          "border border-border-strong bg-surface/70 text-foreground hover:bg-surface",
        ghost: "text-foreground hover:bg-foreground/8",
      },
      size: {
        md: "min-h-11 px-4 text-base",
        lg: "min-h-12 px-6 text-lg",
        icon: "size-11",
      },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);

export type ButtonVariantProps = VariantProps<typeof buttonVariants>;

export const Button = forwardRef<HTMLButtonElement, ButtonHTMLAttributes<HTMLButtonElement> & ButtonVariantProps>(
  function Button({ className, variant, size, type = "button", ...props }, ref) {
    return <button ref={ref} type={type} className={cn(buttonVariants({ variant, size }), className)} {...props} />;
  },
);

/** Enlace con aspecto de botón, que usa el sistema de navegación de cada app. */
export function ButtonLink({ className, variant, size, ...props }: LinkProps & ButtonVariantProps) {
  const { Link } = useNavigation();
  return <Link className={cn(buttonVariants({ variant, size }), "no-underline", className)} {...props} />;
}
