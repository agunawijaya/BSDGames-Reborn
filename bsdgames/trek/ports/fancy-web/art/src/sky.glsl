// Seven skies, one for each kind of quadrant.
float solid = 0.; // where something stands in front of the far stars

vec3 stars(vec2 p, float many, float size) {
  vec3 c = vec3(0);
  for (int k = 0; k < 4; k++) {
    float s = (26. + 34. * float(k)) * size;
    vec2 q = p * s + float(k) * 17.3, i = floor(q);
    float h = hash(i + 3.1);
    vec2 at = .2 + .6 * vec2(hash(i + 11.), hash(i + 23.));
    float r = length(fract(q) - at), mag = pow(hash(i + 41.), 7.);
    vec3 tint = mix(vec3(1., .72, .48), vec3(.62, .78, 1.), hash(i + 57.));
    c += step(1. - many, h) * tint * (exp(-r * r * mix(900., 260., mag)) * (.35 + 3. * mag) + mag * .03 / (r * r * 90. + .12) * smoothstep(.5, .1, r));
  }
  return c;
}
vec3 flare(vec2 p, vec3 tint, float power) {
  float r = length(p);
  float cross_ = exp(-abs(p.x) * 420.) * exp(-abs(p.y) * 22.) + exp(-abs(p.y) * 420.) * exp(-abs(p.x) * 22.);
  return tint * power * (exp(-r * r * 9000.) * 6. + .0011 / (r * r + .0006) + cross_ * 1.1);
}
vec2 warp(vec2 p, float k) { return p + k * (vec2(fbm(p * 1.7 + 1.3), fbm(p * 1.7 + 8.1)) - .5); }

vec3 whirlpool(vec2 p) {
  vec2 q = turn(-.42) * (p - vec2(.06, .02)); q.y *= 1.85;
  float r = length(q), a = atan(q.y, q.x);
  float arm = cos(2. * a - 7.2 * log(r + .035) + (fbm(q * 5.) - .5) * 1.5), arms = pow(.5 + .5 * arm, 2.2);
  float disc = exp(-r * 2.5), knots = fbm(q * 13. + 2.), dust = ridge(warp(q * 3.4, .5));
  vec3 c = mix(vec3(.10, .22, .46), vec3(.55, .70, .95), arms) * disc * (.18 + 1.35 * arms * smoothstep(.25, .75, knots));
  c += vec3(.95, .22, .34) * pow(arms, 3.) * smoothstep(.56, .78, fbm(q * 17. + 9.)) * disc * 1.5;
  c += vec3(1.3, .92, .58) * (exp(-r * 13.) * 1.5 + exp(-r * 5.) * .28);
  float lane = smoothstep(.55, .86, dust) * smoothstep(.03, .2, r) * (.35 + .65 * smoothstep(.6, .1, arms));
  c *= 1. - .72 * lane;
  c += stars(q * 1.6, .5, 2.6) * disc * (.3 + 1.3 * arms) * 1.1;
  return c + stars(p, .07, 1.) * .8;
}
vec3 foundry(vec2 p) {
  vec2 q = warp(p * 1.5 + vec2(2.1, .4), 1.1);
  float gas = fbm(q * 1.5), fold = ridge(q * 2.1 + gas), heat = exp(-length(p - vec2(.22, .16)) * 2.1);
  vec3 c = mix(vec3(.030, .010, .045), vec3(.62, .12, .20), smoothstep(.30, .72, gas)) * (.35 + 1.5 * heat);
  c += vec3(1.1, .48, .16) * pow(fold, 4.) * heat * 1.9 + vec3(.10, .36, .48) * smoothstep(.45, .8, fbm(q * 1.2 + 6.)) * (1. - heat) * .55;
  // a cliff of cold dust, its crest lit by the young stars above it
  float cloud = 0., edge = 0.;
  for (int i = 0; i < 3; i++) {
    float f = float(i), crest = -.16 - .11 * f + .30 * (fbm(vec2(p.x * 1.5 + f * 5., 2. + f)) - .5) + .20 * (ridge(vec2(p.x * 3.1 + f * 9., p.y * 1.2)) - .6) - .10 * p.x;
    float d = p.y - crest + .05 * (fbm(p * 11. + f) - .5), body = fbm(p * vec2(6., 4.) + f * 3.);
    float on = smoothstep(.012, -.03, d), lip = exp(-abs(d) * 34.) * smoothstep(-.8, .3, p.x + .3);
    c = mix(c, mix(vec3(.34, .12, .07), vec3(.045, .022, .040), smoothstep(0., .22, -d)) * (.4 + 1.5 * body), on);
    c += vec3(1.3, .62, .26) * lip * (.25 + body) * (.95 - .2 * f);
    cloud = max(cloud, on);
  }
  solid = cloud;
  for (int i = 0; i < 6; i++) { vec2 at = vec2(.22, .16) + .13 * vec2(hash(vec2(i, 1)) - .5, hash(vec2(i, 2)) - .5) * 2.; c += flare(p - at, vec3(.75, .85, 1.), .55 * (.3 + hash(vec2(i, 3)))); }
  return c + stars(p, .06, 1.) * (1. - cloud) * .8;
}
vec3 sisters(vec2 p) {
  vec2 q = warp(p * 1.3 - 3., .9);
  float silk = ridge(turn(.5) * q * vec2(1.1, 3.1)), veil = fbm(q * 1.6);
  vec3 c = vec3(.004, .010, .026) + vec3(.06, .20, .46) * smoothstep(.34, .78, veil) * .8;
  vec2 at[6]; at[0] = vec2(-.30, .18); at[1] = vec2(-.06, .26); at[2] = vec2(.14, .06); at[3] = vec2(-.16, -.04); at[4] = vec2(.36, .24); at[5] = vec2(.06, -.20);
  for (int i = 0; i < 6; i++) { vec2 d = p - at[i]; float near = exp(-length(d) * 5.5); c += vec3(.24, .50, .95) * near * (.25 + 1.6 * pow(silk, 3.)) * (.7 + .4 * hash(vec2(i, 8))); c += flare(d, vec3(.60, .78, 1.), .75 * (.55 + hash(vec2(i, 5)) * .8)); }
  return c * (.55 + .7 * silk) + stars(p, .085, 1.) * .8;
}
vec3 river(vec2 p) {
  vec2 q = turn(.52) * p; float bend = q.y + .06 * sin(q.x * 2.3);
  float band = exp(-bend * bend * 13.), core = exp(-dot(q - vec2(.25, 0), q - vec2(.25, 0)) * vec2(3.).x), grain = fbm(q * vec2(4., 7.) + 3.);
  float lane = smoothstep(.44, .74, ridge(warp(q * vec2(1.6, 3.6), .7)) * (.55 + .75 * exp(-bend * bend * 60.)));
  vec3 c = vec3(.006, .007, .014) + mix(vec3(.16, .17, .28), vec3(.78, .54, .34), core) * band * (.25 + 1.1 * grain);
  c *= 1. - .86 * lane * smoothstep(.02, .5, band);
  c += vec3(.75, .15, .24) * smoothstep(.66, .84, fbm(q * 6. + 11.)) * band * .9 * (1. - lane);
  c += stars(q, .55, 2.3) * band * (1. - .8 * lane) * .75 + stars(q * 1.3 + 5., .35, 1.5) * band * .5 * (1. - lane);
  return c + stars(p, .07, 1.) * .8;
}
vec3 ember(vec2 p) {
  vec2 o = p - vec2(-.05, .02); float a = atan(o.y, o.x), r = length(o * vec2(.86, 1.05));
  float rough = fbm(vec2(cos(a), sin(a)) * 2.2 + 3.) * .22 + .06 * fbm(o * 9.), shell = r + rough - .11;
  float web = ridge(warp(o * 4.2, .6)), web2 = ridge(warp(o * 7. + 4., .5));
  float rim = exp(-pow((shell - .40) * 13., 2.)), inside = smoothstep(.46, .22, shell);
  vec3 c = vec3(.006, .005, .012) + vec3(.05, .025, .07) * fbm(p * 2.);
  c += rim * (vec3(1.1, .24, .12) * pow(web, 3.) * 2.6 + vec3(.9, .5, .18) * pow(web2, 6.) * 3.);
  c += inside * (vec3(.10, .40, .55) * pow(web2, 3.) * 1.1 + vec3(.05, .10, .22) * fbm(o * 5.) + vec3(.95, .30, .14) * pow(web, 8.) * 2.4);
  c += vec3(.14, .42, .60) * exp(-pow((shell - .47) * 26., 2.)) * .5;
  c += flare(o - vec2(.01, -.02), vec3(.7, .9, 1.), .5);
  return c + stars(p, .08, 1.) * (1. - .5 * inside) * .8;
}
vec3 giant(vec2 p) {
  vec2 q = warp(p * 1.2 + 5., .8);
  vec3 c = vec3(.004, .008, .012) + vec3(.045, .15, .14) * smoothstep(.36, .8, fbm(q * 1.5)) + vec3(.22, .14, .05) * pow(ridge(q * 1.7), 4.) * .6;
  c += stars(p, .08, 1.) * .85;
  vec2 o = p - vec2(.56, -.40); float R = .46, r = length(o); vec3 sun = normalize(vec3(-.72, .50, .34));
  vec2 k = turn(.36) * o; float ring = length(k * vec2(1., 3.9)), t = (ring - .60) / .42;
  float grooves = .45 + .55 * noise(vec2(t * 46., 1.)) * (.6 + .6 * noise(vec2(t * 9., 4.))); float on = smoothstep(0., .02, t) * smoothstep(1., .96, t) * (1. - .85 * smoothstep(.02, .0, abs(t - .62) - .012)) * grooves;
  vec3 ringTint = mix(vec3(.62, .48, .32), vec3(.42, .46, .48), t); bool front = k.y < 0.;
  float dark = smoothstep(-.02, .03, abs(dot(o, normalize(vec2(.50, .72)))) - R * .96 + step(dot(o, sun.xy), 0.) * 0.); if (dot(o, sun.xy) > 0.) dark = 1.;
  if (!front) c = mix(c, ringTint * .95 * dark + .01, on * .85);
  if (r < R) {
    vec3 n = vec3(o / R, sqrt(1. - r * r / (R * R))); vec2 b = turn(.36) * n.xy; float lat = b.y + .30 * n.z * .26;
    float flow = fbm(vec2(b.x * 2.6 + n.z, lat * 17.)) - .5, belt = .5 + .5 * sin(lat * 27. + flow * 3.4);
    vec3 s = mix(vec3(.46, .30, .17), vec3(.78, .64, .44), belt); s = mix(s, vec3(.52, .20, .10), smoothstep(.62, .8, noise(vec2(lat * 9., 3.))) * .7); s *= .82 + .5 * fbm(vec2(b.x * 9., lat * 60.));
    float light = max(dot(n, sun), 0.);
    float shadow = smoothstep(.0, .02, abs(lat + .20) - .045); s *= light * 1.9 * mix(.25, 1., shadow);
    solid = 1.; c = mix(c, s + vec3(.35, .26, .15) * pow(1. - n.z, 3.) * light, smoothstep(R, R - .003, r));
  }
  if (front) c = mix(c, ringTint * .95, on * .88); solid = max(solid, on);
  vec2 m = p - vec2(-.52, .27); float mr = length(m) / .035; if (mr < 1.) { solid = 1.; vec3 n = vec3(m / .035, sqrt(1. - mr * mr)); c = vec3(.46, .43, .40) * (.55 + .7 * fbm(m * 130.)) * max(dot(n, sun), 0.) * 1.7; }
  return c;
}
vec3 curtain(vec2 p) {
  vec2 q = turn(-.25) * p; float sway = .16 * sin(q.x * 2.1 + 1.) + .10 * (fbm(vec2(q.x * 2.2, 4.)) - .5);
  float d = q.y - sway, silk = ridge(vec2(q.x * 9. + fbm(q * 4.) * 2., d * 2.2 + 3.)), fine = ridge(vec2(q.x * 21. + fbm(q * 7.) * 3., d * 3.));
  float fall = smoothstep(-.03, .02, d + .05 * silk) * exp(-max(d, 0.) * 4.2);
  float low = smoothstep(.04, -.02, d) * exp(min(d, 0.) * 7.);
  vec3 c = vec3(.008, .005, .018) + vec3(.055, .03, .11) * fbm(p * 2. + 3.);
  c += fall * (mix(vec3(.18, .62, .66), vec3(.46, .20, .80), smoothstep(.0, .42, d)) * (pow(silk, 3.) * 1.7 + pow(fine, 5.) * 1.2) + vec3(.05, .08, .16));
  c += low * vec3(.80, .18, .42) * pow(fine, 4.) * 1.1;
  return c + stars(p, .085, 1.) * .85;
}
void main() {
  vec2 p = (gl_FragCoord.xy - .5 * uSize) / uSize.y;
  vec3 c = uPick == 0 ? whirlpool(p) : uPick == 1 ? foundry(p) : uPick == 2 ? sisters(p) : uPick == 3 ? river(p) : uPick == 4 ? ember(p) : uPick == 5 ? giant(p) : curtain(p);
  float light = uPick == 0 ? .75 : uPick == 1 ? .17 : uPick == 2 ? .15 : uPick == 3 ? .26 : uPick == 4 ? .20 : uPick == 5 ? .30 : .16;
  c = mix(vec3(dot(c, vec3(.3, .6, .1))), c, 1.25);
  gl_FragColor = vec4(film(max(c, 0.) * light + stars(p * 1.07 + 3., .10, 1.1) * .55 * (1. - solid)), 1.);
}
