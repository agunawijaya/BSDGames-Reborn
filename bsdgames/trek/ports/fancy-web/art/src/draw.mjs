// Draws everything in art/ from the shaders beside this file: node art/src/draw.mjs [name ...]
// Needs a Chromium and playwright-core (CHROME=/path/to/chrome to choose one). The game itself needs neither.
import { readFileSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright-core';

const here = new URL('./', import.meta.url);
const PICTURES = {
  cruiser: ['ships', 0, 1100, 620],
  raider: ['ships', 1, 900, 720],
  ram: ['ships', 2, 1000, 700],
  crescent: ['ships', 3, 1000, 860],
  ray: ['ships', 4, 1000, 800],
  starbase: ['ships', 5, 1300, 1000],
  'sky-1': ['sky', 0, 1920, 1080],
  'sky-2': ['sky', 1, 1920, 1080],
  'sky-3': ['sky', 2, 1920, 1080],
  'sky-4': ['sky', 3, 1920, 1080],
  'sky-5': ['sky', 4, 1920, 1080],
  'sky-6': ['sky', 5, 1920, 1080],
  'sky-7': ['sky', 6, 1920, 1080],
  star: ['fire', 0, 400, 400],
  'blast-1': ['fire', 1, 640, 640],
  'blast-2': ['fire', 2, 640, 640],
};

const shader = (name) => readFileSync(new URL('common.glsl', here), 'utf8') + readFileSync(new URL(`${name}.glsl`, here), 'utf8');
const browser = await chromium.launch({
  executablePath: process.env.CHROME,
  args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'],
});
const page = await browser.newPage();
page.on('pageerror', (error) => console.error(error.message));

const wanted = process.argv.slice(2);
for (const [name, [file, pick, width, height]] of Object.entries(PICTURES)) {
  if (wanted.length && !wanted.includes(name)) continue;
  const data = await page.evaluate(paint, { code: shader(file), pick, width, height, smooth: file === 'ships' ? 2 : 1 });
  const bytes = Buffer.from(data.split(',')[1], 'base64');
  writeFileSync(new URL(`../${name}.webp`, here), bytes);
  console.log(name, Math.round(bytes.length / 1024), 'KB');
}
await browser.close();

/** Runs in the page: one full-screen shader, drawn in tiles, larger than needed and then reduced. */
function paint({ code, pick, width, height, smooth }) {
  const canvas = document.createElement('canvas');
  canvas.width = width * smooth;
  canvas.height = height * smooth;
  const gl = canvas.getContext('webgl2', { premultipliedAlpha: false, preserveDrawingBuffer: true, antialias: false });
  const body = code.replaceAll('gl_FragColor', 'outColor');
  const sources = [
    [gl.VERTEX_SHADER, '#version 300 es\nin vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'],
    [
      gl.FRAGMENT_SHADER,
      `#version 300 es\n${body.replace('precision highp float;', 'precision highp float;out vec4 outColor;')}`,
    ],
  ];
  const program = gl.createProgram();
  for (const [type, source] of sources) {
    const part = gl.createShader(type);
    gl.shaderSource(part, source);
    gl.compileShader(part);
    if (!gl.getShaderParameter(part, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(part));
    gl.attachShader(program, part);
  }
  gl.linkProgram(program);
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const corner = gl.getAttribLocation(program, 'p');
  gl.enableVertexAttribArray(corner);
  gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
  gl.uniform2f(gl.getUniformLocation(program, 'uSize'), canvas.width, canvas.height);
  gl.uniform1i(gl.getUniformLocation(program, 'uPick'), pick);
  gl.enable(gl.SCISSOR_TEST);
  gl.viewport(0, 0, canvas.width, canvas.height);
  for (let y = 0; y < canvas.height; y += 128) {
    gl.scissor(0, y, canvas.width, 128);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.finish();
  }
  const out = document.createElement('canvas');
  out.width = width;
  out.height = height;
  const pen = out.getContext('2d');
  pen.imageSmoothingQuality = 'high';
  pen.drawImage(canvas, 0, 0, width, height);
  return out.toDataURL('image/webp', 0.86);
}
