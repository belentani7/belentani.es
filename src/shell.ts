import { initI18n, mountLangSwitch, getLang } from './i18n';

export type PageId = 'artist' | 'universe' | 'lab';

declare global {
  interface Window {
    __belentani?: {
      page: PageId;
      lang: string;
      ready: boolean;
      webgl2: boolean;
      nodes?: number;
      metrics?: Record<string, number>;
    };
  }
}

/** Inicializa idioma, selector y el marcador de estado que usa la verificacion. */
export function bootShell(page: PageId): void {
  initI18n();

  const host = document.querySelector<HTMLElement>('#lang-switch');
  if (host) mountLangSwitch(host);

  const nav = document.querySelector<HTMLElement>('.site-nav');
  if (nav) {
    nav.querySelectorAll<HTMLAnchorElement>('a[data-page]').forEach((link) => {
      if (link.dataset.page === page) {
        link.setAttribute('aria-current', 'page');
      } else {
        link.removeAttribute('aria-current');
      }
    });
  }

  window.__belentani = {
    page,
    lang: getLang(),
    ready: false,
    webgl2: supportsWebGL2(),
  };

  document.addEventListener('langchange', () => {
    if (window.__belentani) window.__belentani.lang = getLang();
  });
}

export function markReady(extra: Partial<NonNullable<Window['__belentani']>> = {}): void {
  if (!window.__belentani) return;
  window.__belentani = { ...window.__belentani, ...extra, ready: true };
}

export function supportsWebGL2(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2');
    if (!gl) return false;
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return true;
  } catch {
    return false;
  }
}

export function prefersReducedMotion(): boolean {
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}
