// Declaración mínima para lucide-react.
// El paquete instalado (1.78.0) no incluye el archivo de tipos que anuncia su
// package.json (dist/lucide-react.d.ts), así que `tsc --noEmit` falla con
// TS7016 al importar iconos. Esta declaración cubre solo los iconos que usa
// el proyecto; si se añaden más, hay que añadirlos aquí.
declare module 'lucide-react' {
  import type { SVGProps } from 'react';

  type Icon = (props: SVGProps<SVGSVGElement>) => JSX.Element;

  export const X: Icon;
  export const AlertCircle: Icon;
  export const RefreshCw: Icon;
}
