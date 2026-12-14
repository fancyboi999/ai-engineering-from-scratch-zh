const LANGUAGES = {
  python: 'Python',
  typescript: 'TypeScript',
  javascript: 'JavaScript',
  rust: 'Rust',
  julia: 'Julia',
  go: 'Go',
  shell: 'Shell',
  c: 'C',
  cpp: 'C++',
  java: 'Java',
};

const COMMANDS = {
  python: path => 'python3 ' + path,
  typescript: path => 'npx tsx ' + path,
  javascript: path => 'node ' + path,
  rust: path => 'rustc --edition 2021 ' + path + ' -o lesson && ./lesson',
  julia: path => 'julia ' + path,
  go: path => 'go run ' + path,
  shell: path => 'bash ' + path,
  c: path => 'cc ' + path + ' -o lesson && ./lesson',
  cpp: path => 'c++ -std=c++17 ' + path + ' -o lesson && ./lesson',
  java: path => 'java ' + path,
};

const REASONS = {
  'no-python': '本课没有 Python 文件，而浏览器只能运行 Python。',
  'no-entry': '本课有多个 Python 文件但没有 main.py，浏览器无法确定运行哪一个。',
  threads: '本课会启动线程，而浏览器里的 Python 只有一个线程。',
  process: '本课会启动其他程序，而浏览器页面不能启动程序。',
  network: '本课需要建立浏览器页面无法建立的网络连接。',
  async: '本课使用了浏览器里的 Python 无法运行的异步代码。',
  jspi: '本课使用了这个浏览器无法运行的异步代码。请换用最新的桌面浏览器，或在你的电脑上运行本课。',
  input: '本课需要等待键盘输入，浏览器里没有地方输入。',
  files: '本课要读取浏览器里没有的文件。',
  large: '本课需要的文件超过了浏览器单次运行能加载的上限。',
  timeout: '本课的运行时间超过了浏览器的时间限制。',
  error: '本课在浏览器中测试时因错误而停止。',
  unverified: '本课还没有在浏览器中测试过。',
};

export function languageName(language) {
  return LANGUAGES[language] || '文本';
}

export function listNames(names) {
  if (names.length <= 1) return names.join('');
  return names.slice(0, -1).join('、') + ' 和 ' + names[names.length - 1];
}

export function localReason(run) {
  if (run.reason === 'packages') {
    const needs = run.needs || [];
    if (!needs.length) return '本课需要一个浏览器里的 Python 没有的包。';
    return '本课需要 ' + listNames(needs) + '，浏览器里的 Python 没有' + (needs.length === 1 ? '这个包。' : '这些包。');
  }
  return REASONS[run.reason] || REASONS.unverified;
}

export function fileCommand(lesson, file) {
  const build = COMMANDS[file.language];
  return build ? build(lesson.path + '/code/' + file.name) : '';
}
