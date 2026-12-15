function escapeText(value) {
  return String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

module.exports = function recoveryPage(title, detail, { certification = false } = {}) {
  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex">
  <title>${escapeText(title)} - AI 工程从零开始 中文版</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=VT323&family=Source+Serif+4:ital,opsz,wght@0,8..60,400..700;1,8..60,400..700&family=JetBrains+Mono:wght@400;500;700&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="/style.css?v=20261214a">
  <script>
    let theme;
    try { theme = localStorage.getItem('theme'); } catch (_) {}
    if (theme === 'dark' || (theme !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches)) {
      document.documentElement.dataset.theme = 'dark';
    }
  </script>
</head>
<body>
  <main class="container recovery-page">
    <a href="/" class="logo"><span class="logo-icon" aria-hidden="true"></span> AI 工程从零开始</a>
    <h1>${escapeText(title)}</h1>
    <p>${escapeText(detail)}</p>
    <nav class="course-routes" aria-label="恢复导航">
      ${certification ? '<a href="/certifications.html">认证路径</a>' : ''}
      <a href="/catalog">课程目录</a>
      <a href="/sitemap.xml">站点地图</a>
      <a href="/llms.txt">Agent 课程索引</a>
    </nav>
  </main>
</body>
</html>`;
};
