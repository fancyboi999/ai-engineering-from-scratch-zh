'use strict';

const path = require('path');
const { figure } = require('../../../_shared/figkit.js');
const { load } = require('../../../_shared/chart.js');

const data = load(path.join(__dirname, '../../capture/lab/summary/demos-x86.json')).stateful_agent;
const turns = fidelity => data[fidelity].turns.filter(turn => turn.phase !== 'note');
const memory = turns('memory');
const volumes = turns('volumes');
const phase = { new: '首次调用', warm: '热请求', resumed: '挂起后' };

module.exports = figure('fig-9-5', {
  height: 380,
  title: '两种快照保真度下的聊天响应耗时',
  desc: '两组 actor 各处理相同的八轮请求，时限均为 1 秒。memory 的八轮全部达标。volumes 在首次调用和三次挂起后的首次调用中超时；两组的四次热请求都达标。',
}, f => {
  f.kicker(16, 24, '轮次');
  f.kicker(201, 24, 'memory');
  f.kicker(423, 24, 'volumes');
  memory.forEach((call, index) => {
    const y = 40 + 42 * index;
    f.text(16, y + 21, String(index + 1), { size: 12, hue: 'ink-soft' });
    f.text(46, y + 21, phase[call.phase], { size: 12, weight: 700 });
    for (const [x, turn] of [[201, call], [423, volumes[index]]]) {
      const late = turn.seconds > 1;
      const hue = late ? 'rose' : 'green';
      f.rect(x, y, 201, 32, { hue });
      f.text(x + 14, y + 21, turn.seconds.toFixed(3) + ' s', { size: 12, weight: 700 });
      f.text(x + 187, y + 21, late ? '超时' : '达标', { anchor: 'end', size: 12, hue });
    }
  });
});
