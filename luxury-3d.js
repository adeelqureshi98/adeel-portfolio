/* ============================================================================
   MUHAMMAD ADEEL — LUXURY 3D WEBGL ENGINE (zero dependencies)
   Renders a light-theme "Maison Champagne" 3D tourbillon sculpture:
   - Sculpted brushed-gold torus knot (p=2, q=3) with studio reflection shader
   - Two interlocking beveled astrolabe rings
   - Orbiting faceted champagne crystal octahedra
   - Depth-layered golden dust bokeh particles
   Scroll-choreographed keyframes keep text readability crisp on every section.
   ============================================================================ */
(function () {
  "use strict";

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduceMotion) return;

  var canvas = document.getElementById("glStage");
  if (!canvas) return;

  var gl = canvas.getContext("webgl", {
    alpha: true,
    antialias: true,
    powerPreference: "high-performance",
    premultipliedAlpha: false
  }) || canvas.getContext("experimental-webgl", { alpha: true, antialias: true });

  if (!gl) {
    canvas.style.display = "none";
    return;
  }

  var isMobile = window.matchMedia("(max-width: 768px)").matches;
  var dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2);

  /* ---------- Minimal Mat4 / Vec3 math ---------- */
  function mat4Identity() {
    return new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
  }
  function mat4Mul(a, b) {
    var o = new Float32Array(16);
    for (var i = 0; i < 4; i++) {
      var b0 = b[i * 4], b1 = b[i * 4 + 1], b2 = b[i * 4 + 2], b3 = b[i * 4 + 3];
      o[i * 4]     = a[0] * b0 + a[4] * b1 + a[8] * b2  + a[12] * b3;
      o[i * 4 + 1] = a[1] * b0 + a[5] * b1 + a[9] * b2  + a[13] * b3;
      o[i * 4 + 2] = a[2] * b0 + a[6] * b1 + a[10] * b2 + a[14] * b3;
      o[i * 4 + 3] = a[3] * b0 + a[7] * b1 + a[11] * b2 + a[15] * b3;
    }
    return o;
  }
  function mat4Perspective(fov, aspect, near, far) {
    var f = 1 / Math.tan(fov / 2), nf = 1 / (near - far);
    return new Float32Array([
      f / aspect, 0, 0, 0,
      0, f, 0, 0,
      0, 0, (far + near) * nf, -1,
      0, 0, 2 * far * near * nf, 0
    ]);
  }
  function mat4Translate(x, y, z) {
    var m = mat4Identity();
    m[12] = x; m[13] = y; m[14] = z;
    return m;
  }
  function mat4Scale(s) {
    var m = mat4Identity();
    m[0] = s; m[5] = s; m[10] = s;
    return m;
  }
  function mat4RotX(a) {
    var c = Math.cos(a), s = Math.sin(a);
    return new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]);
  }
  function mat4RotY(a) {
    var c = Math.cos(a), s = Math.sin(a);
    return new Float32Array([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]);
  }
  function mat4RotZ(a) {
    var c = Math.cos(a), s = Math.sin(a);
    return new Float32Array([c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
  }
  function normalMatFromMat4(m) {
    // Upper-left 3x3 inverse transpose (works for uniform scale + rotation)
    var a00 = m[0], a01 = m[1], a02 = m[2];
    var a10 = m[4], a11 = m[5], a12 = m[6];
    var a20 = m[8], a21 = m[9], a22 = m[10];
    var b01 = a22 * a11 - a12 * a21;
    var b11 = -a22 * a10 + a12 * a20;
    var b21 = a21 * a10 - a11 * a20;
    var det = a00 * b01 + a01 * b11 + a02 * b21;
    if (!det) return new Float32Array([1, 0, 0, 0, 1, 0, 0, 0, 1]);
    det = 1 / det;
    return new Float32Array([
      b01 * det, (-a22 * a01 + a02 * a21) * det, (a12 * a01 - a02 * a11) * det,
      b11 * det, (a22 * a00 - a02 * a20) * det,  (-a12 * a00 + a02 * a10) * det,
      b21 * det, (-a21 * a00 + a01 * a20) * det, (a11 * a00 - a01 * a10) * det
    ]);
  }
  function vecNorm(v) {
    var l = Math.hypot(v[0], v[1], v[2]) || 1;
    return [v[0] / l, v[1] / l, v[2] / l];
  }
  function vecCross(a, b) {
    return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  }
  function vecSub(a, b) {
    return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  }

  /* ---------- Shaders ---------- */
  function compile(type, src) {
    var s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      console.warn("WebGL shader error:", gl.getShaderInfoLog(s));
      return null;
    }
    return s;
  }
  function createProgram(vsSrc, fsSrc) {
    var vs = compile(gl.VERTEX_SHADER, vsSrc);
    var fs = compile(gl.FRAGMENT_SHADER, fsSrc);
    if (!vs || !fs) return null;
    var p = gl.createProgram();
    gl.attachShader(p, vs);
    gl.attachShader(p, fs);
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      console.warn("WebGL link error:", gl.getProgramInfoLog(p));
      return null;
    }
    return p;
  }

  // Luxury brushed champagne-gold & crystal PBR-style shader
  var meshVS = [
    "attribute vec3 aPos;",
    "attribute vec3 aNorm;",
    "uniform mat4 uProj;",
    "uniform mat4 uModel;",
    "uniform mat3 uNormMat;",
    "varying vec3 vWorldPos;",
    "varying vec3 vNorm;",
    "void main(){",
    "  vec4 wp = uModel * vec4(aPos, 1.0);",
    "  vWorldPos = wp.xyz;",
    "  vNorm = normalize(uNormMat * aNorm);",
    "  gl_Position = uProj * wp;",
    "}"
  ].join("\n");

  var meshFS = [
    "precision mediump float;",
    "varying vec3 vWorldPos;",
    "varying vec3 vNorm;",
    "uniform vec3 uCamPos;",
    "uniform vec3 uBaseColor;",
    "uniform vec3 uRimColor;",
    "uniform float uMetalness;",
    "uniform float uRoughness;",
    "uniform float uAlpha;",
    "uniform float uTime;",
    "void main(){",
    "  vec3 N = normalize(vNorm);",
    "  vec3 V = normalize(uCamPos - vWorldPos);",
    "  vec3 R = reflect(-V, N);",
    "  // Procedural luxury studio softbox environment",
    "  float band1 = smoothstep(0.15, 0.85, sin(R.y * 5.2 + R.x * 2.1 + uTime * 0.25) * 0.5 + 0.5);",
    "  float band2 = smoothstep(0.35, 0.98, cos(R.x * 4.0 - R.z * 3.0) * 0.5 + 0.5);",
    "  vec3 envWarm = vec3(1.00, 0.95, 0.84);",
    "  vec3 envIvory = vec3(0.99, 0.97, 0.94);",
    "  vec3 envBronze = vec3(0.56, 0.36, 0.12);",
    "  vec3 envCol = mix(envBronze, envWarm, clamp(R.y * 0.5 + 0.52, 0.0, 1.0));",
    "  envCol = mix(envCol, envIvory, band1 * 0.55 + band2 * 0.35);",
    "  // Key, fill and rim lights",
    "  vec3 L1 = normalize(vec3(0.62, 0.72, 0.82));",
    "  vec3 L2 = normalize(vec3(-0.78, 0.25, 0.45));",
    "  vec3 L3 = normalize(vec3(0.15, -0.75, 0.65));",
    "  float diff1 = max(dot(N, L1), 0.0);",
    "  float diff2 = max(dot(N, L2), 0.0);",
    "  float shin = mix(110.0, 18.0, uRoughness);",
    "  float spec1 = pow(max(dot(N, normalize(L1 + V)), 0.0), shin);",
    "  float spec2 = pow(max(dot(N, normalize(L2 + V)), 0.0), shin * 0.55);",
    "  float spec3 = pow(max(dot(N, normalize(L3 + V)), 0.0), shin * 0.4);",
    "  float fres = pow(1.0 - max(dot(N, V), 0.0), 2.8);",
    "  // Combine metallic & dielectric response tuned for bright ivory canvas",
    "  vec3 diffuse = uBaseColor * (0.48 + diff1 * 0.55 + diff2 * 0.28);",
    "  vec3 metalRefl = envCol * mix(vec3(1.0), uBaseColor * 1.18, 0.62);",
    "  vec3 col = mix(diffuse, metalRefl, uMetalness);",
    "  col += vec3(1.0, 0.96, 0.85) * spec1 * (0.85 + uMetalness * 0.55);",
    "  col += vec3(0.98, 0.93, 0.96) * spec2 * 0.34;",
    "  col += uRimColor * spec3 * 0.42;",
    "  col = mix(col, uRimColor, fres * 0.48);",
    "  // Gentle highlight roll-off so gold stays luminous and jewel-like",
    "  col = col / (col + vec3(0.65)) * 1.52;",
    "  gl_FragColor = vec4(clamp(col, 0.0, 1.0), uAlpha);",
    "}"
  ].join("\n");

  // Bokeh gold dust particle shader
  var ptVS = [
    "attribute vec3 aPos;",
    "attribute float aSize;",
    "attribute float aPhase;",
    "uniform mat4 uProj;",
    "uniform mat4 uView;",
    "uniform float uTime;",
    "uniform float uDpr;",
    "varying float vAlpha;",
    "void main(){",
    "  vec3 p = aPos;",
    "  p.y = mod(p.y + uTime * (0.14 + fract(aPhase * 3.17) * 0.16) + 9.0, 18.0) - 9.0;",
    "  p.x += sin(uTime * 0.35 + aPhase * 6.28) * 0.45;",
    "  p.z += cos(uTime * 0.28 + aPhase * 5.13) * 0.35;",
    "  vec4 vp = uView * vec4(p, 1.0);",
    "  gl_Position = uProj * vp;",
    "  float dist = max(-vp.z, 1.5);",
    "  gl_PointSize = clamp((aSize * 28.0 * uDpr) / dist, 1.5, 26.0 * uDpr);",
    "  float twinkle = 0.62 + 0.38 * sin(uTime * 1.6 + aPhase * 12.0);",
    "  float fadeY = smoothstep(-9.0, -6.5, p.y) * smoothstep(9.0, 6.5, p.y);",
    "  vAlpha = twinkle * fadeY * 0.72;",
    "}"
  ].join("\n");

  var ptFS = [
    "precision mediump float;",
    "varying float vAlpha;",
    "void main(){",
    "  vec2 uv = gl_PointCoord - vec2(0.5);",
    "  float d = length(uv);",
    "  if (d > 0.5) discard;",
    "  float glow = smoothstep(0.5, 0.02, d);",
    "  vec3 col = mix(vec3(0.86, 0.59, 0.14), vec3(1.0, 0.96, 0.84), smoothstep(0.32, 0.0, d));",
    "  gl_FragColor = vec4(col, glow * glow * vAlpha);",
    "}"
  ].join("\n");

  var meshProg = createProgram(meshVS, meshFS);
  var ptProg = createProgram(ptVS, ptFS);
  if (!meshProg || !ptProg) {
    canvas.style.display = "none";
    return;
  }

  /* ---------- Geometry builders ---------- */
  function createMesh(positions, normals, indices) {
    var posBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(positions), gl.STATIC_DRAW);

    var normBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, normBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(normals), gl.STATIC_DRAW);

    var idxBuf = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idxBuf);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(indices), gl.STATIC_DRAW);

    return { pos: posBuf, norm: normBuf, idx: idxBuf, count: indices.length };
  }

  // Smooth sculpted torus knot (p=2, q=3)
  function buildTorusKnot(p, q, R, tube, segsU, segsV) {
    function knotPoint(u) {
      var cu = Math.cos(u), su = Math.sin(u);
      var qpu = (q / p) * u;
      var cqu = Math.cos(qpu), squ = Math.sin(qpu);
      var r = R * (2 + cqu) * 0.42;
      return [r * cu, r * su, R * 0.48 * squ];
    }
    var positions = [], normals = [], indices = [];
    for (var i = 0; i <= segsU; i++) {
      var u = (i / segsU) * p * Math.PI * 2;
      var P = knotPoint(u);
      var Pnext = knotPoint(u + 0.01);
      var T = vecNorm(vecSub(Pnext, P));
      var Nref = Math.abs(T[2]) < 0.9 ? [0, 0, 1] : [0, 1, 0];
      var B = vecNorm(vecCross(T, Nref));
      var N = vecNorm(vecCross(B, T));
      for (var j = 0; j <= segsV; j++) {
        var v = (j / segsV) * Math.PI * 2;
        var cv = Math.cos(v), sv = Math.sin(v);
        // Subtle architectural fluting along the tube
        var flute = 1.0 + 0.075 * Math.cos(v * 6.0);
        var rad = tube * flute;
        var nx = N[0] * cv + B[0] * sv;
        var ny = N[1] * cv + B[1] * sv;
        var nz = N[2] * cv + B[2] * sv;
        positions.push(P[0] + nx * rad, P[1] + ny * rad, P[2] + nz * rad);
        normals.push(nx, ny, nz);
      }
    }
    var stride = segsV + 1;
    for (var i = 0; i < segsU; i++) {
      for (var j = 0; j < segsV; j++) {
        var a = i * stride + j;
        var b = (i + 1) * stride + j;
        var c = (i + 1) * stride + j + 1;
        var d = i * stride + j + 1;
        indices.push(a, b, d, b, c, d);
      }
    }
    return createMesh(positions, normals, indices);
  }

  // Sleek beveled torus ring (astrolabe / tourbillon ring)
  function buildTorus(R, tube, segsU, segsV) {
    var positions = [], normals = [], indices = [];
    for (var i = 0; i <= segsU; i++) {
      var u = (i / segsU) * Math.PI * 2;
      var cu = Math.cos(u), su = Math.sin(u);
      for (var j = 0; j <= segsV; j++) {
        var v = (j / segsV) * Math.PI * 2;
        var cv = Math.cos(v), sv = Math.sin(v);
        var x = (R + tube * cv) * cu;
        var y = (R + tube * cv) * su;
        var z = tube * sv * 1.4; // subtle luxury band bevel
        positions.push(x, y, z);
        var nn = vecNorm([cv * cu, cv * su, sv * 0.72]);
        normals.push(nn[0], nn[1], nn[2]);
      }
    }
    var stride = segsV + 1;
    for (var i = 0; i < segsU; i++) {
      for (var j = 0; j < segsV; j++) {
        var a = i * stride + j;
        var b = (i + 1) * stride + j;
        var c = (i + 1) * stride + j + 1;
        var d = i * stride + j + 1;
        indices.push(a, b, d, b, c, d);
      }
    }
    return createMesh(positions, normals, indices);
  }

  // Flat-shaded crystal octahedron (faceted sparkle)
  function buildCrystal(radius, stretchY) {
    var verts = [
      [0, radius * stretchY, 0],
      [radius, 0, 0],
      [0, 0, radius],
      [-radius, 0, 0],
      [0, 0, -radius],
      [0, -radius * stretchY, 0]
    ];
    var faces = [
      [0, 2, 1], [0, 3, 2], [0, 4, 3], [0, 1, 4],
      [5, 1, 2], [5, 2, 3], [5, 3, 4], [5, 4, 1]
    ];
    var positions = [], normals = [], indices = [];
    faces.forEach(function (f, i) {
      var a = verts[f[0]], b = verts[f[1]], c = verts[f[2]];
      var n = vecNorm(vecCross(vecSub(b, a), vecSub(c, a)));
      positions.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
      normals.push(n[0], n[1], n[2], n[0], n[1], n[2], n[0], n[1], n[2]);
      indices.push(i * 3, i * 3 + 1, i * 3 + 2);
    });
    return createMesh(positions, normals, indices);
  }

  var knotMesh = buildTorusKnot(2, 3, 1.85, 0.29, isMobile ? 96 : 150, isMobile ? 16 : 24);
  var ringOuter = buildTorus(3.15, 0.048, isMobile ? 64 : 112, 14);
  var ringInner = buildTorus(2.62, 0.032, isMobile ? 64 : 96, 12);
  var crystalMesh = buildCrystal(0.28, 1.48);

  // Orbiting crystals data
  var crystals = [];
  var crystalCount = isMobile ? 4 : 7;
  for (var ci = 0; ci < crystalCount; ci++) {
    crystals.push({
      radius: 2.95 + (ci % 3) * 0.72,
      speed: (0.14 + (ci % 4) * 0.04) * (ci % 2 === 0 ? 1 : -1),
      angle: (ci / crystalCount) * Math.PI * 2,
      yAmp: 0.7 + (ci % 3) * 0.45,
      scale: 0.55 + (ci % 3) * 0.28,
      spin: 0.45 + (ci % 4) * 0.22
    });
  }

  // Particles
  var ptCount = isMobile ? 55 : 130;
  var ptPos = new Float32Array(ptCount * 3);
  var ptSize = new Float32Array(ptCount);
  var ptPhase = new Float32Array(ptCount);
  for (var pi = 0; pi < ptCount; pi++) {
    ptPos[pi * 3] = (Math.random() - 0.5) * 18;
    ptPos[pi * 3 + 1] = (Math.random() - 0.5) * 18;
    ptPos[pi * 3 + 2] = -2 - Math.random() * 11;
    ptSize[pi] = 0.8 + Math.random() * 2.4;
    ptPhase[pi] = Math.random();
  }
  var ptPosBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, ptPosBuf);
  gl.bufferData(gl.ARRAY_BUFFER, ptPos, gl.STATIC_DRAW);
  var ptSizeBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, ptSizeBuf);
  gl.bufferData(gl.ARRAY_BUFFER, ptSize, gl.STATIC_DRAW);
  var ptPhaseBuf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, ptPhaseBuf);
  gl.bufferData(gl.ARRAY_BUFFER, ptPhase, gl.STATIC_DRAW);

  /* ---------- Uniform / Attrib locations ---------- */
  var mLoc = {
    aPos: gl.getAttribLocation(meshProg, "aPos"),
    aNorm: gl.getAttribLocation(meshProg, "aNorm"),
    uProj: gl.getUniformLocation(meshProg, "uProj"),
    uModel: gl.getUniformLocation(meshProg, "uModel"),
    uNormMat: gl.getUniformLocation(meshProg, "uNormMat"),
    uCamPos: gl.getUniformLocation(meshProg, "uCamPos"),
    uBaseColor: gl.getUniformLocation(meshProg, "uBaseColor"),
    uRimColor: gl.getUniformLocation(meshProg, "uRimColor"),
    uMetalness: gl.getUniformLocation(meshProg, "uMetalness"),
    uRoughness: gl.getUniformLocation(meshProg, "uRoughness"),
    uAlpha: gl.getUniformLocation(meshProg, "uAlpha"),
    uTime: gl.getUniformLocation(meshProg, "uTime")
  };
  var pLoc = {
    aPos: gl.getAttribLocation(ptProg, "aPos"),
    aSize: gl.getAttribLocation(ptProg, "aSize"),
    aPhase: gl.getAttribLocation(ptProg, "aPhase"),
    uProj: gl.getUniformLocation(ptProg, "uProj"),
    uView: gl.getUniformLocation(ptProg, "uView"),
    uTime: gl.getUniformLocation(ptProg, "uTime"),
    uDpr: gl.getUniformLocation(ptProg, "uDpr")
  };

  /* ---------- Resize ---------- */
  var width = 1, height = 1, proj = mat4Identity();
  function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
    proj = mat4Perspective((44 * Math.PI) / 180, width / Math.max(height, 1), 0.1, 60);
  }
  resize();
  window.addEventListener("resize", resize);

  /* ---------- Pointer & scroll state ---------- */
  var mx = 0, my = 0, smx = 0, smy = 0;
  var scrollNorm = 0, sScroll = 0;
  window.addEventListener("pointermove", function (e) {
    mx = (e.clientX / Math.max(width, 1)) * 2 - 1;
    my = (e.clientY / Math.max(height, 1)) * 2 - 1;
  }, { passive: true });
  function updateScrollTarget() {
    var max = document.documentElement.scrollHeight - window.innerHeight;
    scrollNorm = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
  }
  window.addEventListener("scroll", updateScrollTarget, { passive: true });
  updateScrollTarget();

  // Choreographed keyframe positions across the page (x, y, z, scale, alpha)
  var keyframes = [
    { p: 0.00, x: 0.0,  y: -0.35, z: -8.6, s: 1.08, a: 0.38 }, // Hero — frames behind showreel & wordmark cleanly
    { p: 0.14, x: 3.1,  y: 0.25,  z: -9.8, s: 0.90, a: 0.34 }, // ERP — drifts right
    { p: 0.28, x: -3.2, y: 0.05,  z: -10.0, s: 0.92, a: 0.32 }, // Services — left counterbalance
    { p: 0.46, x: 0.0,  y: -0.2,  z: -11.4, s: 0.85, a: 0.22 }, // Work film-strip — subtle depth
    { p: 0.64, x: 3.4,  y: 0.15,  z: -10.2, s: 0.90, a: 0.30 }, // Websites / Apps
    { p: 0.82, x: -3.1, y: 0.20,  z: -10.0, s: 0.88, a: 0.30 }, // Reviews / Writing
    { p: 1.00, x: 0.0,  y: 0.15,  z: -8.6, s: 1.06, a: 0.42 }  // CTA & Contact finale
  ];
  function sampleKF(p) {
    for (var i = 0; i < keyframes.length - 1; i++) {
      var k0 = keyframes[i], k1 = keyframes[i + 1];
      if (p >= k0.p && p <= k1.p) {
        var t = (p - k0.p) / (k1.p - k0.p);
        t = t * t * (3 - 2 * t); // smoothstep
        return {
          x: k0.x + (k1.x - k0.x) * t,
          y: k0.y + (k1.y - k0.y) * t,
          z: k0.z + (k1.z - k0.z) * t,
          s: k0.s + (k1.s - k0.s) * t,
          a: k0.a + (k1.a - k0.a) * t
        };
      }
    }
    return keyframes[keyframes.length - 1];
  }

  function drawMesh(mesh, model, opts) {
    gl.bindBuffer(gl.ARRAY_BUFFER, mesh.pos);
    gl.enableVertexAttribArray(mLoc.aPos);
    gl.vertexAttribPointer(mLoc.aPos, 3, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ARRAY_BUFFER, mesh.norm);
    gl.enableVertexAttribArray(mLoc.aNorm);
    gl.vertexAttribPointer(mLoc.aNorm, 3, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, mesh.idx);

    gl.uniformMatrix4fv(mLoc.uModel, false, model);
    gl.uniformMatrix3fv(mLoc.uNormMat, false, normalMatFromMat4(model));
    gl.uniform3f(mLoc.uBaseColor, opts.base[0], opts.base[1], opts.base[2]);
    gl.uniform3f(mLoc.uRimColor, opts.rim[0], opts.rim[1], opts.rim[2]);
    gl.uniform1f(mLoc.uMetalness, opts.metal);
    gl.uniform1f(mLoc.uRoughness, opts.rough);
    gl.uniform1f(mLoc.uAlpha, opts.alpha);

    gl.drawElements(gl.TRIANGLES, mesh.count, gl.UNSIGNED_SHORT, 0);
  }

  /* ---------- Render loop ---------- */
  var rafId = null;
  var tStart = performance.now();
  var running = true;

  function render(now) {
    if (!running) return;
    rafId = requestAnimationFrame(render);

    var t = (now - tStart) * 0.001;
    smx += (mx - smx) * 0.045;
    smy += (my - smy) * 0.045;
    sScroll += (scrollNorm - sScroll) * 0.055;

    var kf = sampleKF(sScroll);
    var scaleFactor = isMobile ? kf.s * 0.72 : kf.s;
    var posX = (isMobile ? kf.x * 0.25 : kf.x) + smx * 0.35;
    var posY = kf.y - smy * 0.24 + Math.sin(t * 0.6) * 0.14;

    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.enable(gl.DEPTH_TEST);
    gl.depthMask(true);
    gl.enable(gl.CULL_FACE);
    gl.cullFace(gl.BACK);

    // Master sculpture transform
    var root = mat4Mul(
      mat4Translate(posX, posY, kf.z),
      mat4Scale(scaleFactor)
    );

    gl.useProgram(meshProg);
    gl.uniformMatrix4fv(mLoc.uProj, false, proj);
    gl.uniform3f(mLoc.uCamPos, 0, 0, 0);
    gl.uniform1f(mLoc.uTime, t);

    // 1. Center sculpted torus knot — warm molten champagne gold
    var knotMat = mat4Mul(
      root,
      mat4Mul(
        mat4RotY(t * 0.26 + sScroll * 5.2 + smx * 0.42),
        mat4Mul(mat4RotX(t * 0.17 + sScroll * 2.1 + smy * 0.32), mat4RotZ(t * 0.09))
      )
    );
    drawMesh(knotMesh, knotMat, {
      base: [0.85, 0.62, 0.24],
      rim: [1.0, 0.94, 0.78],
      metal: 0.88,
      rough: 0.24,
      alpha: Math.min(1, kf.a + 0.12)
    });

    // 2. Outer beveled astrolabe ring — antique satin brass
    var r1Mat = mat4Mul(
      root,
      mat4Mul(
        mat4RotX(0.95 + Math.sin(t * 0.22) * 0.18 + sScroll * 3.0),
        mat4RotY(t * 0.19 + smx * 0.25)
      )
    );
    drawMesh(ringOuter, r1Mat, {
      base: [0.76, 0.53, 0.19],
      rim: [1.0, 0.95, 0.82],
      metal: 0.92,
      rough: 0.18,
      alpha: kf.a * 0.95
    });

    // 3. Inner beveled astrolabe ring — champagne rose gold
    var r2Mat = mat4Mul(
      root,
      mat4Mul(
        mat4RotZ(-0.55 + t * 0.14),
        mat4Mul(mat4RotY(-t * 0.27 - sScroll * 2.6), mat4RotX(0.45 + smy * 0.2))
      )
    );
    drawMesh(ringInner, r2Mat, {
      base: [0.91, 0.73, 0.52],
      rim: [1.0, 0.98, 0.92],
      metal: 0.86,
      rough: 0.22,
      alpha: kf.a * 0.92
    });

    // 4. Orbiting faceted champagne crystals
    for (var i = 0; i < crystals.length; i++) {
      var c = crystals[i];
      var ang = c.angle + t * c.speed + sScroll * 3.2;
      var cx = Math.cos(ang) * c.radius;
      var cz = Math.sin(ang) * c.radius * 0.65;
      var cy = Math.sin(ang * 1.5 + t * 0.55) * c.yAmp;
      var cMat = mat4Mul(
        root,
        mat4Mul(
          mat4Translate(cx, cy, cz),
          mat4Mul(
            mat4RotY(t * c.spin + i),
            mat4Mul(mat4RotX(t * c.spin * 0.65), mat4Scale(c.scale))
          )
        )
      );
      drawMesh(crystalMesh, cMat, {
        base: i % 2 === 0 ? [0.98, 0.89, 0.66] : [0.95, 0.84, 0.78],
        rim: [1.0, 1.0, 0.96],
        metal: 0.72,
        rough: 0.14,
        alpha: Math.min(0.92, kf.a + 0.18)
      });
    }

    // 5. Floating golden dust bokeh particles (depth-tested, no depth write)
    gl.depthMask(false);
    gl.disable(gl.CULL_FACE);
    gl.useProgram(ptProg);
    gl.uniformMatrix4fv(pLoc.uProj, false, proj);
    var view = mat4Translate(-smx * 0.45, smy * 0.35, 0);
    gl.uniformMatrix4fv(pLoc.uView, false, view);
    gl.uniform1f(pLoc.uTime, t);
    gl.uniform1f(pLoc.uDpr, dpr);

    gl.bindBuffer(gl.ARRAY_BUFFER, ptPosBuf);
    gl.enableVertexAttribArray(pLoc.aPos);
    gl.vertexAttribPointer(pLoc.aPos, 3, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ARRAY_BUFFER, ptSizeBuf);
    gl.enableVertexAttribArray(pLoc.aSize);
    gl.vertexAttribPointer(pLoc.aSize, 1, gl.FLOAT, false, 0, 0);

    gl.bindBuffer(gl.ARRAY_BUFFER, ptPhaseBuf);
    gl.enableVertexAttribArray(pLoc.aPhase);
    gl.vertexAttribPointer(pLoc.aPhase, 1, gl.FLOAT, false, 0, 0);

    gl.drawArrays(gl.POINTS, 0, ptCount);
    gl.depthMask(true);
  }

  document.addEventListener("visibilitychange", function () {
    if (document.hidden) {
      running = false;
      if (rafId) cancelAnimationFrame(rafId);
    } else if (!running) {
      running = true;
      rafId = requestAnimationFrame(render);
    }
  });

  canvas.addEventListener("webglcontextlost", function (e) {
    e.preventDefault();
    running = false;
    canvas.style.display = "none";
  });

  rafId = requestAnimationFrame(render);
})();
