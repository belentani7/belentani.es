# Instrucciones de Copilot

- Sigue el stack real, el lockfile, la estructura y los workflows de este repositorio. Prioriza cambios pequeños y comprobables; no introduzcas otros frameworks, proveedores, bases de datos ni herramientas de build sin necesidad.
- Usa HTML semántico, foco visible y navegación por teclado. Prefiere controles nativos antes de agregar ARIA. No declares conformidad WCAG completa por pasar solo una herramienta automática.
- No guardes secretos ni datos personales en código, logs o fixtures. Usa datos de prueba ficticios y los permisos mínimos necesarios. No desactives controles de seguridad ni pruebas para obtener un CI verde.
- Actualiza el README cuando cambien los comandos, las rutas o el despliegue. En la descripción del PR indica lo que se verificó y lo que no; no declares producción lista sin comprobarla.

## Reglas del proyecto

- Respeta los límites entre las rutas artísticas: `/judas`, `/galaxia`, `/musica` y `/galeria`. No importes snapshots, masters, stems ni material privado en la aplicación.
- Para WebGL, conserva la alternativa sin GPU y con movimiento reducido; verifica también navegación por teclado y móvil.
- Usa el pnpm fijado en `package.json`. Ejecuta `pnpm typecheck`, `pnpm test`, `pnpm check:renderer` y `pnpm build` según el cambio; usa `pnpm test:e2e` para rutas críticas.
