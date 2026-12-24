'use client';

import { useState } from 'react';
import WebGLMenuField from '@/components/canvas/WebGLMenuField';
import Link from 'next/link';
import styles from './EducationModuleDock.module.css';

export type EducationModule = {
  code: string;
  name: string;
  purpose: string;
  scope: string;
  modules: string;
  status: 'verificado' | 'en desarrollo' | 'publicación declarada';
  href: string;
  external?: boolean;
};

/**
 * Registry visible from the Belentani OS shell.
 *
 * The numbers are copied from the verified project documentation and are
 * intentionally scoped: a page count is not presented as a qualification or
 * as proof that an external deployment is currently reachable.
 */
export const EDUCATION_MODULES: readonly EducationModule[] = [
  {
    code: 'EDU / 01',
    name: 'Manos Abiertas',
    purpose: 'Acogida, IA, Office y empleabilidad',
    scope: '8 módulos · 832 páginas de lección',
    modules: 'IA · Office · PT–ES · CV',
    status: 'verificado',
    href: 'https://manosabiertas-nine.vercel.app/',
    external: true,
  },
  {
    code: 'EDU / 02',
    name: 'SECURE-T',
    purpose: 'Seguridad defensiva e IA segura',
    scope: '4 programas canónicos · campus con laboratorios simulados',
    modules: 'Rutas · ejercicios · tutor · progreso',
    status: 'verificado',
    href: 'https://secure-t.vercel.app/',
    external: true,
  },
  {
    code: 'EDU / 03',
    name: 'Língua Aberta',
    purpose: 'Idiomas local-first y práctica sin conexión obligatoria',
    scope: '3 cursos · 11 unidades · 3 cuestionarios',
    modules: 'MIARA · quizzes · progreso · exportación JSON',
    status: 'en desarrollo',
    href: 'https://www.belentani.es/lingua-aberta/lectura/',
    external: true,
  },
  {
    code: 'EDU / 04',
    name: 'Belentani School',
    purpose: 'ESO, tutoría cultural y laboratorio',
    scope: '365 sesiones generadas · 7 áreas · 500 fichas de arcade',
    modules: 'Currículo · arcade · Office · Python',
    status: 'publicación declarada',
    href: 'https://belentani7.github.io/belentani-school-unificado/',
    external: true,
  },
  {
    code: 'EDU / 05',
    name: 'Open School',
    purpose: 'Currículum de formación abierta',
    scope: '1 curso publicado · 20 semanas documentadas',
    modules: 'Lecciones · quiz · laboratorio · rúbrica',
    status: 'publicación declarada',
    href: 'https://www.belentani.es/open-school/',
    external: true,
  },
  {
    code: 'EDU / 06',
    name: 'Campus Escritorio 7',
    purpose: 'Práctica aplicada con herramientas comunes',
    scope: '7 áreas · 24 ejercicios · exportación local',
    modules: 'Idiomas · web · full stack · UX',
    status: 'verificado',
    href: '/school#school-pathways',
  },
  {
    code: 'EDU / 07',
    name: 'UX Academy',
    purpose: 'Diseño de producto y vocabulario UX',
    scope: '1 curso compartido · 17 conceptos de glosario',
    modules: 'Método · glosario · artefactos',
    status: 'en desarrollo',
    href: 'https://www.belentani.es/ux-academy/',
    external: true,
  },
  {
    code: 'EDU / 08',
    name: 'Aula Aberta',
    purpose: 'Índice común y tutor de recuperación local',
    scope: '209 páginas · 193 documentos · 82 preguntas',
    modules: 'Rutas · tutor BM25 · quizzes · buscador',
    status: 'verificado',
    href: 'https://aula-aberta-x4q9yr.freebuff.site',
    external: true,
  },
];

function ModuleLink({ module }: { module: EducationModule }) {
  if (!module.href) return <span className={styles.note}>Acceso pendiente de publicación</span>;
  const label = `Abrir ${module.name}`;
  const className = styles.cardLink;
  if (module.external) {
    return (
      <a className={className} href={module.href} target="_blank" rel="noopener noreferrer">
        {label} <span aria-hidden="true">↗</span>
      </a>
    );
  }
  return <Link className={className} href={module.href}>{label} <span aria-hidden="true">↓</span></Link>;
}

function normalize(value: string) {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

export default function EducationModuleDock() {
  const [query, setQuery] = useState('');
  const terms = normalize(query.trim()).split(/\s+/);
  const results = EDUCATION_MODULES.filter(({ name, purpose, modules }) => {
    const text = normalize([name, purpose, modules].join(' '));
    return terms.every(term => ['ia', 'cv', 'ux'].includes(term)
      ? text.split(/[^a-z0-9]+/).includes(term)
      : text.includes(term));
  });
  return (
    <section className={`${styles.dock} webgl-menu-surface webgl-menu-open`} id="education-dock" aria-labelledby="education-dock-title">
      <WebGLMenuField tint="#83d6ba" variant={6} /><div className={styles.dockHeader}>
        <div>
          <p className={styles.kicker}>BELENTANI OS / EDUCACIÓN</p>
          <h2 id="education-dock-title">¿Qué quieres aprender?</h2>
        </div>
        <p className={styles.intro}>
          Los campus externos se abren en otra pestaña.
        </p>
      </div>
      <div className={styles.search}>
        <label htmlFor="course-search">Buscar cursos y campus</label>
        <input id="course-search" type="search" placeholder="Ej. Python" value={query}
          onChange={event => setQuery(event.target.value)} />
        <button type="button" onClick={() => {
          setQuery('');
          document.getElementById('course-search')?.focus();
        }}>Limpiar</button>
        <div className={styles.topics} role="group" aria-label="Filtrar por tema">
          {['Idiomas', 'IA', 'UX', 'Python', 'CV'].map(topic => (
            <button type="button" key={topic} aria-pressed={query === topic}
              onClick={() => setQuery(query === topic ? '' : topic)}>{topic}</button>
          ))}
        </div>
        <span role="status">{results.length ? `${results.length} de ${EDUCATION_MODULES.length} campus` : 'Sin resultados. Prueba otra materia o limpia la búsqueda.'}</span>
      </div>
      <div className={styles.grid}>
        {results.map((module) => (
          <article className={`${styles.card} webgl-content-node`} data-webgl-node key={module.code}>
            <div className={styles.cardTop}>
              <span>{module.code}</span>
              <span className={styles.status}>{module.status}</span>
            </div>
            <h3>{module.name}</h3>
            <p className={styles.purpose}>{module.purpose}</p>
            <p className={styles.scope}>{module.scope}</p>
            <p className={styles.modules}><span>MÓDULOS</span>{module.modules}</p>
            <ModuleLink module={module} />
          </article>
        ))}
      </div>
      <p className={styles.note}>
        Belentani OS es la entrada común. Los repositorios educativos siguen siendo independientes para conservar su contenido, sus pruebas y sus límites reales.
      </p>
    </section>
  );
}
