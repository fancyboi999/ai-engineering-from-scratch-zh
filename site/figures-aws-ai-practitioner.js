(function () {
  'use strict';

  var LF = window.LF;
  if (!LF) return;

  var el = LF.el;

  function exercise(result, rows) {
    return function (host) {
      var input = el('p');
      var value = el('strong');
      var output = el('div', { class: 'lf-out', 'aria-live': 'polite' }, [input, value]);
      var state = { fixture: 0 };
      state._render = function () {
        var row = rows[state.fixture];
        input.textContent = row[0];
        value.textContent = result + '：' + row[1];
      };
      var controls = el('div', { class: 'lf-controls' }, [
        LF.slider(state, 'fixture', '样例', 0, rows.length - 1, 1,
          function (index) { return String(index + 1); })
      ]);
      host.appendChild(el('div', { class: 'lf' }, [
        el('div', { class: 'lf-head' }, [
          el('span', { class: 'lf-label' }, [result]),
          el('span', {}, ['离线样例对比'])
        ]),
        el('div', { class: 'lf-body' }, [controls, output]),
        el('div', { class: 'lf-cap' }, ['改变输入后，将实际结果与你的预测对比。'])
      ]));
      state._render();
    };
  }

  LF.register({
    'aws-40-exam-orientation': exercise("加权缺口", [["权重：28；答对：4；答题数：7", "12.0"], ["权重：20；答对：4；答题数：5", "4.0"], ["权重：14；答对：0；答题数：2", "14.0"], ["权重：24；答对：6；答题数：6", "0.0"], ["权重：14；答对：0；答题数：0", "暂无结果"]]),
    'aws-41-ai-ml-use-cases': exercise("处理方法", [["规则已足够：是；输出：类别；有标签：是", "规则"], ["规则已足够：否；输出：类别；有标签：是", "分类"], ["规则已足够：否；输出：数值；有标签：是", "回归"], ["规则已足够：否；输出：分组；有标签：否", "聚类"], ["规则已足够：否；输出：草稿；有标签：否", "生成"], ["规则已足够：否；输出：类别；有标签：否", "采集标签"]]),
    'aws-42-ml-data-and-learning': exercise("发生泄漏的实体", [["训练集 ID：['a', 'b']；测试集 ID：['c']", "[]"], ["训练集 ID：['a', 'b']；测试集 ID：['a']", "['a']"], ["训练集 ID：['a', 'a']；测试集 ID：['a']", "['a']"], ["训练集 ID：[]；测试集 ID：['x']", "[]"], ["训练集 ID：['b', 'a']；测试集 ID：['a', 'b']", "['a', 'b']"]]),
    'aws-43-ml-lifecycle': exercise("下一阶段", [["数据就绪：否；已训练：否；已验收：否；已部署：否；发生漂移：否", "准备数据"], ["数据就绪：是；已训练：否；已验收：否；已部署：否；发生漂移：否", "训练"], ["数据就绪：是；已训练：是；已验收：否；已部署：否；发生漂移：否", "评估"], ["数据就绪：是；已训练：是；已验收：是；已部署：否；发生漂移：否", "部署"], ["数据就绪：是；已训练：是；已验收：是；已部署：是；发生漂移：否", "监控"], ["数据就绪：是；已训练：是；已验收：是；已部署：是；发生漂移：是", "调查漂移"]]),
    'aws-44-generative-ai-fundamentals': exercise("剩余 token 数", [["上下文窗口：8000；指令：500；证据：6000；输出：1000", "500"], ["上下文窗口：8000；指令：500；证据：6500；输出：1000", "0"], ["上下文窗口：8000；指令：500；证据：7000；输出：1000", "-500"], ["上下文窗口：1000；指令：200；证据：0；输出：400", "400"], ["上下文窗口：2000；指令：900；证据：800；输出：500", "-200"]]),
    'aws-45-genai-value-and-limits': exercise("节省的分钟数", [["人工处理：30；起草：5；复核：10；返工：3", "12"], ["人工处理：15；起草：5；复核：10；返工：0", "0"], ["人工处理：10；起草：2；复核：6；返工：5", "-3"], ["人工处理：12；起草：0；复核：4；返工：0", "8"], ["人工处理：20；起草：4；复核：3；返工：13", "0"]]),
    'aws-46-aws-ai-service-selection': exercise("适用服务", [
      ["任务：提取文档字段", "Textract"],
      ["任务：转录音频", "Transcribe"],
      ["任务：分析情感", "Comprehend"],
      ["任务：定制基础模型应用", "Bedrock"],
      ["任务：训练自定义机器学习模型", "SageMaker AI"],
      ["任务：托管 AI 工作区", "Quick"]
    ]),
    'aws-47-foundation-model-design-and-rag': exercise("可用证据", [["记录：[('policy', 'Return window', 'staff')]；查询：return；允许范围：{'staff'}", "['policy']"], ["记录：[('policy', 'Return window', 'staff')]；查询：return；允许范围：{'guest'}", "[]"], ["记录：[('policy', 'Return window', 'staff')]；查询：billing；允许范围：{'staff'}", "[]"], ["记录：[]；查询：return；允许范围：{'staff'}", "[]"], ["记录：[('draft', 'return', 'private'), ('current', 'return', 'staff')]；查询：return；允许范围：{'staff'}", "['current']"]]),
    'aws-48-prompt-engineering': exercise("输出是否合格", [["必需项：['status']；实得字段：{'status': 'open'}", "是"], ["必需项：['status']；实得字段：{}", "否"], ["必需项：['status']；实得字段：{'status': 'open', 'extra': 'x'}", "否"], ["必需项：['status']；实得字段：{'status': 2}", "否"], ["必需项：['status']；实得字段：{'status': ' '}", "否"]]),
    'aws-49-foundation-model-adaptation': exercise("首个实验", [["需要最新事实：是；行为存在偏差：是；有获批示例：是；有领域语料：是", "检索"], ["需要最新事实：否；行为存在偏差：是；有获批示例：是；有领域语料：否", "微调试点"], ["需要最新事实：否；行为存在偏差：否；有获批示例：否；有领域语料：是", "研究继续预训练的可行性"], ["需要最新事实：否；行为存在偏差：是；有获批示例：否；有领域语料：否", "先调整提示词"], ["需要最新事实：否；行为存在偏差：否；有获批示例：否；有领域语料：否", "先调整提示词"]]),
    'aws-50-foundation-model-evaluation': exercise("是否允许发布", [["通过：95；总数：100；关键漏项：0；最低要求：0.95", "是"], ["通过：94；总数：100；关键漏项：0；最低要求：0.95", "否"], ["通过：99；总数：100；关键漏项：1；最低要求：0.95", "否"], ["通过：0；总数：0；关键漏项：0；最低要求：0.95", "否"], ["通过：10；总数：10；关键漏项：0；最低要求：1", "是"]]),
    'aws-51-responsible-ai-and-explainability': exercise("比率差的绝对值", [["A 成功数：90；A 总数：100；B 成功数：6；B 总数：10", "0.3"], ["A 成功数：8；A 总数：10；B 成功数：80；B 总数：100", "0.0"], ["A 成功数：0；A 总数：0；B 成功数：6；B 总数：10", "暂无结果"], ["A 成功数：0；A 总数：10；B 成功数：10；B 总数：10", "1.0"], ["A 成功数：3；A 总数：5；B 成功数：2；B 总数：5", "0.2"]]),
    'aws-52-ai-security-and-data-protection': exercise("请求是否获准", [["请求操作：read；资源：public；授权项：{('read', 'public')}；允许访问数据：是", "是"], ["请求操作：write；资源：public；授权项：{('read', 'public')}；允许访问数据：是", "否"], ["请求操作：read；资源：private；授权项：{('read', 'public')}；允许访问数据：是", "否"], ["请求操作：read；资源：public；授权项：{('read', 'public')}；允许访问数据：否", "否"], ["请求操作：read；资源：public；授权项：{}；允许访问数据：是", "否"]]),
    'aws-53-ai-governance-and-compliance': exercise("缺失或已过期的项目", [["必需项：['owner', 'review']；记录：{'owner': 20, 'review': 25}；今天：20", "[]"], ["必需项：['review']；记录：{'review': 19}；今天：20", "['review']"], ["必需项：['approval']；记录：{}；今天：20", "['approval']"], ["必需项：['b', 'a']；记录：{}；今天：20", "['a', 'b']"], ["必需项：[]；记录：{'approval': 1}；今天：20", "[]"]]),
    'aws-54-ai-practitioner-capstone': exercise("试点决策", [["已获授权：是；关键漏项：0；已达标：是；负责人已签字：是", "启动试点"], ["已获授权：否；关键漏项：0；已达标：是；负责人已签字：是", "停止"], ["已获授权：是；关键漏项：1；已达标：是；负责人已签字：是", "停止"], ["已获授权：是；关键漏项：0；已达标：否；负责人已签字：是", "复核"], ["已获授权：是；关键漏项：0；已达标：是；负责人已签字：否", "复核"]])
  });
})();
