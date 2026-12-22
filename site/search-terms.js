// 站内检索共用的查询词规则：搜索框（cmdpalette.js）与接口（lib/agent-search.js、lib/agent-content.js）读同一份。
// 疑问词、口语请求和中文说法对照只在这里维护。
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.AIFSSearchTerms = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var CJK = '\\u3400-\\u4dbf\\u4e00-\\u9fff\\uf900-\\ufaff';
  // 疑问词和虚词：只作为断点，不作为检索词。长词在前。
  var BREAKS = '为什么需要|为什么要|为什么|是什么|什么|如何|怎么样|怎么办|怎么|怎样|哪些|哪个|是否|可以|一个|请问|以及|并且|或者|还是|[的是吗呢吧和]';
  // 问句里的口语请求，与主题无关。
  var REQUESTS = '有没有|能不能|刚接触|哪门课|哪里|想找|我会|打算|请问|谁有|听说过|讲讲|说说';
  var STOPWORDS = ('a an and are as at be but by can did do does for from had has have how i if in into is it its me my of on or ' +
    'our should so than that the their them then there these they this to was we were what when where which who why will with would you your').split(' ');

  // 中文说法 → 本站标题与正文的写法。只从中文说法扩展，英文查询不受影响。
  // 只收「读者常用、但本站另有写法」的概念；直接写在标题里的词不用加。
  var SYNONYMS = {
    '提示词工程': ['提示工程', 'prompt engineering'],
    '提示词注入': ['提示注入', 'prompt injection'],
    '提示词': ['提示', 'prompt'],
    '大语言模型': ['llm', '大模型'],
    '大模型': ['llm', '大语言模型'],
    '多智能体': ['多 agent'],
    '智能体': ['agent'],
    '安全对齐': ['安全与对齐', '对齐'],
    '微调': ['fine-tuning'],
    '幻觉': ['hallucination'],
    '思维链': ['chain of thought', 'cot'],
    '混合专家': ['专家混合', 'moe'],
    '知识蒸馏': ['knowledge distillation', '蒸馏'],
    '模型量化': ['量化', 'quantization'],
    '推测解码': ['投机解码', 'speculative decoding'],
    '投机解码': ['推测解码', 'speculative decoding'],
    '向量数据库': ['vector database', '向量库'],
    '词向量': ['词嵌入', 'word2vec'],
    '显卡': ['gpu'],
    '工具调用': ['函数调用', '工具使用'],
    '旋转位置编码': ['位置编码'],
    '余弦相似度': ['cosine similarity'],
    '过拟合': ['overfitting'],
    '越狱': ['jailbreak'],
    '免费算力': ['免费额度']
  };

  var BREAK_PATTERN = new RegExp(BREAKS, 'g');
  var REQUEST_PATTERN = new RegExp(REQUESTS, 'g');
  var SYNONYM_PATTERN = new RegExp(Object.keys(SYNONYMS).sort(function (a, b) { return b.length - a.length; }).join('|'), 'g');
  var CJK_RUN = new RegExp('^[' + CJK + ']+$');
  var WORD = new RegExp('[' + CJK + ']+|[^\\s' + CJK + '，。？！、；：“”‘’（）《》?!,;:"()]+', 'g');

  function splitRun(run) {
    return run.split(BREAK_PATTERN).filter(Boolean);
  }

  // 取出有对照的中文说法。rest 用空格占位，避免两侧的字拼成新词。
  function takeSynonyms(text) {
    var groups = [];
    var rest = String(text).toLowerCase().replace(SYNONYM_PATTERN, function (form) {
      groups.push([form].concat(SYNONYMS[form]));
      return ' ';
    });
    return { groups: groups, rest: rest };
  }

  // 把查询变成一组主题词，每个主题词是可以互换的写法列表；只剩疑问词时返回空数组。
  function topics(query) {
    var found = [];
    var text = String(query || '').toLowerCase().replace(REQUEST_PATTERN, ' ');
    var last = 0;
    function plain(part) {
      (part.match(WORD) || []).forEach(function (word) {
        if (!CJK_RUN.test(word)) { if (STOPWORDS.indexOf(word) < 0) found.push([word]); return; }
        splitRun(word).forEach(function (piece) {
          if (piece.length > 1 || word.length === 1) found.push([piece]);
        });
      });
    }
    text.replace(SYNONYM_PATTERN, function (form, at) {
      plain(text.slice(last, at));
      found.push([form].concat(SYNONYMS[form]));
      last = at + form.length;
      return form;
    });
    plain(text.slice(last));
    return found;
  }

  return {
    CJK: CJK,
    STOPWORDS: STOPWORDS,
    REQUEST_PATTERN: REQUEST_PATTERN,
    splitRun: splitRun,
    takeSynonyms: takeSynonyms,
    topics: topics
  };
});
