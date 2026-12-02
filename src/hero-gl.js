/**
 * Facet Hero WebGL2 3D 扫光开场、流动地平线极光与交互波纹画布（100% 洁净室独立实现）。
 *
 * 视觉层次（单画布双 Pass，透明底叠加在宿主 Hero 根底色之上、正文与输入卡之下）：
 *   1. Pass 1 — 全屏片段着色器：
 *      - 超细等宽字符矩阵（中央柔和避让标题与卡片，顶部自然淡出消除顶栏接缝，边缘与底部随极光着色）
 *      - 多色低速流动地平线极光与起伏焦散光带（蓝/青/靛或暖青/琥珀，随配色与强调色联动）
 *      - 2.1s 对角弧面棱镜扫光开场波
 *      - 大半径柔和光标光晕（掠过即点亮字符与波面）与空白点击环形水波纹
 *   2. Pass 2 — 高密度 3D 透视起伏微点波面（gl.POINTS，140×44）：
 *      - 沿底部向远景收敛的细腻光学波浪点云，融入地平线极光并响应开场扫光、指针与点击涟漪。
 *
 * 生命周期与功耗纪律：
 *   - 仅在 Hero 空白主页挂载；离开主页或关闭开关即时销毁资源并调用 WEBGL_lose_context。
 *   - 开场与指针/点击交互期以满帧运行；平息后降频至轻量 ~24fps 柔和极光呼吸，窗口隐藏/不可见/
 *     prefers-reduced-motion 自动停帧至 0fps。
 *   - WebGL2 不可用或着色器编译失败时，自动切换独立画布绘制静态 Canvas 2D 地平线与波点，零报错。
 */

import { THEME_OPTICS } from './themes.js'

const INTRO_DURATION = 2.1
const RIPPLE_LIFETIME = 1.75
const MAX_RIPPLES = 3
const AMBIENT_FRAME_MS = 42 // 静息轻呼吸节流至 ~24fps，兼顾流畅与极低 GPU 占用
const WAVE_COLS = 140
const WAVE_ROWS = 44
const ATLAS_COLS = 8
const ATLAS_ROWS = 8
const MAX_FRAME_PIXELS = 4_000_000
const MAX_FRAME_EDGE = 4096
const GLYPH_SET = '0123456789ABCDEFabcdef<>/{}[]()+-*=:;.#~^|_?@%&$!~0123456789xyzw'

const STAGE_CSS = [
  '.facet-hero-canvas{',
  'position:absolute;inset:0;z-index:-1;width:100%;height:100%;display:block;pointer-events:none;',
  '}',
  '@media (prefers-reduced-transparency:reduce){.facet-hero-canvas{opacity:.65}}',
].join('')

/**
 * 解析常见 CSS 颜色字符串（#hex / rgb() / rgba()）为归一化 RGB 三元组 [0..1]。
 */
function parseRgb(color, fallback) {
  if (typeof color !== 'string') return fallback
  const trimmed = color.trim()
  if (trimmed.startsWith('#')) {
    const hex = trimmed.slice(1)
    if (hex.length === 3) {
      return [
        parseInt(hex[0] + hex[0], 16) / 255,
        parseInt(hex[1] + hex[1], 16) / 255,
        parseInt(hex[2] + hex[2], 16) / 255,
      ]
    }
    if (hex.length >= 6) {
      return [
        parseInt(hex.slice(0, 2), 16) / 255,
        parseInt(hex.slice(2, 4), 16) / 255,
        parseInt(hex.slice(4, 6), 16) / 255,
      ]
    }
  }
  const match = trimmed.match(/rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/i)
  if (match) {
    return [
      Math.min(1, Math.max(0, Number(match[1]) / 255)),
      Math.min(1, Math.max(0, Number(match[2]) / 255)),
      Math.min(1, Math.max(0, Number(match[3]) / 255)),
    ]
  }
  return fallback
}

function mixRgb(a, b, t) {
  return [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t,
    a[2] + (b[2] - a[2]) * t,
  ]
}

function rgbSaturation(rgb) {
  const max = Math.max(rgb[0], rgb[1], rgb[2])
  const min = Math.min(rgb[0], rgb[1], rgb[2])
  return max > 0.001 ? (max - min) / max : 0
}

/**
 * 根据当前 Facet 配色、强调色与宿主品牌主色生成三维扫光与地平线四通道色板。
 */
function resolveStagePalette(paletteId, scheme, canvas) {
  const isLight = scheme === 'light'
  const optics = THEME_OPTICS[paletteId]
  const style = canvas ? window.getComputedStyle(canvas) : null
  const brandRaw = style?.getPropertyValue('--dsw-alias-brand-primary') || ''
  const inkRaw = style?.getPropertyValue('--dsw-alias-label-secondary') || ''

  const defaultCore = isLight ? [0.24, 0.54, 0.94] : [0.14, 0.48, 0.96]
  const defaultAccent = isLight ? [0.46, 0.44, 0.95] : [0.10, 0.78, 0.86]
  const defaultSecondary = isLight ? [0.24, 0.74, 0.90] : [0.40, 0.36, 0.94]
  const defaultCaustic = isLight ? [0.30, 0.78, 0.94] : [0.14, 0.86, 0.76]
  const defaultGlyph = isLight ? [0.30, 0.38, 0.52] : [0.60, 0.74, 0.96]

  const brand = parseRgb(brandRaw, defaultCore)
  const brandSat = rgbSaturation(brand)
  const useBrand = brandRaw.trim() && brandSat > 0.14
  let core = optics ? parseRgb(optics.ambientCore, defaultCore) : (useBrand ? brand : defaultCore)
  let accent = optics ? parseRgb(optics.ambientAccent, defaultAccent) : mixRgb(core, defaultAccent, 0.58)
  let secondary = optics ? parseRgb(optics.ambientSecondary, defaultSecondary) : mixRgb(core, defaultSecondary, 0.65)
  let caustic = optics ? parseRgb(optics.flowSecondary || optics.ambientAccent, defaultCaustic) : defaultCaustic
  let glyph = optics ? parseRgb(optics.dotTint, defaultGlyph) : parseRgb(inkRaw, defaultGlyph)

  // 暗色黑曜与宿主深色额外融入一缕冷青绿焦散高光，复现柔和的蓝-青-绿光学渐变层次。
  if (!isLight && (paletteId === 'facet-obsidian' || paletteId === 'auto')) {
    caustic = mixRgb(caustic, [0.14, 0.88, 0.78], 0.42)
  }

  // 仅当品牌强调色具备色相饱和度时融入极光，避免宿主暗色纯白主色冲淡底部蓝青层次。
  if (useBrand) {
    core = mixRgb(core, brand, 0.42)
    accent = mixRgb(accent, brand, 0.22)
  }

  const glassActive = typeof document !== 'undefined' && Boolean(document.head?.querySelector('style[data-facet-glass]'))
  return {
    isLight,
    core,
    accent,
    secondary,
    caustic,
    glyph,
    horizonScale: glassActive ? 0.86 : 1.0,
  }
}

/**
 * 程序化绘制等宽字符图集（8×8 网格），避免外部资源依赖。
 */
function createGlyphAtlasCanvas() {
  const size = 512
  const cell = size / ATLAS_COLS
  const atlas = document.createElement('canvas')
  atlas.width = size
  atlas.height = size
  const ctx = atlas.getContext('2d')
  if (!ctx) return null

  ctx.clearRect(0, 0, size, size)
  ctx.fillStyle = '#ffffff'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.font = '500 36px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace'

  for (let i = 0; i < ATLAS_COLS * ATLAS_ROWS; i++) {
    const ch = GLYPH_SET[i % GLYPH_SET.length]
    const col = i % ATLAS_COLS
    const row = Math.floor(i / ATLAS_COLS)
    ctx.fillText(ch, (col + 0.5) * cell, (row + 0.54) * cell)
  }
  return atlas
}

// ---- GLSL ES 3.00 着色器（Pass 1：全屏细密字符场 + 流动地平线极光 + 对角扫光 + 宽幅光标光晕） ----

const QUAD_VERT = `#version 300 es
precision highp float;
const vec2 POS[3] = vec2[3](
  vec2(-1.0, -1.0),
  vec2( 3.0, -1.0),
  vec2(-1.0,  3.0)
);
out vec2 vUv;
void main() {
  vec2 p = POS[gl_VertexID];
  vUv = p * 0.5 + 0.5;
  gl_Position = vec4(p, 0.0, 1.0);
}
`

const QUAD_FRAG = `#version 300 es
precision highp float;

in vec2 vUv;
out vec4 outColor;

uniform sampler2D uAtlas;
uniform vec2 uResolution;
uniform float uDpr;
uniform float uTime;
uniform float uIntro;
uniform float uLight;
uniform float uHorizonScale;
uniform vec2 uPointer;
uniform float uPointerEnergy;
uniform vec4 uRipples[3];
uniform vec3 uCore;
uniform vec3 uAccent;
uniform vec3 uSecondary;
uniform vec3 uCaustic;
uniform vec3 uGlyphColor;

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float gaussian(float x) {
  return exp(-x * x);
}

void main() {
  vec2 uv = vUv;
  vec2 px = uv * uResolution;
  float aspect = uResolution.x / max(uResolution.y, 1.0);
  float isLight = step(0.5, uLight);

  // 1. 底部流动多频极光弥散光带（四团互质频相缓慢横移涌动 + 起伏焦散光脊）
  float introFade = smoothstep(0.0, 0.52, uIntro);
  float sweepEnvelope = sin(clamp(uIntro, 0.0, 1.0) * 3.14159265);

  float driftA = 0.50 + 0.16 * sin(uTime * 0.23);
  float driftB = 0.78 + 0.14 * cos(uTime * 0.18 + 0.9);
  float driftC = 0.22 + 0.14 * sin(uTime * 0.16 + 2.4);
  float driftD = 0.56 + 0.26 * sin(uTime * 0.27 - 1.1);

  float swellA = 0.88 + 0.16 * sin(uTime * 0.31 + 0.4);
  float swellB = 0.82 + 0.22 * cos(uTime * 0.25 + 1.8);
  float swellC = 0.84 + 0.20 * sin(uTime * 0.21 + 3.1);
  float swellD = 0.65 + 0.35 * (0.5 + 0.5 * sin(uTime * 0.36 - 0.8));

  float crestY = 0.018 + 0.022 * sin(uv.x * 4.2 + uTime * 0.42) + 0.012 * cos(uv.x * 7.6 - uTime * 0.31);

  vec2 dCore = vec2((uv.x - driftA) * 1.08, (uv.y + 0.05) * 2.15);
  float glowCore = exp(-dot(dCore, dCore) * 3.0) * swellA;

  vec2 dAccent = vec2((uv.x - driftB) * 1.42, (uv.y + 0.03) * 2.55);
  float glowAccent = exp(-dot(dAccent, dAccent) * 3.4) * swellB;

  vec2 dSec = vec2((uv.x - driftC) * 1.38, (uv.y + 0.04) * 2.60);
  float glowSec = exp(-dot(dSec, dSec) * 3.4) * swellC;

  vec2 dCaustic = vec2((uv.x - driftD) * 1.55, (uv.y - crestY) * 3.15);
  float glowCaustic = exp(-dot(dCaustic, dCaustic) * 3.8) * swellD;

  // 底部柔亮光学焦散弧线
  float horizonLine = gaussian((uv.y - crestY) * 20.0) * (0.42 + 0.58 * gaussian((uv.x - driftD) * 2.1));

  vec3 horizonRgb =
    uCore * glowCore * mix(0.46, 0.34, isLight) +
    uAccent * glowAccent * mix(0.40, 0.26, isLight) +
    uSecondary * glowSec * mix(0.32, 0.22, isLight) +
    uCaustic * glowCaustic * mix(0.38, 0.22, isLight) +
    mix(uCaustic, vec3(1.0), 0.36) * horizonLine * mix(0.32, 0.14, isLight);

  float horizonAlpha = clamp(
    (glowCore * 0.27 + glowAccent * 0.22 + glowSec * 0.17 + glowCaustic * 0.20 + horizonLine * 0.18) *
    mix(1.04, 0.78, isLight) * uHorizonScale * introFade,
    0.0,
    mix(0.68, 0.48, isLight)
  );

  // 2. 3D 弧面棱镜扫光开场波（自左下弧形扫掠至右上并向地平线收束）
  float sweepProgress = uIntro * 1.65 - 0.25;
  float arcCoord = uv.x * 0.72 + uv.y * 0.58 - 0.14 * sin(uv.x * 3.14159);
  float distSweep = arcCoord - sweepProgress;
  float sweepBand = exp(-distSweep * distSweep * 38.0) * sweepEnvelope;
  float sweepLead = gaussian((distSweep - 0.038) * 20.0) * sweepEnvelope;
  float sweepTrail = gaussian((distSweep + 0.058) * 13.0) * sweepEnvelope * 0.65;

  vec3 sweepColor = uCore * sweepBand + uCaustic * sweepLead * 0.90 + uSecondary * sweepTrail * 0.85;
  float sweepEnergy = (sweepBand + sweepLead * 0.58 + sweepTrail * 0.42) * (1.0 - smoothstep(0.92, 1.0, uIntro));

  // 3. 大半径柔光光标光晕与点击环形涟漪
  vec2 ptrDelta = (uv - uPointer) * vec2(aspect, 1.0);
  float ptrDist = length(ptrDelta);
  float ptrWide = exp(-ptrDist * ptrDist * 6.8) * uPointerEnergy;
  float ptrCore = exp(-ptrDist * ptrDist * 22.0) * uPointerEnergy;

  float rippleRing = 0.0;
  for (int i = 0; i < 3; i++) {
    vec4 r = uRipples[i];
    if (r.w > 0.001) {
      float dist = length((uv - r.xy) * vec2(aspect, 1.0));
      float radius = r.z * 0.68;
      float ring = gaussian((dist - radius) * 22.0);
      float fade = (1.0 - smoothstep(0.0, 1.0, r.z)) * r.w;
      rippleRing += ring * fade;
    }
  }

  // 4. 全屏超细等宽字符矩阵（中央避让标题/卡片，顶部平滑淡出消除接缝，边缘与底部呼应极光）
  vec2 cellSize = vec2(10.0, 14.0) * uDpr;
  vec2 cellId = floor(px / cellSize);
  vec2 cellLocal = fract(px / cellSize);

  float cellSeed = hash21(cellId);
  float excitation = clamp(sweepEnergy * 1.15 + ptrWide * 1.05 + ptrCore * 0.55 + rippleRing * 1.30, 0.0, 1.45);
  float scrambleStep = floor(uTime * 9.0 * step(0.20, excitation) + cellSeed * 64.0);
  float glyphIdx = mod(floor(cellSeed * 64.0 + scrambleStep * step(0.24, excitation)), 64.0);

  vec2 atlasCell = vec2(mod(glyphIdx, 8.0), floor(glyphIdx / 8.0));
  vec2 padded = clamp((cellLocal - 0.11) / 0.78, 0.0, 1.0);
  float inCell = step(0.11, cellLocal.x) * step(cellLocal.x, 0.89) * step(0.11, cellLocal.y) * step(cellLocal.y, 0.89);
  vec2 atlasUv = (atlasCell + vec2(padded.x, 1.0 - padded.y)) / 8.0;
  float glyphMask = texture(uAtlas, atlasUv).a * inCell;

  // 顶部淡出（消除 chat 区域与 40px 空白顶栏接缝）+ 中上部卡片避让 + 柔和空间密度呼吸
  float topEdgeFade = smoothstep(1.0, 0.86, uv.y);
  vec2 centerDelta = vec2((uv.x - 0.5) * 1.06, (uv.y - 0.56) * 1.36);
  float centerClear = smoothstep(0.18, 0.56, length(centerDelta));
  float bottomBoost = (1.0 - smoothstep(0.02, 0.58, uv.y)) * 0.65;
  float spatialBreath = 0.64 + 0.36 * sin(uv.x * 5.2 + uv.y * 3.4 - uTime * 0.35 + cellSeed * 6.2831);
  float horizonLift = clamp(glowCore * 0.7 + glowAccent * 0.6 + glowCaustic * 0.7, 0.0, 1.0);

  float restGlyphAlpha = mix(0.095, 0.054, isLight) * (0.24 + 0.76 * centerClear + bottomBoost + horizonLift * 0.42) * spatialBreath * topEdgeFade * introFade;
  float activeGlyphAlpha = mix(0.38, 0.22, isLight) * excitation * (0.58 + 0.42 * centerClear) * topEdgeFade;
  float glyphAlpha = glyphMask * clamp(restGlyphAlpha + activeGlyphAlpha, 0.0, mix(0.46, 0.26, isLight));

  vec3 localAuroraTint = mix(
    mix(uSecondary, uCore, smoothstep(0.15, 0.58, uv.x)),
    mix(uAccent, uCaustic, smoothstep(0.35, 0.85, uv.x + 0.15 * sin(uTime * 0.25))),
    smoothstep(0.42, 0.92, uv.x)
  );
  vec3 litGlyphRgb = mix(
    uGlyphColor,
    localAuroraTint,
    clamp(excitation * 0.88 + bottomBoost * 0.55 + horizonLift * 0.52, 0.0, 1.0)
  );

  // 5. 合成扫光与宽幅指针柔光薄膜（输出预乘 alpha）
  float veilAlpha = clamp(
    sweepEnergy * mix(0.22, 0.14, isLight) +
    ptrWide * mix(0.14, 0.075, isLight) +
    ptrCore * mix(0.09, 0.045, isLight) +
    rippleRing * mix(0.16, 0.10, isLight),
    0.0,
    0.40
  );
  vec3 ptrTint = mix(uCore, uCaustic, 0.35 + 0.35 * sin(uTime * 0.4 + uPointer.x * 3.14));
  vec3 veilRgb =
    sweepColor +
    ptrTint * (ptrWide * 0.68 + ptrCore * 0.52) +
    mix(uAccent, uCaustic, 0.5) * rippleRing * 0.75;

  vec3 premul = horizonRgb * horizonAlpha + veilRgb * veilAlpha + litGlyphRgb * glyphAlpha;
  float totalAlpha = clamp(horizonAlpha + veilAlpha * 0.78 + glyphAlpha, 0.0, 0.88);
  outColor = vec4(premul, totalAlpha);
}
`

// ---- GLSL ES 3.00 着色器（Pass 2：细腻高密度 3D 透视波浪点面） ----

const WAVE_VERT = `#version 300 es
precision highp float;

layout(location = 0) in vec2 aGrid; // x in [-1, 1], y in [0, 1] (近 -> 远)

uniform vec2 uResolution;
uniform float uDpr;
uniform float uTime;
uniform float uIntro;
uniform float uLight;
uniform vec2 uPointer;
uniform float uPointerEnergy;
uniform vec4 uRipples[3];

out float vHeight;
out float vDepth;
out float vSpark;
out float vSpan;

float gaussian(float x) {
  return exp(-x * x);
}

void main() {
  float rise = smoothstep(0.05, 0.82, uIntro);
  float introWavePos = uIntro * 2.8 - 1.3;
  float introCrest = gaussian((aGrid.x - introWavePos) * 2.1) * sin(clamp(uIntro, 0.0, 1.0) * 3.14159265);

  // 3D 世界坐标：近景铺满底部、远景平滑收敛至地平线，形成绸缎般起伏的微点波面。
  float depthPow = pow(aGrid.y, 1.28);
  float wx = aGrid.x * 4.65;
  float rz = mix(1.55, 6.20, depthPow);

  float w1 = sin(wx * 1.45 + uTime * 0.48 + aGrid.y * 3.8) * 0.125;
  float w2 = cos(wx * 2.35 - uTime * 0.34 - aGrid.y * 5.2) * 0.072;
  float w3 = sin((wx * 0.80 - rz * 0.90) * 1.35 + uTime * 0.28) * 0.058;
  float ridge = introCrest * 0.26 * (1.0 - aGrid.y * 0.42);

  float aspect = uResolution.x / max(uResolution.y, 1.0);
  float approxNdcX = (wx * 1.62) / max(rz * aspect, 0.25);
  vec2 approxUv = vec2(approxNdcX * 0.5 + 0.5, mix(0.02, 0.32, aGrid.y));
  float pDist = length((approxUv - uPointer) * vec2(aspect, 1.0));
  float ptrLift = exp(-pDist * pDist * 9.0) * uPointerEnergy * 0.22;

  float ripLift = 0.0;
  for (int i = 0; i < 3; i++) {
    vec4 r = uRipples[i];
    if (r.w > 0.001) {
      float d = length((approxUv - r.xy) * vec2(aspect, 1.0));
      float rad = r.z * 0.68;
      float ring = gaussian((d - rad) * 18.0);
      ripLift += ring * (1.0 - smoothstep(0.0, 1.0, r.z)) * r.w * 0.26;
    }
  }

  float camY = 0.92;
  float wy = (w1 + w2 + w3 + ridge + ptrLift + ripLift) * rise;
  float ry = wy - camY;

  float fov = 1.62;
  float ndcX = (wx * fov) / max(rz * aspect, 0.25);
  float ndcY = (ry * fov) / max(rz, 0.25) - 0.12;

  gl_Position = vec4(ndcX, ndcY, 0.0, 1.0);

  float depthFade = 1.0 - smoothstep(0.0, 1.0, aGrid.y);
  float basePt = mix(1.10, 2.35, depthFade) * uDpr;
  gl_PointSize = basePt * (1.0 + introCrest * 0.55 + ripLift * 1.6 + ptrLift * 1.15);

  vHeight = clamp((w1 + w2 + w3 + 0.26) / 0.52 + ridge * 1.6, 0.0, 1.3);
  vDepth = depthFade;
  vSpark = clamp(introCrest * 1.05 + ripLift * 3.0 + ptrLift * 2.0, 0.0, 1.0);
  vSpan = clamp(ndcX * 0.5 + 0.5, 0.0, 1.0);
}
`

const WAVE_FRAG = `#version 300 es
precision highp float;

in float vHeight;
in float vDepth;
in float vSpark;
in float vSpan;

uniform float uIntro;
uniform float uLight;
uniform vec3 uCore;
uniform vec3 uAccent;
uniform vec3 uSecondary;
uniform vec3 uCaustic;

out vec4 outColor;

void main() {
  vec2 c = gl_PointCoord - 0.5;
  float r = length(c);
  if (r > 0.5) discard;

  float disc = 1.0 - smoothstep(0.08, 0.5, r);
  float coreDot = 1.0 - smoothstep(0.0, 0.26, r);
  float isLight = step(0.5, uLight);

  vec3 grad = mix(uSecondary, uCore, smoothstep(0.08, 0.48, vSpan));
  grad = mix(grad, mix(uAccent, uCaustic, 0.45), smoothstep(0.46, 0.92, vSpan));
  vec3 tint = mix(grad, vec3(1.0), mix(0.38, 0.12, isLight) * clamp(vHeight * 0.55 + vSpark * 0.65, 0.0, 1.0));

  float edgeFade = smoothstep(0.0, 0.10, vSpan) * (1.0 - smoothstep(0.90, 1.0, vSpan));
  float introAlpha = smoothstep(0.08, 0.72, uIntro);
  float crestFocus = 0.32 + 0.68 * smoothstep(0.25, 0.95, vHeight);
  float baseAlpha = mix(0.32, 0.22, isLight) * (0.28 + 0.72 * vDepth) * crestFocus;
  float alpha = disc * (baseAlpha + coreDot * vSpark * mix(0.42, 0.22, isLight)) * edgeFade * introAlpha;

  outColor = vec4(tint * alpha, alpha);
}
`

function compileShader(gl, type, source) {
  const shader = gl.createShader(type)
  if (!shader) return null
  gl.shaderSource(shader, source)
  gl.compileShader(shader)
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader)
    return null
  }
  return shader
}

function createProgram(gl, vertSrc, fragSrc) {
  const vs = compileShader(gl, gl.VERTEX_SHADER, vertSrc)
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, fragSrc)
  if (!vs || !fs) {
    if (vs) gl.deleteShader(vs)
    if (fs) gl.deleteShader(fs)
    return null
  }
  const prog = gl.createProgram()
  if (!prog) {
    gl.deleteShader(vs)
    gl.deleteShader(fs)
    return null
  }
  gl.attachShader(prog, vs)
  gl.attachShader(prog, fs)
  gl.linkProgram(prog)
  gl.deleteShader(vs)
  gl.deleteShader(fs)
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    gl.deleteProgram(prog)
    return null
  }
  return prog
}

function buildWaveGridData() {
  const data = new Float32Array(WAVE_COLS * WAVE_ROWS * 2)
  let ptr = 0
  for (let row = 0; row < WAVE_ROWS; row++) {
    const v = row / Math.max(1, WAVE_ROWS - 1)
    for (let col = 0; col < WAVE_COLS; col++) {
      const u = (col / Math.max(1, WAVE_COLS - 1)) * 2 - 1
      data[ptr++] = u
      data[ptr++] = v
    }
  }
  return data
}

/**
 * WebGL2 不可用时的静态 Canvas 2D 降级绘制器。
 */
function createCanvas2dRenderer(canvas) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  return {
    mode: '2d-fallback',
    render(state, pal) {
      const w = canvas.width
      const h = canvas.height
      if (w <= 0 || h <= 0) return
      ctx.clearRect(0, 0, w, h)
      const intro = Math.min(1, Math.max(0, state.intro))
      const toCss = (rgb, a) => `rgba(${Math.round(rgb[0] * 255)},${Math.round(rgb[1] * 255)},${Math.round(rgb[2] * 255)},${a.toFixed(3)})`

      const grad = ctx.createRadialGradient(w * 0.5, h * 1.04, 0, w * 0.5, h * 1.04, Math.max(w * 0.62, h * 0.48))
      const baseAlpha = (pal.isLight ? 0.24 : 0.34) * pal.horizonScale * Math.min(1, intro * 1.8)
      grad.addColorStop(0, toCss(pal.core, baseAlpha))
      grad.addColorStop(0.48, toCss(pal.caustic, baseAlpha * 0.58))
      grad.addColorStop(1, toCss(pal.secondary, 0))
      ctx.fillStyle = grad
      ctx.fillRect(0, 0, w, h)

      const cols = 64
      const rows = 18
      ctx.fillStyle = toCss(pal.core, (pal.isLight ? 0.20 : 0.30) * intro)
      ctx.beginPath()
      for (let r = 0; r < rows; r++) {
        const depth = r / (rows - 1)
        const yBase = h * (0.97 - depth * 0.26)
        const spread = 1 - depth * 0.22
        const radius = (1.8 - depth * 0.9) * state.dpr
        for (let c = 0; c < cols; c++) {
          const u = c / (cols - 1)
          const x = w * (0.5 + (u - 0.5) * spread * 1.06)
          const wave = Math.sin(u * 9 + state.time * 0.5 + depth * 3.5) * 9 * (1 - depth * 0.5) * state.dpr * intro
          ctx.moveTo(x + Math.max(0.6, radius), yBase + wave)
          ctx.arc(x, yBase + wave, Math.max(0.6, radius), 0, Math.PI * 2)
        }
      }
      ctx.fill()
    },
    dispose() {
      ctx.clearRect(0, 0, canvas.width, canvas.height)
    },
  }
}

/**
 * 构建 WebGL2 双 Pass 渲染器。
 */
function createWebGL2Renderer(canvas) {
  const gl = canvas.getContext('webgl2', {
    alpha: true,
    antialias: false,
    depth: false,
    stencil: false,
    premultipliedAlpha: true,
    preserveDrawingBuffer: false,
    powerPreference: 'low-power',
  })
  if (!gl) return null

  const quadProg = createProgram(gl, QUAD_VERT, QUAD_FRAG)
  const waveProg = createProgram(gl, WAVE_VERT, WAVE_FRAG)
  const atlasCanvas = createGlyphAtlasCanvas()
  const quadVao = gl.createVertexArray()
  const waveVao = gl.createVertexArray()
  const waveVbo = gl.createBuffer()
  const atlasTex = gl.createTexture()
  if (!quadProg || !waveProg || !atlasCanvas || !quadVao || !waveVao || !waveVbo || !atlasTex) {
    gl.deleteProgram(quadProg)
    gl.deleteProgram(waveProg)
    gl.deleteVertexArray(quadVao)
    gl.deleteVertexArray(waveVao)
    gl.deleteBuffer(waveVbo)
    gl.deleteTexture(atlasTex)
    if (atlasCanvas) atlasCanvas.width = atlasCanvas.height = 0
    gl.getExtension('WEBGL_lose_context')?.loseContext()
    return null
  }

  const gridData = buildWaveGridData()
  gl.bindVertexArray(waveVao)
  gl.bindBuffer(gl.ARRAY_BUFFER, waveVbo)
  gl.bufferData(gl.ARRAY_BUFFER, gridData, gl.STATIC_DRAW)
  gl.enableVertexAttribArray(0)
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
  gl.bindVertexArray(null)

  gl.bindTexture(gl.TEXTURE_2D, atlasTex)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, atlasCanvas)
  gl.bindTexture(gl.TEXTURE_2D, null)
  atlasCanvas.width = atlasCanvas.height = 0

  const qLoc = {
    atlas: gl.getUniformLocation(quadProg, 'uAtlas'),
    resolution: gl.getUniformLocation(quadProg, 'uResolution'),
    dpr: gl.getUniformLocation(quadProg, 'uDpr'),
    time: gl.getUniformLocation(quadProg, 'uTime'),
    intro: gl.getUniformLocation(quadProg, 'uIntro'),
    light: gl.getUniformLocation(quadProg, 'uLight'),
    horizonScale: gl.getUniformLocation(quadProg, 'uHorizonScale'),
    pointer: gl.getUniformLocation(quadProg, 'uPointer'),
    pointerEnergy: gl.getUniformLocation(quadProg, 'uPointerEnergy'),
    ripples: gl.getUniformLocation(quadProg, 'uRipples[0]'),
    core: gl.getUniformLocation(quadProg, 'uCore'),
    accent: gl.getUniformLocation(quadProg, 'uAccent'),
    secondary: gl.getUniformLocation(quadProg, 'uSecondary'),
    caustic: gl.getUniformLocation(quadProg, 'uCaustic'),
    glyphColor: gl.getUniformLocation(quadProg, 'uGlyphColor'),
  }

  const wLoc = {
    resolution: gl.getUniformLocation(waveProg, 'uResolution'),
    dpr: gl.getUniformLocation(waveProg, 'uDpr'),
    time: gl.getUniformLocation(waveProg, 'uTime'),
    intro: gl.getUniformLocation(waveProg, 'uIntro'),
    light: gl.getUniformLocation(waveProg, 'uLight'),
    pointer: gl.getUniformLocation(waveProg, 'uPointer'),
    pointerEnergy: gl.getUniformLocation(waveProg, 'uPointerEnergy'),
    ripples: gl.getUniformLocation(waveProg, 'uRipples[0]'),
    core: gl.getUniformLocation(waveProg, 'uCore'),
    accent: gl.getUniformLocation(waveProg, 'uAccent'),
    secondary: gl.getUniformLocation(waveProg, 'uSecondary'),
    caustic: gl.getUniformLocation(waveProg, 'uCaustic'),
  }

  const rippleBuf = new Float32Array(MAX_RIPPLES * 4)

  return {
    mode: 'webgl2',
    render(state, pal) {
      if (gl.isContextLost()) return
      const w = canvas.width
      const h = canvas.height
      if (w <= 0 || h <= 0) return

      for (let i = 0; i < MAX_RIPPLES; i++) {
        const r = state.ripples[i]
        const base = i * 4
        if (r) {
          rippleBuf[base] = r.x
          rippleBuf[base + 1] = r.y
          rippleBuf[base + 2] = r.age
          rippleBuf[base + 3] = r.strength
        } else {
          rippleBuf[base] = 0
          rippleBuf[base + 1] = 0
          rippleBuf[base + 2] = 0
          rippleBuf[base + 3] = 0
        }
      }

      gl.viewport(0, 0, w, h)
      gl.clearColor(0, 0, 0, 0)
      gl.clear(gl.COLOR_BUFFER_BIT)
      gl.enable(gl.BLEND)
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)

      // Pass 1: 细密字符场 + 流动极光 + 扫光 + 指针柔光
      gl.useProgram(quadProg)
      gl.bindVertexArray(quadVao)
      gl.activeTexture(gl.TEXTURE0)
      gl.bindTexture(gl.TEXTURE_2D, atlasTex)
      gl.uniform1i(qLoc.atlas, 0)
      gl.uniform2f(qLoc.resolution, w, h)
      gl.uniform1f(qLoc.dpr, state.dpr)
      gl.uniform1f(qLoc.time, state.time)
      gl.uniform1f(qLoc.intro, state.intro)
      gl.uniform1f(qLoc.light, pal.isLight ? 1 : 0)
      gl.uniform1f(qLoc.horizonScale, pal.horizonScale)
      gl.uniform2f(qLoc.pointer, state.pointerX, state.pointerY)
      gl.uniform1f(qLoc.pointerEnergy, state.pointerEnergy)
      gl.uniform4fv(qLoc.ripples, rippleBuf)
      gl.uniform3fv(qLoc.core, pal.core)
      gl.uniform3fv(qLoc.accent, pal.accent)
      gl.uniform3fv(qLoc.secondary, pal.secondary)
      gl.uniform3fv(qLoc.caustic, pal.caustic)
      gl.uniform3fv(qLoc.glyphColor, pal.glyph)
      gl.drawArrays(gl.TRIANGLES, 0, 3)

      // Pass 2: 高密度 3D 透视起伏微点波面
      gl.useProgram(waveProg)
      gl.bindVertexArray(waveVao)
      gl.uniform2f(wLoc.resolution, w, h)
      gl.uniform1f(wLoc.dpr, state.dpr)
      gl.uniform1f(wLoc.time, state.time)
      gl.uniform1f(wLoc.intro, state.intro)
      gl.uniform1f(wLoc.light, pal.isLight ? 1 : 0)
      gl.uniform2f(wLoc.pointer, state.pointerX, state.pointerY)
      gl.uniform1f(wLoc.pointerEnergy, state.pointerEnergy)
      gl.uniform4fv(wLoc.ripples, rippleBuf)
      gl.uniform3fv(wLoc.core, pal.core)
      gl.uniform3fv(wLoc.accent, pal.accent)
      gl.uniform3fv(wLoc.secondary, pal.secondary)
      gl.uniform3fv(wLoc.caustic, pal.caustic)
      gl.drawArrays(gl.POINTS, 0, WAVE_COLS * WAVE_ROWS)

      gl.bindVertexArray(null)
    },
    dispose(loseContext = true) {
      try {
        if (!gl.isContextLost()) {
          gl.deleteTexture(atlasTex)
          gl.deleteBuffer(waveVbo)
          gl.deleteVertexArray(waveVao)
          gl.deleteVertexArray(quadVao)
          gl.deleteProgram(waveProg)
          gl.deleteProgram(quadProg)
          if (loseContext) gl.getExtension('WEBGL_lose_context')?.loseContext()
        }
      } catch {
        /* 卸载阶段静默清理 */
      }
    },
  }
}

/**
 * 挂载并管理 Hero WebGL2 3D 扫光引擎的完整生命周期。
 */
function attachHeroSweep(stage, initialOptions) {
  function makeCanvas() {
    const next = document.createElement('canvas')
    next.className = 'facet-hero-canvas'
    return next
  }

  const webglCanvas = makeCanvas()
  let canvas = webglCanvas
  let disposed = false
  let renderer = null
  let rafId = 0
  let lastNow = 0
  let lastAmbientDraw = 0
  let visible = true
  let paletteId = initialOptions.palette
  let scheme = initialOptions.scheme
  let cachedPalette = null
  let contextLost = false

  const reducedMotionQuery = typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia('(prefers-reduced-motion: reduce)')
    : null
  const isReducedMotion = () => Boolean(reducedMotionQuery?.matches)

  const state = {
    dpr: 1,
    time: 0,
    intro: isReducedMotion() ? 1 : 0,
    pointerX: 0.5,
    pointerY: 0.35,
    targetPointerX: 0.5,
    targetPointerY: 0.35,
    pointerEnergy: 0,
    ripples: [],
  }

  function isInteractive() {
    return state.intro < 1 || state.pointerEnergy > 0.005 || state.ripples.length > 0
  }

  function canAnimate() {
    return !disposed && !contextLost && !document.hidden && visible && !isReducedMotion() && renderer?.mode === 'webgl2'
  }

  function setStatusAttrs(running, mode) {
    canvas.setAttribute('data-running', running ? 'true' : 'false')
    canvas.setAttribute('data-phase', mode)
  }

  function initRenderer() {
    renderer?.dispose(false)
    renderer = createWebGL2Renderer(webglCanvas)
    if (!renderer) {
      // 曾获取过 WebGL 上下文的画布不能再获取 2D 上下文，替换独立画布执行降级渲染。
      resizeObserver.unobserve(webglCanvas)
      visibilityObserver.unobserve(webglCanvas)
      const fallback = makeCanvas()
      canvas.replaceWith(fallback)
      canvas = fallback
      renderer = createCanvas2dRenderer(canvas)
      state.intro = 1
      state.pointerEnergy = 0
      state.ripples.length = 0
      setStatusAttrs(false, 'static')
      resizeObserver.observe(canvas)
      visibilityObserver.observe(canvas)
    }
    canvas.setAttribute('data-facet-hero-gl', renderer ? renderer.mode : 'none')
  }

  function refreshPalette() {
    cachedPalette = resolveStagePalette(paletteId, scheme, canvas)
  }

  function resize() {
    if (disposed) return
    const width = Math.max(1, Math.round(canvas.clientWidth))
    const height = Math.max(1, Math.round(canvas.clientHeight))
    const dpr = Math.min(
      window.devicePixelRatio || 1, 2,
      Math.sqrt(MAX_FRAME_PIXELS / (width * height)),
      MAX_FRAME_EDGE / Math.max(width, height),
    )
    state.dpr = dpr
    const targetW = Math.round(width * dpr)
    const targetH = Math.round(height * dpr)
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW
      canvas.height = targetH
    }
    refreshPalette()
    paintOnce()
  }

  function paintOnce() {
    if (disposed || contextLost || !renderer || document.hidden) return
    if (!cachedPalette) refreshPalette()
    renderer.render(state, cachedPalette)
  }

  function stopLoop() {
    if (rafId !== 0) {
      cancelAnimationFrame(rafId)
      rafId = 0
    }
    lastNow = 0
    setStatusAttrs(false, 'idle')
  }

  function tick(now) {
    rafId = 0
    if (!canAnimate()) {
      stopLoop()
      if (isReducedMotion() && !document.hidden && visible) {
        state.intro = 1
        state.pointerEnergy = 0
        state.ripples.length = 0
        paintOnce()
      }
      return
    }

    const interactive = isInteractive()
    if (!interactive && lastAmbientDraw > 0 && now - lastAmbientDraw < AMBIENT_FRAME_MS) {
      // 静息呼吸期节流至 ~24fps，跳过冗余帧以降低 GPU 占用。
      rafId = requestAnimationFrame(tick)
      return
    }

    const dt = lastNow > 0 ? Math.min(0.06, Math.max(0.001, (now - lastNow) / 1000)) : 0.016
    lastNow = now

    state.time += dt
    if (state.intro < 1) {
      state.intro = Math.min(1, state.intro + dt / INTRO_DURATION)
    }

    // 平滑追踪指针并在停止移动后优雅衰减
    const follow = 1 - Math.exp(-dt * 9.0)
    state.pointerX += (state.targetPointerX - state.pointerX) * follow
    state.pointerY += (state.targetPointerY - state.pointerY) * follow
    state.pointerEnergy *= Math.exp(-dt * 1.15)
    if (state.pointerEnergy < 0.005) state.pointerEnergy = 0

    // 推进点击涟漪并清理已完成条目
    for (let i = state.ripples.length - 1; i >= 0; i--) {
      state.ripples[i].age += dt / RIPPLE_LIFETIME
      if (state.ripples[i].age >= 1) state.ripples.splice(i, 1)
    }

    paintOnce()
    if (!interactive) lastAmbientDraw = now
    setStatusAttrs(true, isInteractive() ? 'active' : 'ambient')
    rafId = requestAnimationFrame(tick)
  }

  function wake() {
    if (!canAnimate()) return
    if (rafId === 0) {
      lastNow = performance.now()
      lastAmbientDraw = 0
      setStatusAttrs(true, isInteractive() ? 'active' : 'ambient')
      rafId = requestAnimationFrame(tick)
    }
  }

  function toUv(clientX, clientY) {
    const rect = canvas.getBoundingClientRect()
    if (rect.width <= 0 || rect.height <= 0) return null
    const nx = (clientX - rect.left) / rect.width
    const ny = 1 - (clientY - rect.top) / rect.height
    return [Math.min(1, Math.max(0, nx)), Math.min(1, Math.max(0, ny))]
  }

  function onPointerMove(clientX, clientY) {
    if (disposed || contextLost || isReducedMotion() || renderer?.mode !== 'webgl2') return
    const uv = toUv(clientX, clientY)
    if (!uv) return
    state.targetPointerX = uv[0]
    state.targetPointerY = uv[1]
    state.pointerEnergy = Math.min(1, state.pointerEnergy + 0.30)
    lastAmbientDraw = 0
    if (canAnimate()) setStatusAttrs(true, 'active')
    wake()
  }

  function onPointerDown(clientX, clientY) {
    if (disposed || contextLost || isReducedMotion() || renderer?.mode !== 'webgl2') return
    const uv = toUv(clientX, clientY)
    if (!uv) return
    state.targetPointerX = uv[0]
    state.targetPointerY = uv[1]
    state.pointerEnergy = Math.min(1, state.pointerEnergy + 0.50)
    if (state.ripples.length >= MAX_RIPPLES) state.ripples.shift()
    state.ripples.push({ x: uv[0], y: uv[1], age: 0, strength: 0.98 })
    lastAmbientDraw = 0
    if (canAnimate()) setStatusAttrs(true, 'active')
    wake()
  }

  function onContextLost(event) {
    if (canvas !== webglCanvas) return
    event.preventDefault()
    contextLost = true
    stopLoop()
  }

  function onContextRestored() {
    if (canvas !== webglCanvas) return
    contextLost = false
    initRenderer()
    resize()
    wake()
  }

  function onVisibilityChange() {
    if (document.hidden || !visible) {
      stopLoop()
    } else if (canAnimate()) {
      wake()
    } else {
      paintOnce()
    }
  }

  function onMotionChange() {
    if (isReducedMotion()) {
      stopLoop()
      state.intro = 1
      state.pointerEnergy = 0
      state.ripples.length = 0
      paintOnce()
    } else {
      wake()
    }
  }

  function onThemeMutation() {
    if (disposed) return
    refreshPalette()
    if (rafId === 0) paintOnce()
  }

  const resizeObserver = new ResizeObserver(resize)
  const visibilityObserver = new IntersectionObserver(([entry]) => {
    visible = entry?.isIntersecting ?? true
    onVisibilityChange()
  })

  stage.appendChild(canvas)
  resizeObserver.observe(canvas)
  visibilityObserver.observe(canvas)
  initRenderer()
  webglCanvas.addEventListener('webglcontextlost', onContextLost)
  webglCanvas.addEventListener('webglcontextrestored', onContextRestored)
  document.addEventListener('visibilitychange', onVisibilityChange)
  reducedMotionQuery?.addEventListener?.('change', onMotionChange)

  const themeObserver = new MutationObserver(onThemeMutation)
  if (document.body) themeObserver.observe(document.body, { attributes: true, attributeFilter: ['data-ds-dark-theme', 'style'] })
  if (document.documentElement) themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['style', 'data-ds-theme-source'] })

  resize()
  if (canAnimate()) {
    wake()
  } else {
    setStatusAttrs(false, 'idle')
  }

  return {
    onPointerMove,
    onPointerDown,
    updateTheme(nextPalette, nextScheme, replay) {
      paletteId = nextPalette
      scheme = nextScheme
      refreshPalette()
      if (replay && canAnimate()) {
        state.intro = 0
        lastAmbientDraw = 0
        wake()
      } else if (rafId === 0) {
        paintOnce()
      }
    },
    dispose() {
      disposed = true
      stopLoop()
      resizeObserver.disconnect()
      visibilityObserver.disconnect()
      themeObserver.disconnect()
      webglCanvas.removeEventListener('webglcontextlost', onContextLost)
      webglCanvas.removeEventListener('webglcontextrestored', onContextRestored)
      document.removeEventListener('visibilitychange', onVisibilityChange)
      reducedMotionQuery?.removeEventListener?.('change', onMotionChange)
      renderer?.dispose(true)
      renderer = null
      canvas.remove()
    },
  }
}

/**
 * 构建 Hero WebGL2 3D 扫光画布组件。
 */
export function createHeroSweep(React) {
  const h = React.createElement

  return function HeroSweepCanvas({ palette, accent, scheme, glass, handleRef }) {
    const stageRef = React.useRef(null)
    const engineRef = React.useRef(null)
    const prevKeyRef = React.useRef(`${palette}:${accent}:${scheme}`)

    React.useEffect(() => {
      const stage = stageRef.current
      if (!stage) return
      const engine = attachHeroSweep(stage, { palette, scheme })
      engineRef.current = engine
      if (handleRef) handleRef.current = engine
      return () => {
        if (handleRef && handleRef.current === engine) handleRef.current = null
        engineRef.current = null
        engine.dispose()
      }
    }, [])

    React.useEffect(() => {
      const engine = engineRef.current
      if (!engine) return
      const nextKey = `${palette}:${accent}:${scheme}`
      const themeSwitched = prevKeyRef.current !== nextKey
      prevKeyRef.current = nextKey
      // 等当前帧 token 写回 DOM 后再采样品牌色，确保色板同步。
      const frame = requestAnimationFrame(() => {
        engine.updateTheme(palette, scheme, themeSwitched)
      })
      return () => cancelAnimationFrame(frame)
    }, [palette, accent, scheme, glass])

    return h(
      React.Fragment,
      null,
      h('style', null, STAGE_CSS),
      h('div', {
        ref: stageRef,
        style: { display: 'contents' },
        'aria-hidden': true,
      }),
    )
  }
}
