// 站内搜索评估集：真实中文、英文和混合查询，以及哪些页面算答对主题。
// 期望按主题而不是按现有排序写；同题的课程、术语或指南都算命中。
// 匹配对象是结果地址；搜索框和搜索接口共用同一份期望。
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const QUERIES = [
  // 「X 是什么」与其他问句
  ['RAG 是什么', /rag|retrieval-augmented/],
  ['RAG是什么', /rag|retrieval-augmented/],
  ['LoRA 是什么', /lora/],
  ['LoRA是什么？', /lora/],
  ['什么是 LoRA', /lora/],
  ['MCP 是什么', /mcp|model-context-protocol/],
  ['Transformer 是什么', /transformer/],
  ['token 是什么', /token/],
  ['什么是反向传播', /backprop/],
  ['注意力机制是什么', /attention/],
  ['Agent 和 workflow 有什么区别', /agent/],
  ['为什么需要位置编码', /position/],
  ['过拟合怎么办', /overfitting|bias-variance|regulari/],
  ['怎么评估大模型', /11-llm-engineering\/10-evaluation|10-llms-from-scratch\/10-evaluation|llm-evaluation|lm-eval|evaluation-eval/],
  ['如何评估 RAG', /rag/],
  ['怎么部署大模型', /17-infrastructure|13-production-app|vllm|serving/],
  ['没有显卡怎么学 AI', /learn-ai-without-a-gpu/],
  ['微调和预训练的区别', /fine-?tun|pre-?train|sft|transfer-learning/],
  // 中文主题词
  ['提示词工程', /prompt-engineering/],
  ['提示词', /prompt/],
  ['安全对齐', /18-ethics-safety-alignment|ethics-safety-alignment|\/alignment|#alignment/],
  ['免费算力', /free-credits/],
  ['免费额度', /free-credits/],
  ['检索增强生成', /rag|retrieval/],
  ['大模型幻觉', /hallucination/],
  ['幻觉', /hallucination/],
  ['大模型微调', /fine-?tun|lora|sft/],
  ['大语言模型', /llm|large-language-model|gpt/],
  ['上下文工程', /context-engineering/],
  ['思维链', /cot|chain-of-thought/],
  ['智能体', /agent/],
  ['多智能体', /multi-agent|swarm/],
  ['智能体记忆', /memory/],
  ['工具调用', /tool|function-call/],
  ['函数调用', /function-call/],
  ['向量数据库', /vector-database|vector-search|embedding|retrieval/],
  ['词嵌入', /embedding|word2vec/],
  ['余弦相似度', /cosine|norms-and-distances/],
  ['梯度下降', /gradient-descent|optimization|optimizer/],
  ['交叉熵损失', /cross-entropy|loss-function|information-theory/],
  ['卷积神经网络', /cnn|convolution/],
  ['强化学习', /reinforcement|rlhf|mdp|-rl/],
  ['扩散模型', /diffusion/],
  ['知识蒸馏', /distillation/],
  ['模型量化', /quantization/],
  ['混合专家', /mixture-of-experts|moe/],
  ['推测解码', /speculative-decoding/],
  ['分词器', /token/],
  ['决策树', /decision-tree/],
  ['越狱攻击', /jailbreak|red-team/],
  ['提示注入', /prompt-injection/],
  ['旋转位置编码', /position/],
  ['逆向工程', /reverse-engineering|rebuild-and-prove/],
  // 混合与英文
  ['KV cache', /kv-cache|kv-locality|lmcache|radixattention/],
  ['KV 缓存', /kv-cache|kv-locality|lmcache|radixattention/],
  ['MCP 协议', /mcp|model-context-protocol/],
  ['Agent 记忆', /memory/],
  ['LoRA 微调', /lora/],
  ['从零实现 GPT', /gpt|building-complete-llm/],
  ['混合专家 MoE', /mixture-of-experts|moe/],
  ['vLLM 部署', /vllm/],
  ['prompt engineering', /prompt-engineering/],
  ['self attention from scratch', /self-attention/],
  ['what is RAG', /rag/],
  ['how to evaluate LLM', /evaluat|eval/],
  ['fine-tuning', /fine-?tuning/],
  ['speculative decoding', /speculative-decoding/],
  ['vector database', /vector-database/],
  ['transformer', /transformer/],
  ['softmax', /softmax/],
];

// 在 Node 里加载搜索框的本地检索；返回结果地址，不含浏览器里追加的 Pagefind 全文结果。
function loadPaletteSearch() {
  const data = fs.readFileSync(path.join(__dirname, '../site/data.js'), 'utf8');
  Object.assign(globalThis, vm.runInNewContext(`${data}\n;({ PHASES, LEARNING_PATHS, GLOSSARY, ARTIFACTS })`));
  const palette = require('../site/cmdpalette');
  palette.rebuildIndex();
  return query => palette.search(query).map(item => item.url && item.kind !== 'lesson' ? item.url
    : item.lessonPath ? `/lessons/${item.lessonPath.replace(/^phases\//, '')}/` : `/glossary.html#${item.slug}`);
}

module.exports = { QUERIES, loadPaletteSearch };
