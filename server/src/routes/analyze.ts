import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { analyzeWithRules } from '../lib/analyzer.js';

const router = Router();

// --- 分段逻辑 ---
export function chunkText(text: string, maxChunkSize = 2000, overlap = 200): string[] {
  const paragraphs = text.split(/\n\n+/).filter(p => p.trim());
  const chunks: string[] = [];
  let current = '';

  for (const para of paragraphs) {
    if (current.length + para.length > maxChunkSize && current.length > 0) {
      chunks.push(current.trim());
      current = current.slice(-overlap) + '\n\n' + para;
    } else {
      current += (current ? '\n\n' : '') + para;
    }
  }
  if (current.trim()) chunks.push(current.trim());
  return chunks;
}

// --- 结果合并 ---
interface PersonResult {
  id: string;
  name: string;
  fullName?: string | null;
  title?: string | null;
  group: string;
  description?: string | null;
  dynasty?: string | null;
  birthYear?: string | null;
  deathYear?: string | null;
  office?: string | null;
  location?: string | null;
  origin?: string | null;
}

interface RelationResult {
  id: string;
  fromId?: string;
  from?: string;
  toId?: string;
  to?: string;
  type: string;
  typeLabel: string;
  description?: string | null;
  count?: number;
}

interface EventResult {
  id: string;
  title: string;
  timeNote?: string | null;
  order: number;
  description: string;
  category: string;
  location?: string | null;
  significance?: string | null;
  relatedPeople?: string[];
}

export interface AnalysisResult {
  people: PersonResult[];
  relations: RelationResult[];
  events: EventResult[];
}

function mergePerson(a: PersonResult, b: PersonResult): PersonResult {
  return {
    id: a.id,
    name: a.name || b.name,
    fullName: a.fullName || b.fullName || null,
    title: a.title || b.title || null,
    group: a.group || b.group,
    description: (a.description?.length || 0) >= (b.description?.length || 0) ? a.description : b.description,
    dynasty: a.dynasty || b.dynasty || null,
    birthYear: a.birthYear || b.birthYear || null,
    deathYear: a.deathYear || b.deathYear || null,
    office: a.office || b.office || null,
    location: a.location || b.location || null,
    origin: a.origin || b.origin || null,
  };
}

export function mergeResults(chunkResults: AnalysisResult[]): AnalysisResult {
  const personMap = new Map<string, PersonResult>();
  const relationSet = new Set<string>();
  const relations: RelationResult[] = [];
  const eventMap = new Map<string, EventResult>();

  for (const result of chunkResults) {
    for (const p of result.people || []) {
      const existing = personMap.get(p.id);
      if (!existing) {
        personMap.set(p.id, { ...p });
      } else {
        personMap.set(p.id, mergePerson(existing, p));
      }
    }

    for (const r of result.relations || []) {
      const fromId = r.fromId || r.from || '';
      const toId = r.toId || r.to || '';
      const key = `${fromId}-${toId}-${r.type}`;
      if (!relationSet.has(key)) {
        relationSet.add(key);
        relations.push(r);
      }
    }

    for (const e of result.events || []) {
      const existing = eventMap.get(e.title);
      if (!existing || e.description.length > existing.description.length) {
        eventMap.set(e.title, e);
      }
    }
  }

  const events = Array.from(eventMap.values())
    .sort((a, b) => a.order - b.order)
    .map((e, i) => ({ ...e, order: i + 1 }));

  return {
    people: Array.from(personMap.values()),
    relations,
    events,
  };
}

// --- LLM Prompt ---
const SYSTEM_PROMPT = `你是一位精通中国古籍的历史分析专家。请仔细分析给定的古文史料，提取所有人物、人物关系和历史事件。

输出必须是合法的 JSON，结构如下：

{
  "people": [
    {
      "id": "拼音或英文标识（如 huangdi, shun, yu）",
      "name": "常用名（如 黄帝、舜、禹）",
      "fullName": "全名/别名（可选，如 轩辕、重华）",
      "title": "称号/帝号（可选，如 黄帝、帝尧）",
      "group": "emperor|royal|official|enemy|other",
      "description": "一句话简述",
      "dynasty": "所属朝代或时期（如 上古、五帝时期）",
      "birthYear": "出生年（如有，用字符串，如 约前2333）",
      "deathYear": "去世年（如有）",
      "office": "主要官职或身份（如 司空、后稷、天子）",
      "location": "主要活动地点（如 涿鹿、历山）",
      "origin": "籍贯或出身（如 冀州、西陵）"
    }
  ],
  "relations": [
    {
      "id": "r1, r2, ...",
      "fromId": "发起方人物 id（必须与 people 中的 id 一致）",
      "toId": "接收方人物 id",
      "type": "father|son|husband|wife|monarch|minister|enemy|brother|abdicate|other",
      "typeLabel": "中文关系标签（如 父子、禅让、君臣、敌对、夫妻）",
      "description": "关系说明（可选）"
    }
  ],
  "events": [
    {
      "id": "e1, e2, ...",
      "title": "事件标题（简短）",
      "timeNote": "时间标注（如 黄帝时期、尧在位七十年）",
      "order": 1,
      "description": "事件详细描述",
      "category": "war|politics|ritual|appointment|punishment|other",
      "location": "事件发生地（可选，如 阪泉之野）",
      "significance": "事件意义或影响（可选）",
      "relatedPeople": ["相关人物 id 列表"]
    }
  ]
}

注意事项：
1. id 使用拼音小写英文，保持全局一致
2. 不确定的字段填 null，不要编造
3. 人物至少提取 name、group、description
4. 关系的 fromId 和 toId 必须引用 people 中存在的 id
5. 事件的 relatedPeople 中的 id 必须引用 people 中存在的 id
6. 按原文叙述顺序排列 events（order 从 1 开始递增）`;

// --- LLM 调用 ---
export async function callLLM(text: string, model: string, retries = 2): Promise<AnalysisResult> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) throw new Error('OPENAI_API_KEY not configured');

  const apiEndpoint = process.env.OPENAI_ENDPOINT || 'https://api.deepseek.com/v1/chat/completions';

  let lastErr: Error | undefined;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const response = await fetch(apiEndpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          Authorization: `Bearer ${apiKey}`,
        },
        body: Buffer.from(JSON.stringify({
          model,
          messages: [
            { role: 'system', content: SYSTEM_PROMPT },
            { role: 'user', content: text },
          ],
          response_format: { type: 'json_object' },
        }), 'utf-8'),
      });

      if (!response.ok) {
        const errText = await response.text();
        console.error(`LLM error (attempt ${attempt + 1}):`, errText);
        throw new Error(`LLM API error: ${response.status}`);
      }

      const data = await response.json() as { choices?: Array<{ message?: { content?: string } }> };
      const content = data.choices?.[0]?.message?.content;
      if (!content) throw new Error('Empty LLM response');

      return JSON.parse(content);
    } catch (err) {
      lastErr = err as Error;
      if (attempt < retries) {
        const delay = (attempt + 1) * 2000;
        console.log(`  调用失败，${delay}ms 后重试 (${attempt + 1}/${retries})...`);
        await new Promise(r => setTimeout(r, delay));
      }
    }
  }
  throw lastErr ?? new Error('LLM call failed');
}

// --- 数据持久化 ---
export async function persistResults(result: AnalysisResult, textId: number) {
  for (const p of result.people || []) {
    const personData = {
      id: p.id,
      name: p.name,
      fullName: p.fullName || null,
      title: p.title || null,
      group: p.group,
      description: p.description || null,
      dynasty: p.dynasty || null,
      birthYear: p.birthYear || null,
      deathYear: p.deathYear || null,
      office: p.office || null,
      location: p.location || null,
      origin: p.origin || null,
    };
    await prisma.person.upsert({
      where: { id: p.id },
      update: personData,
      create: personData,
    });
    await prisma.personOnText.upsert({
      where: { personId_textId: { personId: p.id, textId } },
      update: {},
      create: { personId: p.id, textId },
    });
  }

  const validPersonIds = new Set(result.people.map(p => p.id));

  for (const r of result.relations || []) {
    const fromId = r.fromId || r.from || '';
    const toId = r.toId || r.to || '';
    if (!fromId || !toId || !validPersonIds.has(fromId) || !validPersonIds.has(toId)) {
      console.warn(`  跳过无效关系: ${r.id} (${fromId} -> ${toId})`);
      continue;
    }
    const relationData = {
      id: `t${textId}_${r.id}`,
      fromId,
      toId,
      type: r.type,
      typeLabel: r.typeLabel,
      description: r.description || null,
      count: r.count || 1,
      textId,
    };
    await prisma.relation.upsert({
      where: { id: relationData.id },
      update: relationData,
      create: relationData,
    });
  }

  for (const e of result.events || []) {
    const relatedPeople = (e.relatedPeople || []).filter((id: string) => validPersonIds.has(id));
    const eventData = {
      id: `t${textId}_${e.id}`,
      title: e.title,
      timeNote: e.timeNote || null,
      order: e.order,
      description: e.description,
      category: e.category,
      location: e.location || null,
      significance: e.significance || null,
      relatedPeople,
      textId,
    };
    await prisma.event.upsert({
      where: { id: eventData.id },
      update: eventData,
      create: eventData,
    });
  }
}

// --- 路由 ---

// 规则分析（纯本地）
router.post('/rules', async (req, res) => {
  const { text } = req.body;
  if (!text || typeof text !== 'string') {
    res.status(400).json({ error: 'Text is required' });
    return;
  }
  try {
    const result = analyzeWithRules(text);
    res.json(result);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Analysis failed' });
  }
});

// LLM 分析（单次，向后兼容）
router.post('/', async (req, res) => {
  const { text, textId, model } = req.body;
  if (!text || typeof text !== 'string') {
    res.status(400).json({ error: 'Text is required' });
    return;
  }

  try {
    const chunks = chunkText(text);
    const results: AnalysisResult[] = [];

    for (const chunk of chunks) {
      const result = await callLLM(chunk, process.env.OPENAI_MODEL || model || 'deepseek-chat');
      results.push(result);
    }

    const merged = chunks.length === 1 ? results[0] : mergeResults(results);

    if (textId) {
      const id = parseInt(textId, 10);
      if (!isNaN(id)) {
        await persistResults(merged, id);
      }
    }

    res.json(merged);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Analysis failed' });
  }
});

// SSE 流式分析
router.post('/stream', async (req, res) => {
  const { text, textId, model, mode } = req.body;
  if (!text || typeof text !== 'string') {
    res.status(400).json({ error: 'Text is required' });
    return;
  }

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');

  const sendEvent = (event: string, data: unknown) => {
    res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
  };

  try {
    const chunks = chunkText(text);
    sendEvent('start', { totalChunks: chunks.length });

    const results: AnalysisResult[] = [];
    for (let i = 0; i < chunks.length; i++) {
      sendEvent('chunk_start', { index: i, total: chunks.length });
      const selectedModel = process.env.OPENAI_MODEL || model || 'deepseek-chat';

      let result: AnalysisResult;
      if (mode === 'dual' && i === 0) {
        // 双模型：第一段用便宜模型初筛
        result = await callLLM(chunks[i], process.env.OPENAI_MODEL || 'deepseek-chat');
        sendEvent('chunk_done', {
          index: i,
          peopleFound: result.people.length,
          relationsFound: result.relations.length,
          eventsFound: result.events.length,
          phase: 'rough',
        });
      } else {
        result = await callLLM(chunks[i], selectedModel);
        sendEvent('chunk_done', {
          index: i,
          peopleFound: result.people.length,
          relationsFound: result.relations.length,
          eventsFound: result.events.length,
          phase: mode === 'dual' ? 'refined' : 'single',
        });
      }
      results.push(result);
    }

    // 双模型：用贵模型对合并结果精分析
    if (mode === 'dual') {
      sendEvent('refining', { message: '正在精分析...' });
      const merged = mergeResults(results);
      const refinePrompt = `以下是古文分析的初步结果，请补充完善每个人物的 dynasty、birthYear、deathYear、office、location、origin 字段，并修正关系和事件中的错误。

原文：
${text}

初步分析结果：
${JSON.stringify(merged, null, 2)}

请返回完善后的 JSON，结构与输入相同。`;

      const refined = await callLLM(refinePrompt, process.env.OPENAI_MODEL || model || 'deepseek-chat');
      const finalResult = mergeResults([merged, refined]);
      sendEvent('merged', {
        totalPeople: finalResult.people.length,
        totalRelations: finalResult.relations.length,
        totalEvents: finalResult.events.length,
      });

      if (textId) {
        const id = parseInt(textId, 10);
        if (!isNaN(id)) {
          await persistResults(finalResult, id);
          sendEvent('saved', { textId: id });
        }
      }
      sendEvent('done', finalResult);
    } else {
      const merged = chunks.length === 1 ? results[0] : mergeResults(results);
      sendEvent('merged', {
        totalPeople: merged.people.length,
        totalRelations: merged.relations.length,
        totalEvents: merged.events.length,
      });

      if (textId) {
        const id = parseInt(textId, 10);
        if (!isNaN(id)) {
          await persistResults(merged, id);
          sendEvent('saved', { textId: id });
        }
      }
      sendEvent('done', merged);
    }

    res.end();
  } catch (err) {
    sendEvent('error', { message: (err as Error).message });
    res.end();
  }
});

// 逐章导读：AI 生成白话解读
router.post('/guide', async (req, res) => {
  const { text, title } = req.body
  if (!text || typeof text !== 'string') {
    res.status(400).json({ error: 'Text is required' })
    return
  }
  const key = process.env.OPENAI_API_KEY
  if (!key) { res.status(400).json({ error: 'API Key 未配置' }); return }

  try {
    const response = await fetch(process.env.OPENAI_ENDPOINT!, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8', Authorization: `Bearer ${key}` },
      body: Buffer.from(JSON.stringify({
        model: process.env.OPENAI_MODEL || 'deepseek-chat',
        messages: [
          { role: 'system', content: `你是古籍导读专家。为以下古文段落写一段100-200字的白话导读，包含：1)这段话的核心思想 2)关键概念解释 3)历史/文化背景（如有）。直接输出导读，不要加标题。` },
          { role: 'user', content: title ? `《${title}》原文：\n${text.slice(0, 2000)}` : text.slice(0, 2000) },
        ],
        temperature: 0.5,
        max_tokens: 400,
      }), 'utf-8'),
      signal: AbortSignal.timeout(30000),
    })
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    const data = await response.json() as any
    res.json({ result: data.choices?.[0]?.message?.content || '' })
  } catch (err) {
    res.status(500).json({ error: `导读失败: ${(err as Error).message}` })
  }
})

router.post('/batch', async (_req, res) => {
  const texts = await prisma.text.findMany({ select: { id: true, title: true, content: true } });
  const results: { id: number; title: string; people: number; relations: number; events: number }[] = [];

  for (const text of texts) {
    const existing = await prisma.relation.count({ where: { textId: text.id } });
    if (existing > 0) {
      results.push({ id: text.id, title: text.title, people: 0, relations: existing, events: 0 });
      continue;
    }
    const analysis = analyzeWithRules(text.content);
    for (const p of analysis.people) {
      await prisma.person.upsert({
        where: { id: p.id },
        update: { name: p.name },
        create: { id: p.id, name: p.name, fullName: p.fullName || null, title: p.title || null, group: p.group, description: p.description || null },
      });
      await prisma.personOnText.upsert({
        where: { personId_textId: { personId: p.id, textId: text.id } },
        update: {},
        create: { personId: p.id, textId: text.id },
      });
    }
    for (const r of analysis.relations) {
      await prisma.relation.create({
        data: { id: r.id, fromId: r.from, toId: r.to, type: r.type, typeLabel: r.typeLabel, description: r.description || null, count: r.count || 1, textId: text.id },
      }).catch(() => {});
    }
    for (const e of analysis.events) {
      await prisma.event.create({
        data: { id: e.id, title: e.title, description: e.description, category: e.category, order: e.order, timeNote: e.timeNote || null, relatedPeople: e.relatedPeople, textId: text.id },
      }).catch(() => {});
    }
    const rc = await prisma.relation.count({ where: { textId: text.id } });
    const ec = await prisma.event.count({ where: { textId: text.id } });
    results.push({ id: text.id, title: text.title, people: analysis.people.length, relations: rc, events: ec });
  }

  res.json(results);
});

export { router as analyzeRouter };
