'use client';

import Link from 'next/link';
import { useTranslation } from '@/lib/i18n';
import GalaxyVoyage from '@/components/voyage/GalaxyVoyage';
import styles from './HumanBecoming.module.css';

export default function HomeClient() {
  return (
    <>
      <GalaxyVoyage />
      <section className={styles.scene} aria-labelledby="human-becoming-title">
        <div className={styles.light} aria-hidden="true" />
        <div className={styles.inner}>
          <div className={styles.heading}>
            <p className={styles.index}>02 / EL SENTIDO DE LA OBRA</p>
            <h2 id="human-becoming-title">HUMAN<br />{' '}<span>BECOMING</span></h2>
            <p className={styles.statement}>Una historia en desarrollo. Una voz que cambia de forma sin perder su origen.</p>
            <p className={styles.detail}>De São Paulo a Barcelona, Belentani une música, imagen y relato para explorar memoria, contradicción y transformación. JUDAS es una puerta a ese universo.</p>
          </div>
          <div className={styles.constellation} aria-label="Tres símbolos de la obra: Espejo, Llave y Diamante">
            <span className={styles.ring} aria-hidden="true" />
            <div className={styles.symbol}><span aria-hidden="true">◈</span><strong>Espejo</strong><small>IDENTIDAD</small></div>
            <div className={styles.symbol}><span aria-hidden="true">✦</span><strong>Llave</strong><small>UMBRAL</small></div>
            <div className={styles.symbol}><span aria-hidden="true">◇</span><strong>Diamante</strong><small>TRANSFORMACIÓN</small></div>
          </div>
          <nav className={styles.routes} aria-label="Recorrer la obra">
            <a href="/lore"><span>01 / RELATO</span><strong>Entrar en el lore</strong><b aria-hidden="true">↗</b></a>
            <a href="/musica"><span>02 / SONIDO</span><strong>Escuchar la obra</strong><b aria-hidden="true">↗</b></a>
            <a href="/artista"><span>03 / PERSONA</span><strong>Conocer al artista</strong><b aria-hidden="true">↗</b></a>
            <a href="/omega-living.html"><span>04 / MUNDO RECUPERADO</span><strong>Entrar en OMEGA Living</strong><b aria-hidden="true">↗</b></a>
          </nav>
          <p className={styles.signature}>{t('home.hero.title')} <span aria-hidden="true">·</span> {t('home.hero.sub')}</p>
        </div>
      </section>
      <section className={styles.feature} aria-labelledby="judas-era-title">
        <div><p className={styles.kicker}>ERA NARRATIVA</p><h2 id="judas-era-title">The Judas Experience</h2></div>
        <div><p>El espejo, la traición y el retorno. Una obra de ficción que conecta música, símbolos y relatos.</p><Link href="/judas-era">Descubrir la era ↗</Link></div>
      </section>
      <section className={styles.feature} aria-labelledby="world-title">
        <div><p className={styles.kicker}>ARTE DIGITAL</p><h2 id="world-title">Universos</h2></div>
        <div><p>Recorre las escenas de la obra cuando quieras, sin interrumpir la música.</p><Link href="/galaxia">Entrar en la galaxia ↗</Link><Link href="/lore">Leer el relato ↗</Link></div>
      </section>
      <footer className={styles.header}><span>BELENTANI</span><nav aria-label="Redes oficiales"><a href="https://www.youtube.com/@belentani">YouTube</a><a href="https://www.instagram.com/belentani_/">Instagram</a></nav></footer>
    </main>
  );
}
