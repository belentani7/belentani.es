'use client';

/**
 * Cargador del universo GALÁCTICA: monta el motor vanilla JS que vive en
 * /public/galactica (100% estático, sin impacto en el bundle del shell).
 * El script de módulo lleva un nonce para poder remontarse al volver a
 * la ruta (los módulos solo ejecutan una vez por URL y por documento).
 */

import { useEffect, useRef } from 'react';

type GalacticaApi = {
  mode?: string;
  dispose?: () => void;
};

export default function GalacticaClient() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const mount = crypto.randomUUID();
    root.dataset.mount = mount;

    const w = window as unknown as {
      __GALACTICA_MODE__?: string;
      GALACTICA?: GalacticaApi;
    };
    w.__GALACTICA_MODE__ = 'experience';
    // si quedó una instancia de una navegación anterior, se libera
    w.GALACTICA?.dispose?.();

    const style = document.createElement('link');
    style.rel = 'stylesheet';
    style.href = '/galactica/styles.css';
    document.head.appendChild(style);

    const script = document.createElement('script');
    script.type = 'module';
    script.src = `/galactica/js/main.js?mount=${mount}`;
    document.body.appendChild(script);

    return () => {
      delete root.dataset.mount;
      delete w.__GALACTICA_MODE__;
      script.remove();
      style.remove();
      w.GALACTICA?.dispose?.();
    };
  }, []);

  return <div id="galactica-root" ref={ref} className="galactica-root" />;
}
