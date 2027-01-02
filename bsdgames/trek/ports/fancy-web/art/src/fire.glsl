// A sun for the star in a sector (0), and two ways for a ship to end (1, 2).
void main() {
  vec2 p = (gl_FragCoord.xy / uSize - .5) * 2.;
  float r = length(p), a = atan(p.y, p.x);
  vec3 c; float alpha;
  if (uPick == 0) {
    float R = .36, n = sqrt(max(0., 1. - r * r / (R * R)));
    vec2 s = p / (n * .6 + .5);
    float cells = fbm(s * 15.) * .6 + ridge(s * 7.) * .4, spots = smoothstep(.70, .80, fbm(s * 5. + 4.));
    vec3 disc = mix(vec3(1.3, .42, .07), vec3(2.6, 1.75, .75), smoothstep(.25, .75, cells)) * (.45 + .75 * n) * (1. - .6 * spots);
    float ring = vec2(cos(a), sin(a)).x * 2.;
    float jets = fbm(vec2(cos(a), sin(a)) * 3.2 + r * .9), far = max(r - R, 0.);
    vec3 crown = vec3(1.5, .62, .16) * (exp(-far * 15.) * .95 + exp(-far * 5.2) * (.10 + .85 * pow(jets, 2.2)));
    float loop_ = exp(-pow((r - R - .05 * smoothstep(.55, .75, noise(vec2(a * 3., 2.)))) * 60., 2.)) * smoothstep(.5, .7, noise(vec2(a * 3., 2.)));
    crown += vec3(1.6, .45, .12) * loop_ * .8;
    float in_ = smoothstep(R + .006, R - .006, r);
    c = mix(crown, disc, in_) * smoothstep(1., .72, r + 0. * ring);
    alpha = clamp(max(in_, max(c.r, c.g) * 1.05), 0., 1.);
    c = film(c * .30);
  } else {
    float seed = float(uPick) * 9.7;
    vec2 dir = vec2(cos(a), sin(a));
    float arms = ridge(dir * (uPick == 1 ? 2.4 : 4.2) + seed), lumps = fbm(p * 4.2 + seed + fbm(p * 3.) * 1.6), fine = ridge(p * 7. + lumps * 2. + seed);
    float reach = (uPick == 1 ? .50 : .40) + .44 * pow(arms, uPick == 1 ? 2.2 : 4.) + .14 * (lumps - .5), d = r / reach;
    float body = smoothstep(1., .55, d + .34 * (1. - fine)), heat = clamp(1.25 - d * .95 + .75 * (fine - .6) + .3 * (lumps - .5), 0., 1.3);
    c = mix(vec3(.05, .022, .016), vec3(.70, .10, .02), smoothstep(.15, .45, heat));
    c = mix(c, vec3(1.8, .58, .08), smoothstep(.38, .68, heat)); c = mix(c, vec3(3.2, 2.1, .95), smoothstep(.62, .95, heat));
    c += vec3(5., 4.2, 3.) * exp(-r * r * 34.);
    float streak = pow(noise(vec2(a * 17., seed)), 9.) * smoothstep(.98, .3, r) * smoothstep(.15, .4, r);
    c += vec3(2.4, 1.1, .3) * streak * 2.2;
    vec2 g = p * 23.; float spark = step(.93, hash(floor(g) + seed)) * smoothstep(.24, .05, length(fract(g) - .5)) * smoothstep(1., .6, r) * smoothstep(.3, .6, r);
    c += vec3(2.8, 1.3, .4) * spark;
    float wave = uPick == 2 ? exp(-pow((length(p * vec2(1., 1.)) - .86) * 34., 2.)) * (.25 + .5 * lumps) : 0.;
    c += vec3(.7, .85, 1.1) * wave;
    alpha = clamp(body * .96 + streak * 2. + spark + wave * .7 + exp(-r * 4.) * .6, 0., 1.) * smoothstep(1., .90, r);
    c = film(c * .20);
  }
  gl_FragColor = vec4(c, alpha);
}
