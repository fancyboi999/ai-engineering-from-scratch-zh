// 由 build.js 拼接到认证目录脚本；必须在同步执行时保存脚本位置。
// 用户输入只用于查表，不能拼接成 URL。根站点和本机 /site/ 共用一套地址。
(function (catalog, src) {
  'use strict';
  var base = new URL('certification-content/', src);

  async function read(chunk) {
    if (!/^[a-f0-9]{24}$/.test(chunk) || base.origin !== location.origin) {
      throw new Error('认证资源索引无效');
    }
    var response = await fetch(new URL(chunk + '.json', base), { mode: 'same-origin', redirect: 'error' });
    if (!response.ok) throw new Error('认证资源请求失败：' + response.status);
    return response.json();
  }

  catalog.loadLesson = async function (path) {
    if (!Object.prototype.hasOwnProperty.call(catalog.lessonsByPath, path)) {
      throw new Error('未登记的认证课程');
    }
    var meta = catalog.lessonsByPath[path];
    if (typeof meta.markdown === 'string') return;
    var lesson = await read(meta.chunk);
    if (lesson.path !== path || typeof lesson.markdown !== 'string' || lesson.programId !== meta.programId) {
      throw new Error('认证课程与索引不匹配');
    }
    catalog.lessonsByPath[path] = lesson;
  };

  catalog.loadAssessment = async function (meta) {
    var bank = await read(meta.chunk);
    if (bank.id !== meta.id || bank.version !== meta.version || !Array.isArray(bank.questions) ||
        bank.questions.length !== meta.questionCount) {
      throw new Error('认证练习与索引不匹配');
    }
    return bank;
  };
}(CERTIFICATIONS, document.currentScript.src));
