import { prisma } from '../src/lib/prisma.js';
import { chunkText, callLLM, mergeResults, persistResults, type AnalysisResult } from '../src/routes/analyze.js';

const MODEL = process.env.OPENAI_MODEL || 'deepseek-chat';

async function analyzeOne(textId: number, title: string, content: string) {
  console.log(`[${title}] 开始分析，文本长度 ${content.length} 字...`);
  const chunks = chunkText(content);
  console.log(`[${title}] 分成 ${chunks.length} 段`);

  const results: AnalysisResult[] = [];
  let failedChunks = 0;
  for (let i = 0; i < chunks.length; i++) {
    console.log(`[${title}] 分析第 ${i + 1}/${chunks.length} 段...`);
    try {
      const result = await callLLM(chunks[i], MODEL);
      results.push(result);
      console.log(`[${title}] 第 ${i + 1}段完成 → 人物:${result.people.length} 关系:${result.relations.length} 事件:${result.events.length}`);
    } catch (err) {
      failedChunks++;
      console.error(`[${title}] 第 ${i + 1}段失败:`, (err as Error).message);
    }
  }

  if (results.length === 0) {
    throw new Error(`全部 ${chunks.length} 段分析失败`);
  }

  const merged = results.length === 1 ? results[0] : mergeResults(results);
  console.log(`[${title}] 合并结果 → 人物:${merged.people.length} 关系:${merged.relations.length} 事件:${merged.events.length}${failedChunks > 0 ? `（跳过 ${failedChunks} 段）` : ''}`);

  await persistResults(merged, textId);
  console.log(`[${title}] ✓ 已持久化`);
}

async function main() {
  const texts = await prisma.text.findMany({
    select: { id: true, title: true, content: true },
    orderBy: { id: 'asc' },
  });

  console.log(`\n共 ${texts.length} 篇典籍，全部重新分析\n`);

  for (const text of texts) {
    const start = Date.now();
    try {
      await analyzeOne(text.id, text.title, text.content);
    } catch (err) {
      console.error(`[${text.title}] ✗ 失败:`, (err as Error).message);
    }
    const elapsed = ((Date.now() - start) / 1000).toFixed(1);
    console.log(`[${text.title}] 耗时 ${elapsed}s\n`);
  }

  console.log('全部完成');
}

main().catch(console.error).finally(() => prisma.$disconnect());
