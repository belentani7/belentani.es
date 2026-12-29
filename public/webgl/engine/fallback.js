// Fallback accesible cuando WebGL2 no está disponible o falla el contexto.

export function detectWebGL2() {
  if (typeof document === 'undefined') return false;
  let canvas = null;
  let gl = null;
  try {
    canvas = document.createElement('canvas');
    gl = canvas.getContext('webgl2');
    if (!gl) return false;
    const loseContext = gl.getExtension('WEBGL_lose_context');
    if (loseContext) loseContext.loseContext();
    return true;
  } catch (error) {
    return false;
  }
}

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

// options: { title, message, scenes: [{ title, alt }] }
export function showFallback(container, options = {}) {
  if (!container) return null;
  container.textContent = '';
  container.hidden = false;

  const wrapper = element('section', 'fallback');
  wrapper.setAttribute('role', 'status');
  wrapper.setAttribute('aria-live', 'polite');

  wrapper.appendChild(element('h2', 'fallback__title', options.title || 'Esta visualización necesita WebGL2'));
  wrapper.appendChild(
    element(
      'p',
      'fallback__message',
      options.message ||
        'Tu navegador o tu tarjeta gráfica no ofrecen WebGL2, así que las escenas 3D no se pueden dibujar. El resto de la página funciona con normalidad: abajo tienes la descripción textual de cada escena.'
    )
  );

  const scenes = Array.isArray(options.scenes) ? options.scenes : [];
  if (scenes.length) {
    wrapper.appendChild(element('h3', 'fallback__subtitle', 'Descripción de las escenas'));
    const list = element('ul', 'fallback__list');
    for (const scene of scenes) {
      const item = element('li', 'fallback__item');
      item.appendChild(element('strong', 'fallback__scene-title', scene.title || scene.id || 'Escena'));
      if (scene.alt) item.appendChild(element('p', 'fallback__scene-alt', scene.alt));
      list.appendChild(item);
    }
    wrapper.appendChild(list);
  }

  wrapper.appendChild(
    element(
      'p',
      'fallback__hint',
      'Si quieres ver las escenas, activa la aceleración por hardware en el navegador o prueba con una versión reciente de Chrome, Firefox o Safari.'
    )
  );

  container.appendChild(wrapper);
  return wrapper;
}
