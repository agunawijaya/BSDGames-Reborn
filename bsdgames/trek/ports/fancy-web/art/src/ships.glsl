// The fleet, seen from above with the bow to the right. Every hull is a signed distance shape:
// flat plates cut from outlines, rounded pods, tubes and rings, lit by one sun and a cool fill.
// uPick: 0 cruiser, 1 raider, 2 ram, 3 crescent, 4 ray, 5 starbase.

const int STEPS = 150;
float best;
vec2 found;
float ember; // how far the nearest light is, whatever stands in between
void part(float d, float what) { if (what > 4.5 && what < 6.5) ember = min(ember, d); if (d < best) { best = d; found = vec2(d, what); } }

float box(vec3 p, vec3 b, float r) { vec3 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, max(q.y, q.z)), 0.) - r; }
float rod(vec3 p, vec3 a, vec3 b, float ra, float rb) { vec3 d = b - a; float h = clamp(dot(p - a, d) / dot(d, d), 0., 1.); return length(p - a - d * h) - mix(ra, rb, h); }
float egg(vec3 p, vec3 r) { float k = length(p / r), m = length(p / (r * r)); return k * (k - 1.) / m; }
float hoop(vec3 p, float r, vec2 w, float round_) { vec2 q = abs(vec2(length(p.xy) - r, p.z)) - w + round_; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - round_; }

// A plate: an outline given a height, with its edges planed down.
float plate(float outline, float z, float low, float high, float bevel) {
  float mid = (low + high) * .5, half_ = (high - low) * .5;
  float side = outline + max(0., z - (high - bevel)) * .8;
  return max(side * .78, abs(z - mid) - half_);
}
float poly5(vec2 p, vec2 a, vec2 b, vec2 c, vec2 d, vec2 e) {
  vec2 v[5]; v[0] = a; v[1] = b; v[2] = c; v[3] = d; v[4] = e;
  float m = dot(p - v[0], p - v[0]), s = 1.;
  for (int i = 0; i < 5; i++) {
    vec2 j = v[i == 0 ? 4 : i - 1], g = j - v[i], w = p - v[i];
    vec2 q = w - g * clamp(dot(w, g) / dot(g, g), 0., 1.);
    m = min(m, dot(q, q));
    bvec3 c3 = bvec3(p.y >= v[i].y, p.y < j.y, g.x * w.y > g.y * w.x);
    if (all(c3) || all(not(c3))) s = -s;
  }
  return s * sqrt(m);
}
float poly7(vec2 p, vec2 a, vec2 b, vec2 c, vec2 d, vec2 e, vec2 f, vec2 g7) {
  vec2 v[7]; v[0] = a; v[1] = b; v[2] = c; v[3] = d; v[4] = e; v[5] = f; v[6] = g7;
  float m = dot(p - v[0], p - v[0]), s = 1.;
  for (int i = 0; i < 7; i++) {
    vec2 j = v[i == 0 ? 6 : i - 1], g = j - v[i], w = p - v[i];
    vec2 q = w - g * clamp(dot(w, g) / dot(g, g), 0., 1.);
    m = min(m, dot(q, q));
    bvec3 c3 = bvec3(p.y >= v[i].y, p.y < j.y, g.x * w.y > g.y * w.x);
    if (all(c3) || all(not(c3))) s = -s;
  }
  return s * sqrt(m);
}

// materials: 1 hull, 2 second paint, 3 dark machinery, 4 glass, 5 engine glow, 6 lamp, 7 trim
void cruiser(vec3 p) {
  vec3 q = vec3(p.x, abs(p.y), p.z);
  part(egg(p - vec3(.18, 0, 0), vec3(1.30, .205, .17)), 1.);
  part(plate(poly5(q.xy, vec2(1.02, -.05), vec2(.62, .135), vec2(-.72, .175), vec2(-1.12, .09), vec2(-1.16, -.05)), p.z, -.06, .155, .05), 2.);
  part(rod(p, vec3(-.95, 0, .15), vec3(.30, 0, .165), .045, .035), 1.);
  part(egg(p - vec3(.46, 0, .135), vec3(.20, .085, .085)), 4.);
  vec3 r = p - vec3(-.36, 0, 0);
  float gate = abs(mod(atan(r.y, r.x) + .2618, .5236) - .2618) * .78;
  part(hoop(r, .78, vec2(.060, .060), .025), 1.);
  part(hoop(r, .705, vec2(.018, .030), .012), 5.);
  part(max(hoop(r, .78, vec2(.082, .078), .012), gate - .050), 3.);
  part(rod(q, vec3(-.10, .12, .03), vec3(.16, .60, .0), .050, .034), 1.);
  part(rod(q, vec3(-.62, .12, .03), vec3(-.90, .56, .0), .050, .034), 1.);
  part(plate(poly5(q.xy, vec2(-.82, .10), vec2(-1.20, .30), vec2(-1.46, .33), vec2(-1.40, .25), vec2(-1.12, .05)), p.z, -.02, .05, .03), 2.);
  part(rod(q, vec3(-1.18, .055, .04), vec3(-1.02, .055, .05), .062, .052), 3.);
  part(length(q - vec3(-1.225, .055, .04)) - .048, 5.);
  part(rod(q, vec3(.72, .155, .05), vec3(.95, .125, .05), .016, .012), 3.);
}
void raider(vec3 p) {
  vec3 q = vec3(p.x, abs(p.y), p.z);
  part(egg(p - vec3(-.28, 0, 0), vec3(.56, .36, .20)), 1.);
  part(plate(poly5(q.xy, vec2(.30, -.05), vec2(.10, .20), vec2(-.50, .30), vec2(-.82, .16), vec2(-.84, -.05)), p.z, .0, .205, .07), 2.);
  vec2 c = q.xy - vec2(.02, .36);
  float a = atan(c.y, c.x), w = .135 * smoothstep(-.95, .5, a) * smoothstep(3.3, 2.0, a) + .012;
  float claw = max(abs(length(c * vec2(.66, 1.)) - .44) - w, -(a + 1.05) * .4);
  part(plate(max(claw, -q.y + .30), p.z, -.075, .085, .09), 1.);
  part(rod(q, vec3(-.30, .25, .0), vec3(-.35, .70, .0), .085, .06), 3.);
  for (int i = 0; i < 3; i++) part(rod(q, vec3(-.45 - .13 * float(i), .22, .04), vec3(-.78 - .16 * float(i), .52 - .14 * float(i), -.02), .034, .008), 7.);
  part(egg(p - vec3(.16, 0, .09), vec3(.13, .075, .07)), 4.);
  part(rod(q, vec3(.16, .11, .02), vec3(.44, .085, .02), .024, .016), 3.);
  part(length(q - vec3(.47, .085, .02)) - .024, 6.);
  part(length((q - vec3(-.86, .09, .05)) * vec3(1., .8, 1.)) - .058, 5.);
  part(max(hoop(p - vec3(-.28, 0, .14), .15, vec2(.022, .06), .01), .0), 7.);
  part(length(p - vec3(-.28, 0, .17)) - .060, 5.);
}
void ram(vec3 p) {
  vec3 q = vec3(p.x, abs(p.y), p.z);
  part(plate(poly7(q.xy, vec2(1.20, -.05), vec2(1.08, .22), vec2(.92, .74), vec2(.70, .80), vec2(.66, .48), vec2(.50, .24), vec2(.46, -.05)), p.z, -.12, .13, .10), 1.);
  part(plate(poly5(q.xy, vec2(1.04, -.05), vec2(.94, .24), vec2(.84, .52), vec2(.72, .30), vec2(.66, -.05)), p.z, .0, .20, .05), 2.);
  part(box(p - vec3(.02, 0, .0), vec3(.62, .135, .12), .03), 3.);
  for (int i = 0; i < 5; i++) part(box(p - vec3(-.34 + .18 * float(i), 0, .03), vec3(.045, .185, .135), .02), 1.);
  part(plate(poly7(q.xy, vec2(-.30, -.05), vec2(-.36, .30), vec2(-.52, .52), vec2(-1.02, .56), vec2(-1.16, .40), vec2(-1.10, .12), vec2(-1.02, -.05)), p.z, -.13, .15, .08), 1.);
  part(plate(poly5(q.xy, vec2(-.46, -.05), vec2(-.52, .22), vec2(-.84, .30), vec2(-.98, .16), vec2(-.98, -.05)), p.z, .0, .24, .06), 2.);
  part(rod(q, vec3(-.96, .38, .12), vec3(-.10, .38, .12), .050, .040), 3.);
  part(rod(q, vec3(-.10, .38, .12), vec3(.34, .38, .12), .024, .024), 7.);
  part(length(q - vec3(.355, .38, .12)) - .022, 6.);
  part(box(q - vec3(-.66, .0, .25), vec3(.085, .13, .05), .02), 2.);
  part(box(q - vec3(-.575, .0, .262), vec3(.012, .10, .014), .005), 6.);
  part(box(q - vec3(-1.10, .27, .0), vec3(.07, .085, .065), .03), 5.);
  part(box(q - vec3(-1.03, .0, .05), vec3(.06, .07, .07), .03), 5.);
  part(rod(q, vec3(.72, .62, .11), vec3(1.05, .48, .06), .030, .012), 7.);
}
void crescent(vec3 p) {
  vec3 q = vec3(p.x, abs(p.y), p.z);
  float outer = length(p.xy - vec2(-.10, 0)) - 1.05, inner = length((p.xy - vec2(.46, 0)) * vec2(1., 1.06)) - .84;
  part(plate(max(outer, -inner), p.z, -.11, .12, .16), 1.);
  part(plate(max(outer + .13, -(inner - .10)), p.z, .0, .20, .05), 2.);
  float a = atan(q.y, -(p.x + .10));
  for (int i = 0; i < 6; i++) {
    float t = .14 + .32 * float(i);
    vec2 d = vec2(-cos(t), sin(t));
    part(rod(q, vec3(vec2(-.10, 0) + d * .84, .12), vec3(vec2(-.10, 0) + d * (1.34 - .04 * float(i)) + vec2(-.10, 0), -.02), .050, .006), 7.);
  }
  part(rod(p, vec3(-1.02, 0, .04), vec3(.30, 0, .03), .17, .075), 3.);
  part(plate(poly5(q.xy, vec2(.44, -.05), vec2(.20, .10), vec2(-.50, .20), vec2(-.92, .15), vec2(-.96, -.05)), p.z, .0, .24, .08), 1.);
  part(rod(p, vec3(-.86, 0, .22), vec3(.10, 0, .20), .050, .030), 2.);
  part(egg(p - vec3(.20, 0, .15), vec3(.15, .070, .075)), 4.);
  for (int i = 0; i < 4; i++) part(length(q - vec3(-.10 - .90 * cos(.42 + .33 * float(i)), .90 * sin(.42 + .33 * float(i)), .195)) - .034, 5.);
  part(rod(q, vec3(-.42, .15, .02), vec3(-.34, .62, .0), .045, .035), 3.);
  part(rod(q, vec3(.34, .88, .05), vec3(.66, .77, .02), .050, .012), 3.);
  part(length(q - vec3(.685, .762, .02)) - .024, 6.);
  part(length((q - vec3(-1.17, .0, .03)) * vec3(1., .62, 1.)) - .075, 5.);
}
void ray(vec3 p) {
  vec3 q = vec3(p.x, abs(p.y), p.z);
  float span = 1. - smoothstep(0., 1.02, q.y);
  float mid = -.10 - .26 * q.y * q.y + .10 * sin(q.y * 3.4), chord = .74 * pow(max(span, 0.), .62) + .015;
  float wing = length(vec2((p.x - mid) / max(chord, .02), 0.)) - 1.;
  float d2 = max(wing * chord * .62, q.y - 1.03);
  float crown = .17 * pow(max(span, 0.), 1.4) * sqrt(max(0., 1. - pow((p.x - mid) / max(chord, .02), 2.))) + .022;
  part(max(d2, abs(p.z) - crown) * .62, 1.);
  part(rod(q, vec3(.42, .13, .0), vec3(.78, .21, .0), .070, .022), 1.);
  part(rod(p, vec3(-.55, 0, .10), vec3(.40, 0, .15), .055, .045), 2.);
  part(egg(p - vec3(.34, 0, .125), vec3(.17, .070, .085)), 4.);
  part(rod(p, vec3(-.62, 0, .04), vec3(-1.15, 0, .0), .060, .022), 3.);
  part(rod(p, vec3(-1.15, 0, .0), vec3(-1.62, 0, .0), .020, .005), 7.);
  for (int i = 0; i < 4; i++) {
    float y = .20 + .17 * float(i);
    part(rod(q, vec3(.30 - .10 * float(i), y, .125 - .022 * float(i)), vec3(-.50 + .01 * float(i), y + .04, .070 - .012 * float(i)), .013, .007), i == 1 ? 5. : 7.);
  }
  part(length((q - vec3(-.70, .15, .02)) * vec3(.7, 1., 1.)) - .042, 5.);
  part(length(q - vec3(.80, .215, .0)) - .024, 6.);
}
void starbase(vec3 p) {
  float a = atan(p.y, p.x), six = mod(a + .5236, 1.0472) - .5236, three = mod(a, 2.0944) - 1.0472;
  vec3 s = vec3(length(p.xy) * cos(six), length(p.xy) * sin(six), p.z), t = vec3(length(p.xy) * cos(three), length(p.xy) * sin(three), p.z);
  part(hoop(p, .98, vec2(.090, .062), .03), 1.);
  part(hoop(p, .98, vec2(.050, .088), .02), 2.);
  part(hoop(p, .885, vec2(.006, .020), .004), 6.);
  part(rod(s, vec3(.30, 0, .02), vec3(.92, 0, .0), .042, .034), 1.);
  part(box(s - vec3(.62, 0, .02), vec3(.07, .075, .055), .02), 3.);
  part(rod(p, vec3(0, 0, -.52), vec3(0, 0, .40), .17, .19), 3.);
  for (int i = 0; i < 4; i++) part(hoop(p - vec3(0, 0, -.38 + .20 * float(i)), .25 + .05 * float(i), vec2(.05, .035), .02), i == 2 ? 2. : 1.);
  part(hoop(p - vec3(0, 0, .30), .40, vec2(.075, .05), .03), 1.);
  part(max(length(p - vec3(0, 0, .30)) - .37, .30 - p.z), 4.);
  for (int i = 0; i < 3; i++) part(max(abs(length(p - vec3(0, 0, .30)) - .375) - .012, abs(dot(p.xy, vec2(cos(1.0472 * float(i)), sin(1.0472 * float(i))))) - .012), 1.);
  part(rod(p, vec3(0, 0, .66), vec3(0, 0, 1.02), .020, .006), 7.);
  part(length(p - vec3(0, 0, 1.03)) - .022, 6.);
  part(rod(t, vec3(1.02, 0, .0), vec3(1.42, 0, .0), .055, .045), 3.);
  part(egg(t - vec3(1.52, 0, .0), vec3(.20, .20, .075)), 1.);
  part(hoop(t - vec3(1.52, 0, .03), .125, vec2(.012, .05), .006), 5.);
  part(box(t - vec3(1.22, 0, .05), vec3(.035, .15, .018), .01), 7.);
  part(rod(vec3(t.x, abs(t.y), t.z), vec3(1.16, .16, .05), vec3(1.34, .20, .05), .032, .020), 2.);
  part(rod(vec3(p.xy, p.z), vec3(0, 0, -.52), vec3(0, 0, -.72), .10, .03), 5.);
}
vec2 map(vec3 p) {
  best = ember = 1e3; found = vec2(1e3, 0.);
  if (uPick == 0) cruiser(p); else if (uPick == 1) raider(p); else if (uPick == 2) ram(p); else if (uPick == 3) crescent(p); else if (uPick == 4) ray(p); else starbase(p);
  return found;
}
vec3 facing(vec3 p) {
  vec2 e = vec2(.0016, -.0016);
  return normalize(e.xyy * map(p + e.xyy).x + e.yyx * map(p + e.yyx).x + e.yxy * map(p + e.yxy).x + e.xxx * map(p + e.xxx).x);
}

// Hull plating: each square of hull is cut again and again, never in the same place, until only panels are left.
// Gives the panel's own shade, and 0 on the seam around it.
vec2 panels(vec2 p, float size) {
  vec2 cell = floor(p / size), low = vec2(0), high = vec2(1), f = p / size - cell;
  float id = hash(cell + 7.);
  for (int i = 0; i < 5; i++) {
    float r = hash(cell + low * 31. + high * 17. + float(i) * 3.3);
    if (i > 2 && r < .35) break;
    vec2 span = high - low;
    float cut = mix(.28, .72, hash(vec2(r * 91., id * 37.)));
    if (span.x > span.y * mix(.7, 2., r)) { float at = low.x + span.x * cut; if (f.x < at) high.x = at; else low.x = at; }
    else { float at = low.y + span.y * cut; if (f.y < at) high.y = at; else low.y = at; }
    id = hash(low * 53. + high * 29. + cell);
  }
  vec2 e = min(f - low, high - f) * size;
  return vec2(id, smoothstep(.0012, .0042, min(e.x, e.y)));
}
vec3 glowOf(int s) { return s == 0 ? vec3(.25, .75, 1.3) : s == 1 ? vec3(1.5, .55, .10) : s == 2 ? vec3(1.5, .80, .22) : s == 3 ? vec3(1.5, .14, .08) : s == 4 ? vec3(.30, 1.4, .75) : vec3(.35, .85, 1.3); }
vec3 lampOf(int s) { return s == 0 || s == 5 ? vec3(1.5, 1.25, .8) : s == 4 ? vec3(1.1, 1.5, .5) : vec3(1.6, .30, .12); }
vec3 paintOf(int s, float what) {
  if (what < 1.5) return s == 0 ? vec3(.62, .66, .70) : s == 1 ? vec3(.24, .115, .075) : s == 2 ? vec3(.235, .215, .125) : s == 3 ? vec3(.165, .040, .045) : s == 4 ? vec3(.060, .205, .175) : vec3(.48, .51, .55);
  if (what < 2.5) return s == 0 ? vec3(.36, .44, .53) : s == 1 ? vec3(.115, .095, .095) : s == 2 ? vec3(.30, .135, .050) : s == 3 ? vec3(.060, .052, .062) : s == 4 ? vec3(.145, .30, .185) : vec3(.56, .40, .16);
  if (what < 3.5) return vec3(.085, .090, .10);
  return s == 0 || s == 5 ? vec3(.58, .47, .26) : s == 4 ? vec3(.34, .36, .18) : vec3(.33, .25, .17);
}
void main() {
  float wide = uPick == 5 ? 3.75 : uPick == 3 ? 3.0 : uPick == 4 ? 2.75 : uPick == 1 ? 2.55 : uPick == 2 ? 2.62 : 3.16;
  vec2 mid = uPick == 0 ? vec2(.02, 0) : uPick == 1 ? vec2(-.24, 0) : uPick == 2 ? vec2(.02, 0) : uPick == 3 ? vec2(-.24, 0) : uPick == 4 ? vec2(-.38, 0) : vec2(0, -.02);
  vec2 s = (gl_FragCoord.xy / uSize - .5) * vec2(wide, wide * uSize.y / uSize.x) + mid;
  vec3 eye = vec3(s, 2.2), go = vec3(0, 0, -1);
  mat3 tilt = mat3(1.);
  if (uPick == 5) { float c = cos(.90), n = sin(.90); tilt = mat3(1, 0, 0, 0, c, -n, 0, n, c); eye = tilt * vec3(s, 3.); go = tilt * go; eye.xy = turn(.22) * eye.xy; go.xy = turn(.22) * go.xy; }
  vec3 sun = normalize(vec3(-.55, .62, .72));
  float t = 0., nearest = 9.;
  vec2 h;
  for (int i = 0; i < STEPS; i++) {
    h = map(eye + go * t);
    nearest = min(nearest, ember);
    if (h.x < .0006 || t > 5.) break;
    t += h.x * .72;
  }
  vec3 shine = glowOf(uPick);
  if (h.x > .004) { float a = .75 * exp(-nearest * 20.); gl_FragColor = vec4(clamp(shine, 0., 1.), a * smoothstep(.02, .10, a)); return; }
  vec3 p = eye + go * t, n = facing(p);
  float what = h.y;
  vec2 flat_ = abs(n.z) > .45 ? p.xy : abs(n.y) > abs(n.x) ? p.xz : p.yz;
  vec2 sym = vec2(flat_.x, abs(n.z) > .45 && uPick != 5 ? abs(flat_.y) : flat_.y);
  if (uPick == 5 && abs(n.z) > .45) sym = vec2(length(p.xy) * 1.2, atan(p.y, p.x) * .9);
  vec2 big = panels(sym + .07, .42), small = panels(sym + 2.3, .13);
  float wear = fbm(p.xy * 5. + p.z * 3.), fine = fbm(p.xy * 38.);
  vec3 col = paintOf(uPick, what), lit = vec3(0);
  float gloss = .35, metal = .35;
  if (what < 2.5) {
    col *= (.80 + .34 * big.x) * mix(.62, 1., big.y) * (big.x > .55 ? .90 + .07 * small.y + .12 * small.x : 1.);
    col *= .74 + .5 * wear;
    col = mix(col, col * .35, smoothstep(.50, .80, fine) * .16);
    vec2 w = vec2(sym.x * 58., sym.y * 50.);
    float port = step(.965, hash(floor(w) + 5.)) * step(length(fract(w) - .5), .26) * step(.35, big.x);
    if (uPick == 0 || uPick == 3 || uPick == 5) lit += port * mix(shine, vec3(1.3, 1.05, .7), .65) * 1.5;
  } else if (what < 3.5) { col *= .6 + .9 * small.x; col *= mix(.4, 1., small.y); gloss = .6; metal = .7; }
  else if (what < 4.5) { col = vec3(.012, .020, .030); gloss = 1.; lit += shine * .10 * smoothstep(.2, .9, noise(p.xy * 30.)); if (uPick == 5) { vec2 g = fract(vec2(atan(p.y, p.x) * 7.6, p.z * 24.)); lit += vec3(.9, .75, .45) * step(.62, hash(floor(vec2(atan(p.y, p.x) * 7.6, p.z * 24.)))) * step(.2, g.x) * step(.3, g.y) * .55; } }
  else if (what < 5.5) { lit += shine * 2.6 * (.55 + .8 * max(n.z, 0.)); col = vec3(0); }
  else if (what < 6.5) { lit += lampOf(uPick) * 4.5; col = vec3(0); }
  else { gloss = .8; metal = .8; col *= .7 + .6 * wear; }
  float ao = 0.;
  for (int i = 1; i <= 5; i++) { float d = .022 * float(i * i) * .6; ao += (d - map(p + n * d).x) / d * .22; }
  ao = clamp(1. - ao, 0., 1.);
  float shade = 1.;
  for (float k = .02; k < 1.1;) { float d = map(p + sun * k + n * .004).x; shade = min(shade, 14. * d / k); k += clamp(d, .012, .09); if (shade < .01) break; }
  shade = clamp(shade, 0., 1.);
  vec3 half_ = normalize(sun - go);
  float key = max(dot(n, sun), 0.) * shade, spec = pow(max(dot(n, half_), 0.), mix(14., 90., gloss)) * shade * (.25 + gloss);
  float rim = pow(1. - max(dot(n, -go), 0.), 2.5);
  vec3 c = col * (key * vec3(3.1, 2.95, 2.7) + ao * vec3(.34, .44, .62) * (1. + n.z) + rim * ao * shine * .35);
  c += spec * mix(vec3(.55), col * 3.5, metal) * vec3(1.1, 1.05, .95) + rim * ao * vec3(.10, .14, .20);
  c *= mix(.45, 1., ao);
  // what the engines throw on the plates beside them
  float near = 0.;
  for (int i = 1; i <= 4; i++) { vec2 m = map(p + n * .05 * float(i)); if (abs(m.y - 5.) < .1) near += .25 / (1. + m.x * 60.); }
  c += (lit + shine * near * 2.2 * (col + .05));
  gl_FragColor = vec4(film(c * .30), 1.);
}
