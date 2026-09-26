// Hash routes (relative-path friendly, works from file:// and any sub-path):
//
//   #/                         entrance (hall, or directory on low-end devices)
//   #/hall                     the 3D hall, entrance view
//   #/zone/<category-id>       a zone
//   #/directory[?filters]      the 2D Directory (filters: q, state, cat, mp, style)
//   #/game/<name>              a program's detail panel (both views)
//   #/game/<name>/<port>       …with a port selected
//   #/play/<name>/<port>       a released port, full window
//   #/read/<repo-path.md>      a canonical doc / README / ADR in the reader
//   #/heritage                 the BSDGames story

export function parse(hash = location.hash) {
  const h = hash.replace(/^#/, '');
  const [path, query = ''] = h.split('?');
  const parts = path.split('/').filter(Boolean).map(decodeURIComponent);
  const [head, a, b] = parts;
  switch (head) {
    case undefined: return { name: 'home' };
    case 'hall': return { name: 'hall' };
    case 'directory': return { name: 'directory', query };
    case 'zone': return { name: 'zone', zone: a };
    case 'game': return { name: 'game', game: a, port: b ?? null };
    case 'play': return { name: 'play', game: a, port: b ?? null };
    case 'read': return { name: 'read', path: parts.slice(1).join('/') };
    case 'heritage': return { name: 'heritage' };
    default: return { name: 'home' };
  }
}

export function href(route) {
  switch (route.name) {
    case 'hall': return '#/hall';
    case 'directory': return '#/directory' + (route.query ? '?' + route.query : '');
    case 'zone': return `#/zone/${route.zone}`;
    case 'game': return `#/game/${route.game}` + (route.port ? `/${route.port}` : '');
    case 'play': return `#/play/${route.game}/${route.port}`;
    case 'read': return `#/read/${route.path}`;
    case 'heritage': return '#/heritage';
    default: return '#/';
  }
}

export function go(route, { replace = false } = {}) {
  const target = typeof route === 'string' ? route : href(route);
  if (location.hash === target) { window.dispatchEvent(new HashChangeEvent('hashchange')); return; }
  if (replace) history.replaceState(null, '', target);
  else location.hash = target;
  if (replace) window.dispatchEvent(new HashChangeEvent('hashchange'));
}

export function onRoute(fn) {
  window.addEventListener('hashchange', () => fn(parse()));
}
