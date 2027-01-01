// BSD Blocks: the open-source Scratch GUI, opened on one of the museum's projects.
//   editor/index.html?project=robots   loads ../robots/robots.sb3
(function () {
  const app = document.getElementById('app');
  if (!window.GUI || !window.React || !window.ReactDOM) {
    app.innerHTML =
      '<div class="bsd-missing"><h2>The block editor is not installed yet</h2>' +
      '<p>From the <code>source-museum</code> folder run <code>npm install</code> and then ' +
      '<code>npm run editor:fetch</code>. It downloads the open-source Scratch GUI 4.1.7 (BSD 3-Clause) ' +
      'into <code>editor/vendor/</code>.</p></div>';
    return;
  }
  const params = new URLSearchParams(location.search);
  const name = (params.get('project') || '').replace(/[^a-z0-9-]/gi, '');
  document.getElementById('title').textContent = name ? `· ${name}` : '';
  if (name) document.getElementById('back').href = `../${name}/index.html`;

  const GUI = window.GUI.default || window.GUI;
  const { AppStateHOC, setAppElement } = window.GUI;
  setAppElement(app);
  const Editor = AppStateHOC(GUI);
  // scratch-gui fetches `${projectHost}/${projectId}`; the museum keeps each project beside its page
  const host = new URL('../', location.href).href.replace(/\/$/, '');
  ReactDOM.render(
    React.createElement(Editor, {
      projectHost: host,
      projectId: name ? `${name}/${name}.sb3` : '0',
      canSave: false,
      canCreateNew: false, // File > New would open Scratch's default project, with the Scratch Cat
      canEditTitle: false,
      showComingSoon: false,
      backpackVisible: false,
      onClickLogo: () => { location.href = document.getElementById('back').href; },
    }),
    app,
  );
  // the Tutorials library is Scratch's own (its videos and characters): keep it out of our editor
  new MutationObserver(() => {
    for (const el of document.querySelectorAll('[class*="menu-bar_menu-bar-item"]')) if (el.textContent.trim() === 'Tutorials') el.style.display = 'none';
  }).observe(document.body, { childList: true, subtree: true });
})();
