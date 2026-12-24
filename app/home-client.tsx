'use client';

import { useTranslation } from '@/lib/i18n';
import GalaxyVoyage from '@/components/voyage/GalaxyVoyage';
import EducationModuleDock from '@/components/education/EducationModuleDock';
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
            <p className={styles.index}>02 / EL SENTIDO DE LA OBRA</p>
            <h2 id="human-becoming-title">HUMAN<br />{' '}<span>BECOMING</span></h2>
            <p className={styles.statement}>Una obra en desarrollo. Una voz que cambia de forma sin perder su origen.</p>
            <p className={styles.detail}>De São Paulo a Barcelona, Belentani une música, imagen y relato para explorar memoria, contradicción y transformación. THE JUDAS EXPERIENCE es una puerta a ese universo: una narrativa artística en la que los símbolos, los personajes y la música exploran la memoria y la transformación.</p>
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
            <a className="webgl-menu-node" data-webgl-node href="/omega-living.html"><span>04 / MUNDO RECUPERADO</span><strong>Entrar en OMEGA Living</strong><b aria-hidden="true">↗</b></a>
            <a className="webgl-menu-node" data-webgl-node href="/galeria"><span>05 / IMAGEN</span><strong>Explorar los mundos</strong><b aria-hidden="true">↗</b></a>
            <a className="webgl-menu-node" data-webgl-node href="/ai-lab"><span>06 / EXPERIMENTACIÓN</span><strong>Entrar en el laboratorio</strong><b aria-hidden="true">↗</b></a>
            <a className="webgl-menu-node" data-webgl-node href="/zion/index.html"><span>07 / ERA III</span><strong>Entrar en ZION</strong><b aria-hidden="true">↗</b></a>
            <a className="webgl-menu-node" data-webgl-node href="/eras.html"><span>08 / TRILOGÍA</span><strong>Recorrer las tres eras</strong><b aria-hidden="true">↗</b></a>
          </nav>
          <EducationModuleDock />
          <div id="proyectos" className={styles.ecosystem}>
            <p className={styles.index}>04 / MÁS ALLÁ DE LA OBRA</p>
            <h2>BELENTANI OS: una capa común, distintas identidades.</h2>
            <p className={styles.detail}>BELENTANI es ahora la identidad y el sistema operativo web WebGL que conecta música, imagen, educación y herramientas. Cada proyecto conserva su propósito, su código y sus límites; los personajes de JUDAS pertenecen al universo de ficción.</p>
            <nav className={`${styles.routes} webgl-menu-surface webgl-menu-nodes`} aria-label="Proyectos del ecosistema Belentani"><WebGLMenuField tint="#b9a4ff" variant={8} />
              <a className="webgl-menu-node" data-webgl-node href="https://judas-experience.vercel.app/"><span>01 / EXPERIENCIA ARTÍSTICA</span><strong>THE JUDAS EXPERIENCE</strong><b aria-hidden="true">↗</b></a>
              <a className="webgl-menu-node" data-webgl-node href="https://belentani-portfolio.vercel.app/"><span>02 / PERFIL PROFESIONAL</span><strong>Portfolio de Pedro Belentani</strong><b aria-hidden="true">↗</b></a>
              <a className="webgl-menu-node" data-webgl-node href="https://www.belentani.es/lingua-aberta/lectura/"><span>03 / EDUCACIÓN</span><strong>Lingua Aberta</strong><b aria-hidden="true">↗</b></a>
              <a className="webgl-menu-node" data-webgl-node href="#education-dock"><span>04 / FORMACIÓN</span><strong>Buscar cursos</strong><b aria-hidden="true">↗</b></a>
              <a className="webgl-menu-node" data-webgl-node href="/noiacore"><span>05 / INGENIERÍA</span><strong>Consultoría NOIACORE</strong><b aria-hidden="true">↗</b></a>
              <a className="webgl-menu-node" data-webgl-node href="/studio-creativo"><span>06 / CREACIÓN</span><strong>Estudio creativo</strong><b aria-hidden="true">↗</b></a>
            </nav>
          </div>
          <p className={styles.signature}>{t('home.hero.title')} <span aria-hidden="true">·</span> {t('home.hero.sub')}</p>
        </div>
      </section>
    </main>
  );
}
