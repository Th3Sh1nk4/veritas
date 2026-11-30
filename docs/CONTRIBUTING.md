# Cómo contribuir

## Reglas del proyecto

1. No simular funcionalidades. Lo que no está terminado se muestra como «En desarrollo».
2. No inventar respuestas de API, estadísticas, noticias, citas ni fuentes.
3. Los datos de demostración, si se usan, se etiquetan visiblemente como tales.
4. No marcar nada como verificado sin evidencias suficientes.
5. Ninguna clave en el código. Los secretos van en `.env` (ver `.env.example`).
6. No sacrificar la seguridad ni la accesibilidad por rapidez.
7. Ninguna integración se da por buena sin haberla probado contra el servicio real.

## Antes de abrir un cambio

```powershell
pnpm typecheck
pnpm test
pnpm build
pnpm e2e
```

## Convenciones

- TypeScript estricto. Validación de datos externos con Zod.
- Componentes compartidos en `packages/ui`, sin importar Next.js ni React Router.
- Colores solo mediante tokens del sistema de diseño (`bg-surface`, `text-muted`…); nunca hexadecimales sueltos.
- Todo control interactivo: etiqueta visible o accesible, mínimo 44 × 44 px, foco visible.
- Textos de la interfaz en español claro, sin tecnicismos innecesarios.
- Cambios en la base de datos: siempre una migración nueva y sus pruebas en `supabase/tests`.
- Mensajes de commit en español, en imperativo: «Añade…», «Corrige…».
