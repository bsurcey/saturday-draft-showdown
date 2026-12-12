(() => {
  if (new URLSearchParams(location.search).get('type') !== 'source') return;

  document.documentElement.classList.add('source-type');
  const stylesheet = document.createElement('link');
  stylesheet.rel = 'stylesheet';
  stylesheet.href = '/source-type.css';
  document.head.append(stylesheet);

  document.addEventListener('DOMContentLoaded', () => {
    for (const link of document.querySelectorAll('a[href^="/"]')) {
      const url = new URL(link.href);
      if (url.origin !== location.origin) continue;
      if (!['/', '/how-to-play', '/how-to-play.html', '/draft-archive', '/draft-archive.html'].includes(url.pathname)) continue;
      url.searchParams.set('type', 'source');
      link.href = url.href;
    }
  });
})();
