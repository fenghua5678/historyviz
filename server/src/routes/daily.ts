import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import crypto from 'crypto';

const router = Router();

// Simple cache: same quote for same day
let cached: { date: string; textId: number; title: string; excerpt: string; interpretation: string } | null = null;

router.get('/', async (_req, res) => {
  const today = new Date().toISOString().slice(0, 10);

  if (cached && cached.date === today) {
    res.json(cached);
    return;
  }

  try {
    const count = await prisma.text.count();
    if (count === 0) {
      res.json({ date: today, title: '', excerpt: '暂无典籍', interpretation: '' });
      return;
    }

    const skip = crypto.randomInt(0, count);
    const text = await prisma.text.findFirst({
      select: { id: true, title: true, content: true },
      skip,
    });

    if (!text) {
      res.json({ date: today, title: '', excerpt: '暂无典籍', interpretation: '' });
      return;
    }

    const excerpt = text.content.slice(0, 200).replace(/\n/g, '');

    // Try AI interpretation
    let interpretation = '';
    try {
      const key = process.env.OPENAI_API_KEY;
      const endpoint = process.env.OPENAI_ENDPOINT || 'https://api.deepseek.com/v1/chat/completions';
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json; charset=utf-8', Authorization: `Bearer ${key}` },
        body: JSON.stringify({
          model: process.env.OPENAI_MODEL || 'deepseek-chat',
          messages: [
            { role: 'system', content: '你是一位古籍学者。为以下古文段落写一段30-60字的白话文解读，帮助现代读者理解其含义。直接输出解读，不要加任何前缀。' },
            { role: 'user', content: `《${text.title}》：${excerpt}` },
          ],
          temperature: 0.5,
          max_tokens: 150,
        }),
        signal: AbortSignal.timeout(15000),
      });
      if (response.ok) {
        const data = await response.json() as any;
        interpretation = data.choices?.[0]?.message?.content || '';
      }
    } catch {
      // AI failed, that's fine — show excerpt without interpretation
    }

    cached = { date: today, textId: text.id, title: text.title, excerpt, interpretation };
    res.json(cached);
  } catch (err) {
    res.status(500).json({ error: `获取失败: ${(err as Error).message}` });
  }
});

export { router as dailyRouter };
