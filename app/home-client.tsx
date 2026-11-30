import Link from 'next/link';
import styles from './ArtistEditorial.module.css';

export default function HomeClient() {
  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <Link href="/" className={styles.brand}>BELENTANI</Link>
        <nav aria-label="Navegación principal"><Link href="/musica">Música</Link><Link href="/artista">El artista</Link><Link href="/prensa">Contacto</Link></nav>
      </header>
      <section className={styles.hero} aria-labelledby="artist-title">
        <p className={styles.kicker}>SÃO PAULO / BARCELONA</p>
        <h1 id="artist-title">BELENTANI</h1>
        <p className={styles.lead}>La música como origen.</p>
        <div className={styles.actions}><a className={styles.primary} href="https://open.spotify.com/artist/2bU5Ir70YHHuUnq2f3WCYl">Escuchar en Spotify ↗</a><Link href="/musica">Discografía</Link></div>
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
