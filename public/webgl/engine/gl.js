// Capa fina sobre WebGL2: contexto, programas, VAOs y dibujo.

export function createContext(canvas, options = {}) {
  const attributes = {
    alpha: false,
    antialias: options.antialias === true,
    depth: true,
    stencil: false,
    premultipliedAlpha: false,
    preserveDrawingBuffer: false,
    powerPreference: options.powerPreference || 'low-power',
    failIfMajorPerformanceCaveat: false,
  };
  let gl = null;
  try {
    gl = canvas.getContext('webgl2', attributes);
  } catch (error) {
    gl = null;
  }
  if (!gl && options.antialias !== false) {
    // Algunos drivers integrados rechazan la petición con antialias: reintento sin él.
    try {
      gl = canvas.getContext('webgl2', { ...attributes, antialias: false });
    } catch (error) {
      gl = null;
    }
  }
  return gl || null;
}

function compileShader(gl, type, source, label) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(shader) || 'error de compilación desconocido';
    gl.deleteShader(shader);
    throw new Error(`${label}: ${log}`);
  }
  return shader;
}

export function createProgram(gl, vertexSource, fragmentSource, label = 'programa') {
  const vertex = compileShader(gl, gl.VERTEX_SHADER, vertexSource, `${label} (vertex)`);
  const fragment = compileShader(gl, gl.FRAGMENT_SHADER, fragmentSource, `${label} (fragment)`);
  const program = gl.createProgram();
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  gl.deleteShader(vertex);
  gl.deleteShader(fragment);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    const log = gl.getProgramInfoLog(program) || 'error de enlazado desconocido';
    gl.deleteProgram(program);
    throw new Error(`${label}: ${log}`);
  }
  return program;
}

export function getUniformLocations(gl, program, names) {
  const locations = {};
  for (const name of names) {
    locations[name] = gl.getUniformLocation(program, name);
  }
  return locations;
}

// attributes: { aPosition: { data: Float32Array, size: 3 }, ... }
export function createVao(gl, program, attributes, indices = null) {
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);

  const buffers = [];
  let vertexCount = 0;
  for (const [name, attribute] of Object.entries(attributes)) {
    const location = gl.getAttribLocation(program, name);
    if (location < 0) continue;
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, attribute.data, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(location);
    gl.vertexAttribPointer(location, attribute.size, gl.FLOAT, false, 0, 0);
    buffers.push(buffer);
    if (!vertexCount) vertexCount = attribute.data.length / attribute.size;
  }

  let indexBuffer = null;
  let indexType = 0;
  let count = vertexCount;
  if (indices) {
    indexBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
    count = indices.length;
    indexType = indices instanceof Uint32Array ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT;
  }

  gl.bindVertexArray(null);
  return { vao, buffers, indexBuffer, count, indexType, indexed: Boolean(indices) };
}

export function drawMesh(gl, mesh, mode = null, count = null) {
  gl.bindVertexArray(mesh.vao);
  const drawMode = mode === null ? gl.TRIANGLES : mode;
  const amount = count === null ? mesh.count : count;
  if (mesh.indexed) {
    gl.drawElements(drawMode, amount, mesh.indexType, 0);
  } else {
    gl.drawArrays(drawMode, 0, amount);
  }
  gl.bindVertexArray(null);
}

export function disposeMesh(gl, mesh) {
  if (!mesh) return;
  if (mesh.vao) gl.deleteVertexArray(mesh.vao);
  for (const buffer of mesh.buffers || []) gl.deleteBuffer(buffer);
  if (mesh.indexBuffer) gl.deleteBuffer(mesh.indexBuffer);
}

export function disposeProgram(gl, program) {
  if (program) gl.deleteProgram(program);
}

export function setUniform3f(gl, location, value) {
  if (location) gl.uniform3f(location, value[0], value[1], value[2]);
}

export function setUniform1f(gl, location, value) {
  if (location) gl.uniform1f(location, value);
}
