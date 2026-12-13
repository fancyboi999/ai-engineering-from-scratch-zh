# Phase 11-04 Embeddings Video Design

## Intent

Explain embeddings as a measurable retrieval pipeline, not as magic. The episode should let a viewer connect vocabulary mismatch, vector geometry, cosine ranking, and retrieval evaluation in one continuous visual argument.

## Audience and success

The audience is a Chinese-speaking learner who has completed prompt engineering and structured outputs. Success means the viewer can explain why keyword search misses synonyms, describe the text-to-vector-to-ranking flow, and name precision@k and recall as acceptance metrics.

## Goals

- Reuse the established 3.2-second course title and four-act OpenMotion visual language.
- Use a payment-support query as the opening concrete failure.
- Show cosine similarity as direction comparison, not as an unexplained score.
- Use reproducible values from `phases/11-llm-engineering/04-embeddings/code/main.ts`.
- Show both a successful retrieval and a real failure of the course's TF-IDF teaching baseline.
- End with precision@k, recall, and a question that invites viewers to describe their own retrieval acceptance test.

## Non-goals

- No provider comparison, pricing table, or model leaderboard.
- No claim that the course's TF-IDF implementation is a neural semantic embedding model.
- No implementation of HNSW or a vector database inside the video.
- No external media generation, stock footage, or new visual style.

## Constraints

- 1920x1080, 30 fps, Chinese narration, `zh-CN-XiaoxiaoNeural` at `+15%`.
- One continuous Edge TTS synthesis with a 3.2-second silent title prefix.
- White background, rounded cards, 4 px connectors, GSAP seek-safe timelines.
- Burned-in captions use the existing 42 px PingFang SC safe-area style.
- Source files and handoff records stay in English; on-screen copy and narration stay Chinese.
- Do not commit rendered video, WAV, or other build artifacts.

## Four-act description

### Act 1: Vocabulary mismatch

A customer writes "my payment didn't go through." Keyword search finds literal `payment` matches but misses `transaction failed`, `charge was declined`, and `billing error`. The visual contrast is between disconnected word cards and a shared semantic cluster. The act ends with the definition: embedding turns text into a dense vector so related meanings can be close in space.

### Act 2: The retrieval mechanism

Text passes through an embedder into a vector. Query and document vectors are compared with cosine similarity. A compact vector-space diagram shows same-direction, orthogonal, and opposite-direction cases. The pipeline then adds chunking, indexing, top-k sorting, and the production distinction between brute-force search and HNSW approximate nearest neighbors.

### Act 3: A reproducible retrieval hit

The course TypeScript example indexes five documents into nine chunks with a 153-term vocabulary. For "What are the API rate limits?", the top three results are:

1. `api-docs.md` — 0.4314
2. `refund-policy.md` — 0.1601
3. `uptime-sla.md` — 0.1106

The visual explicitly labels this as normalized TF-IDF, a lexical teaching baseline that follows the same vector contract but is not a neural semantic model.

### Act 4: A real miss and the acceptance test

For "How much does the Professional plan cost?", the baseline ranks `refund-policy.md` first at 0.2488 and fails to place `product-overview.md` in the top three. The video uses this miss to reject the assumption that a high score guarantees correctness. It closes with precision@k, recall, and the advice to tune model, chunking, retrieval, and reranking against a labeled query set.

## Factual evidence

Run from the repository root:

```bash
node --experimental-transform-types phases/11-llm-engineering/04-embeddings/code/main.ts
```

Expected values used in the episode:

- Indexed documents: 5
- Chunks: 9
- Vocabulary/vector dimensions: 153
- API query top score: 0.4314
- Cost query top score: 0.2488
- Cost query top source: `refund-policy.md`
- Synonym pair cosine in the TF-IDF mini example: 0.0000

## Builder decisions

- Use the existing 11-03 project as the structural template, not as a content source.
- Keep all diagrams as HTML/CSS/SVG inside the compositions.
- Place the project source under `video-productions/11-04_Embeddings/` so the episode is reproducible from the repository.
- Store generated audio under the ignored output directory and reference it from the local render workspace.
- Treat technical validation, contact-sheet review, full playback, and listening review as separate evidence boundaries.
