'use client';

import Link from 'next/link';
import { useTranslation } from '@/lib/i18n';
import GalaxyVoyage from '@/components/voyage/GalaxyVoyage';
import WebGLMenuField from '@/components/canvas/WebGLMenuField';
import styles from './HumanBecoming.module.css';

export default function HomeClient() {
  const { t } = useTranslation();
  return (
    <main id="main-content">
      <GalaxyVoyage embedded cinematicEntry />
      <section className={styles.scene} aria-labelledby="human-becoming-title">
        <div className={styles.light} aria-hidden="true" />
        <div className={styles.inner}>
          <div className={styles.heading}>
            <p className={styles.index}>02 / BELENTANI</p>
            <h2 id="human-becoming-title">HUMAN<br />{' '}<span>BECOMING</span></h2>
            <p className={styles.statement}>São Paulo · Barcelona</p>
            <p className={styles.detail}>En JUDAS, Pedro da el beso. La canción empieza justo después.</p>
          </div>
          <div className={styles.constellation} aria-label="Tres símbolos de la obra: Espejo, Llave y Diamante">
            <span className={styles.ring} aria-hidden="true" />
            <a className={styles.symbol} href="/lore#espejo" aria-label="El espejo: identidad"><span aria-hidden="true">◈</span><strong>Espejo</strong><small>IDENTIDAD</small></a>
            <a className={styles.symbol} href="/lore#llave" aria-label="La llave: umbral"><span aria-hidden="true">✦</span><strong>Llave</strong><small>UMBRAL</small></a>
            <a className={styles.symbol} href="/galeria" aria-label="Diamante: explorar la galería de mundos"><span aria-hidden="true">◇</span><strong>Diamante</strong><small>TRANSFORMACIÓN</small></a>
          </div>
          <nav className={`${styles.routes} webgl-menu-surface webgl-menu-nodes`} aria-label="Recorrer la obra"><WebGLMenuField tint="#ff315b" variant={7} />
            <a className="webgl-menu-node" data-webgl-node href="/lore"><span>01 / RELATO</span><strong>Entrar en el lore</strong><b aria-hidden="true">↗</b></a>
            <a className="webgl-menu-node" data-webgl-node href="/musica"><span>02 / SONIDO</span><strong>Escuchar la obra</strong><b aria-hidden="true">↗</b></a>
            <a className="webgl-menu-node" data-webgl-node href="/artista"><span>03 / PERSONA</span><strong>Conocer al artista</strong><b aria-hidden="true">↗</b></a>
            <a className="webgl-menu-node" data-webgl-node href="/omega-living.html"><span>04 / ERA V</span><strong>Entrar en OMEGA Living</strong><b aria-hidden="true">↗</b></a>
            <a className="webgl-menu-node" data-webgl-node href="/galeria"><span>05 / IMAGEN</span><strong>Explorar los mundos</strong><b aria-hidden="true">↗</b></a>
            <Link prefetch={false} className="webgl-menu-node" data-webgl-node href="/judas"><span>06 / ERA IV</span><strong>The Judas Experience</strong><b aria-hidden="true">↗</b></Link>
            <a className="webgl-menu-node" data-webgl-node href="/zion/index.html"><span>07 / ERA III</span><strong>Entrar en ZION</strong><b aria-hidden="true">↗</b></a>
            <a className="webgl-menu-node" data-webgl-node href="/eras.html"><span>08 / TRILOGÍA</span><strong>Recorrer las tres eras</strong><b aria-hidden="true">↗</b></a>
          </nav>
          <p className={styles.signature}>{t('home.hero.title')} <span aria-hidden="true">·</span> {t('home.hero.sub')}</p>
        </div>
      </section>
    </main>
  );
}
