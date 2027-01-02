'use client';

/**
 * Ruta dedicada del Estudio Alien: monta únicamente el laboratorio musical
 * (Web Audio) del subárbol estático /galactica, sin escena WebGL.
 */

import { useEffect, useRef } from 'react';

type GalacticaApi = {
  mode?: string;
  dispose?: () => void;
};

export default function EstudioAlienClient() {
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
    w.__GALACTICA_MODE__ = 'studio';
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

  return (
    <>
      <div
        style={{
          padding: '5.2rem 1.2rem 0.6rem',
          maxWidth: '62ch',
          margin: '0 auto',
        }}
      >
        <h1
          style={{
            fontFamily: '"Fraunces", Georgia, serif',
            fontSize: 'clamp(1.6rem, 4vw, 2.4rem)',
            margin: 0,
          }}
        >
          Estudio <span style={{ color: '#7cf2c4' }}>Alien</span>
        </h1>
        <p style={{ color: '#9a97a3', fontSize: '0.92rem', lineHeight: 1.7 }}>
          Laboratorio musical generativo del universo GALÁCTICA. Escribe un prompt, genera un
          arreglo determinista y exporta tu mezcla: todo se sintetiza en tu navegador con Web
          Audio — el cánon de JUDAS (Fa# menor · 76 BPM) expandido con escalas no humanas.
          Sin clave API, sin registro, sin peticiones externas.
        </p>
      </div>
      <div id="galactica-root" ref={ref} className="galactica-root" style={{ minHeight: '72dvh' }} />
    </>
  );
}
