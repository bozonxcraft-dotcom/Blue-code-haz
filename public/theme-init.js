(function () {
  try {
    var saved = localStorage.getItem('bluecodet:theme');
    var prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    var isDark = saved ? saved === 'dark' : prefersDark;
    if (isDark) {
      document.documentElement.classList.add('dark');
      var meta = document.querySelector('meta[name="theme-color"]');
      if (meta) meta.setAttribute('content', '#060D1A');
    }

    var comfortRaw = localStorage.getItem('bluecodet:comfort');
    if (comfortRaw) {
      var comfort = JSON.parse(comfortRaw);
      var allowed = [85, 100, 112, 125, 138, 150];
      if (comfort && allowed.indexOf(comfort.textScale) !== -1 && comfort.textScale !== 100) {
        document.documentElement.style.fontSize = comfort.textScale + '%';
      }
    }
  } catch (e) {
    // Ignore storage access errors in restricted modes
  }
})();
