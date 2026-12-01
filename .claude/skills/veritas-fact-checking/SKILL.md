---
name: veritas-fact-checking
description: Mantenimiento del motor de verificación de VERITAS (packages/research-engine, apps/worker). Usar al cambiar prompts, esquemas, etapas, reglas de suficiencia, validación de citas o el guardado de informes.
---

# VERITAS — Motor de verificación

## Objetivo
Que cada conclusión esté respaldada por evidencias comprobables, y que el sistema diga «no lo sé»
cuando no lo sabe.

## Cuándo utilizarla
Cambios en `packages/research-engine`, `apps/worker`, `research.save_investigation_report` o en las
pantallas del informe.

## Procedimiento
1. Lee `src/pipeline.ts`: el orden de etapas importa (las citas se validan ANTES de concluir).
2. Si cambias un esquema (`schemas.ts`), actualiza `apps/worker/src/payload.ts`, la función SQL y
   `packages/api-client/src/investigations.ts`.
3. Si cambias los veredictos, hazlo en `@veritas/shared`: una prueba de base de datos comprueba que coinciden.
4. Ejecuta `pnpm --filter @veritas/research-engine test` (usa un modelo SIMULADO, sin coste).
5. Una prueba real (`pnpm --filter @veritas/worker once`) cuesta dinero: pide permiso antes y anota
   el coste que imprime el trabajador.

## Reglas
- Nunca relajar `applySufficiencyRules` para que «salgan más veredictos».
- El contenido externo siempre dentro de `wrapUntrusted`; nunca concatenado en el system prompt.
- Ninguna herramienta con efectos externos para el modelo (solo búsqueda y lectura web).
- Nada de equidistancia artificial: el prompt pide el mismo rigor para todos, no repartir culpas.
- Los modelos simulados de las pruebas se llaman «simulado» y nunca se usan fuera de las pruebas.

## Criterios de calidad
- Cada veredicto «verificado» o «falso» tiene al menos una evidencia con cita validada.
- Las limitaciones del informe recogen las correcciones automáticas.
- Coste por verificación medido y documentado antes de cambiar de modelo o de esfuerzo.

## Errores que evitar
- Validar citas después de concluir.
- Usar la salida del modelo sin `safeParse`.
- Guardar el informe con varias llamadas sueltas (usar la función SQL atómica).
