import { Router } from 'express';
import { prisma } from '../lib/prisma.js';

const router = Router();

const TRANSLATE_PROMPT = `将文言文翻译为通顺的现代白话文。只输出译文，不要加任何注释、注音、解释、分隔线或原文。`;

router.post('/', async (req, res) => {
  const { text, apiKey, endpoint, model } = req.body;

  if (!text || typeof text !== 'string') {
    res.status(400).json({ error: 'Text is required' });
    return;
  }

  // 优先用请求中的 apiKey，其次用服务端环境变量
  const key = apiKey || process.env.OPENAI_API_KEY;
  if (!key) {
    res.status(400).json({ error: 'API Key 未配置，请在设置中填写 API Key' });
    return;
  }

  const apiEndpoint = process.env.OPENAI_ENDPOINT || endpoint || 'https://api.deepseek.com/v1/chat/completions';
  const apiModel = process.env.OPENAI_MODEL || model || 'deepseek-chat';

  try {
    const response = await fetch(apiEndpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        Authorization: `Bearer ${key}`,
      },
      body: Buffer.from(JSON.stringify({
        model: apiModel,
        messages: [
          { role: 'system', content: TRANSLATE_PROMPT },
          { role: 'user', content: `翻译：${text}` },
        ],
        temperature: 0.3,
      }), 'utf-8'),
      signal: AbortSignal.timeout(60000),
    });

    if (!response.ok) {
      const errText = await response.text();
      console.error('Translate LLM error:', errText);
      res.status(502).json({ error: `翻译服务返回错误: ${response.status}` });
      return;
    }

    const data = await response.json() as { choices?: Array<{ message?: { content?: string } }> };
    const content = data.choices?.[0]?.message?.content;
    if (!content) {
      res.status(502).json({ error: '翻译服务返回空结果' });
      return;
    }

    // 简单检测：如果返回内容和原文高度相似，说明没真正翻译
    const aChars = new Set(text.replace(/\s/g, ''));
    const bChars = new Set(content.replace(/\s/g, ''));
    let overlap = 0;
    for (const c of aChars) {
      if (bChars.has(c)) overlap++;
    }
    const similarity = aChars.size > 0 ? overlap / aChars.size : 0;

    if (similarity > 0.85 && content.length < text.length * 1.5) {
      res.json({
        result: content,
        warning: 'AI 返回内容与原文高度相似，翻译可能未生效',
      });
      return;
    }

    res.json({ result: content });
  } catch (err) {
    console.error('Translate error:', err);
    const message = (err as Error).name === 'TimeoutError'
      ? '翻译超时，请稍后重试'
      : `翻译失败: ${(err as Error).message}`;
    res.status(500).json({ error: message });
  }
});

// 独立注释端点：为疑难字词添加拼音和释义
const ANNOTATE_PROMPT = `你是一个古籍生僻字标注专家。只为文言文中"真正罕见"的字词做注释。格式：字词（拼音）：白话释义

严格标准——只标注以下情况：
1. 现代汉语中几乎不再单独使用的字（如：嚚、絺、繇、俶、禋、祇）
2. 在古文中有特殊含义、与现代义项完全不同的字（如：徇=巡行、敦=敦厚、伐=讨伐）
3. HSK 六级以上或超出 3500 常用字表的字

绝对不要标注：
- 基础字词如：子、之、也、而、其、以、者、所、与、则、於、不、人、天、地、君、王、臣、父、母、兄、弟、大、小、上、下
- 常见人名官名如：黄帝、炎帝、尧、舜、禹、公、侯、将、相
- 常见动词如：立、居、治、行、言、见、闻、知、使、命、封
- 任何现代汉语常用字表中的字

每条都必须真的"生僻"。宁可少列，绝不多列。不要输出原文或任何说明。`;

router.post('/annotate', async (req, res) => {
  const { text } = req.body;
  if (!text || typeof text !== 'string') {
    res.status(400).json({ error: 'Text is required' });
    return;
  }

  const key = process.env.OPENAI_API_KEY;
  if (!key) {
    res.status(400).json({ error: 'API Key 未配置' });
    return;
  }

  try {
    const response = await fetch(process.env.OPENAI_ENDPOINT!, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        Authorization: `Bearer ${key}`,
      },
      body: Buffer.from(JSON.stringify({
        model: process.env.OPENAI_MODEL || 'deepseek-chat',
        messages: [
          { role: 'system', content: ANNOTATE_PROMPT },
          { role: 'user', content: text.slice(0, 4000) },
        ],
        temperature: 0.3,
      }), 'utf-8'),
      signal: AbortSignal.timeout(60000),
    });

    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json() as { choices?: Array<{ message?: { content?: string } }> };
    const content = data.choices?.[0]?.message?.content || '';
    res.json({ result: content });
  } catch (err) {
    res.status(500).json({ error: `注释失败: ${(err as Error).message}` });
  }
});

// 批量翻译：翻译所有未缓存的典籍章节
router.post('/batch', async (_req, res) => {
  const texts = await prisma.text.findMany({
    select: { id: true, title: true, content: true },
    orderBy: { id: 'asc' },
  });

  const results: { id: number; title: string; cached: boolean; chars: number }[] = [];

  for (const text of texts) {
    const cached = await prisma.translation.findUnique({ where: { textId: text.id } });
    if (cached) {
      results.push({ id: text.id, title: text.title, cached: true, chars: 0 });
      continue;
    }

    try {
      // 分段翻译长文本
      const paragraphs = text.content.split(/\n{2,}/).filter(p => p.trim());
      const chunks: string[] = [];
      let current = '';
      for (const p of paragraphs) {
        if ((current + p).length > 1500 && current) { chunks.push(current.trim()); current = p; }
        else { current = current ? current + '\n\n' + p : p; }
      }
      if (current.trim()) chunks.push(current.trim());

      const translations: string[] = [];
      for (let i = 0; i < chunks.length; i++) {
        const response = await fetch(process.env.OPENAI_ENDPOINT!, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json; charset=utf-8',
            Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
          },
          body: Buffer.from(JSON.stringify({
            model: process.env.OPENAI_MODEL || 'deepseek-chat',
            messages: [
              { role: 'system', content: TRANSLATE_PROMPT },
              { role: 'user', content: `翻译：${chunks[i]}` },
            ],
            temperature: 0.3,
          }), 'utf-8'),
          signal: AbortSignal.timeout(60000),
        });

        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const data = await response.json() as { choices?: Array<{ message?: { content?: string } }> };
        const content = data.choices?.[0]?.message?.content || '';
        translations.push(content);
      }

      const fullTranslation = translations.join('\n\n');
      await prisma.translation.upsert({
        where: { textId: text.id },
        update: { content: fullTranslation },
        create: { textId: text.id, content: fullTranslation },
      });
      results.push({ id: text.id, title: text.title, cached: false, chars: text.content.length });
    } catch {
      results.push({ id: text.id, title: text.title, cached: false, chars: 0 });
    }
  }

  res.json(results);
});

export { router as translateRouter };
