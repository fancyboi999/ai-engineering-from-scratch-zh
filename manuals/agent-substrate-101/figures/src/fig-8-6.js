'use strict';

const path = require('path');
const { figure } = require('../../../_shared/figkit.js');
const { load } = require('../../../_shared/chart.js');

const run = load(path.join(__dirname, '../../capture/lab/summary/parking-x86.json'));
function resultOf(event) {
  const [status, seconds] = run.parking_trace.find(row => row.event === event).fields;
  return `HTTP ${status} · ${Number(seconds).toFixed(2)} s`;
}
const failed = resultOf('p3-no-free-worker');
const served = resultOf('p3-served-after-park');

module.exports = figure('fig-8-6', {
  height: 240,
  title: '两次请求 p3：空不出名额，与腾出一个名额',
  desc: `两个 worker 各运行一个 actor，1000 毫核都已预订。第一次请求 p3 得到 ${failed}。另一次中，p1 挂起后释放一个 CPU，请求得到 ${served}。`,
}, f => {
  f.kicker(16, 22, '请求进入时');
  f.kicker(227, 22, '等待期间');
  f.kicker(438, 22, 'p3 的结果');
  for (const [index, result] of [failed, served].entries()) {
    const y = 36 + index * 104;
    const pool = f.box({ x: 16, y, w: 184, h: 80, hue: 'violet', title: '两个 worker',
      sub: ['p1 占用 1000 / 1000 m', 'p2 占用 1000 / 1000 m'] });
    const change = f.box({ x: 227, y, w: 184, h: 80, hue: index ? 'amber' : 'indigo',
      title: index ? 'SuspendActor' : 'atenet-router',
      sub: index ? ['p1 挂起', '其中一个 worker 空出 1000 m'] : ['p1 与 p2 仍在运行', '两个 worker 都空不出名额'] });
    const outcome = f.box({ x: 438, y, w: 186, h: 80, hue: index ? 'green' : 'rose', title: result,
      sub: index ? ['p3 接替 p1 的名额', 'p2 继续运行'] : ['等待预算耗尽', 'p3 仍然挂起'] });
    f.arrow(pool.right(), change.left(), { style: index ? 'state' : 'call' });
    f.arrow(change.right(), outcome.left(), { style: index ? 'call' : 'fail' });
  }
});
