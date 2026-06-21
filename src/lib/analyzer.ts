import type { AnalysisResult, Person, Relation, HistoryEvent } from '@/types';
import { callLLM } from '@/lib/llmClient';

const KNOWN_NAMES = new Map<string, string>([
  ['黄帝', 'huangdi'], ['轩辕', 'huangdi'], ['神农氏', 'shennong'], ['炎帝', 'yandi'], ['蚩尤', 'chiyou'],
  ['嫘祖', 'leizu'], ['玄嚣', 'xuanxiao'], ['青阳', 'xuanxiao'], ['昌意', 'changyi'], ['昌仆', 'changpu'],
  ['帝颛顼', 'zhuanxu'], ['高阳', 'zhuanxu'], ['颛顼', 'zhuanxu'], ['穷蝉', 'qiongchan'],
  ['帝喾', 'ku'], ['高辛', 'ku'], ['蟜极', 'jiaoji'], ['放勋', 'fangxun'], ['帝尧', 'fangxun'], ['尧', 'fangxun'],
  ['挚', 'zhi'], ['丹朱', 'danzhu'], ['帝舜', 'shun'], ['舜', 'shun'], ['重华', 'shun'],
  ['瞽叟', 'gusou'], ['象', 'xiang'], ['鲧', 'gun'], ['共工', 'gonggong'], ['驩兜', 'huandou'],
  ['禹', 'yu'], ['皋陶', 'gaoyao'], ['契', 'qi'], ['后稷', 'houji'], ['弃', 'houji'],
  ['伯夷', 'boyi'], ['夔', 'kui'], ['龙', 'long'], ['垂', 'chui'], ['益', 'yi'],
  ['四岳', 'siyue'], ['羲和', 'xiehe'], ['放齐', 'fangqi'], ['三苗', 'sanmiao'], ['商均', 'shangjun'],
  ['伯禹', 'yu'], ['大鸿', 'other'], ['常先', 'other'], ['力牧', 'other'], ['风后', 'other'],
]);

const RELATION_PATTERNS = [
  { keywords: ['娶'], type: 'husband' as const, typeLabel: '夫妻' },
  { keywords: ['之子', '生'], type: 'father' as const, typeLabel: '父子' },
  { keywords: ['崩', '立', '代', '践帝位'], type: 'other' as const, typeLabel: '继承' },
  { keywords: ['战'], type: 'enemy' as const, typeLabel: '战争' },
  { keywords: ['征', '伐'], type: 'enemy' as const, typeLabel: '征伐' },
  { keywords: ['荐', '举'], type: 'other' as const, typeLabel: '举荐' },
  { keywords: ['命', '为'], type: 'monarch' as const, typeLabel: '任命' },
  { keywords: ['让', '授'], type: 'abdicate' as const, typeLabel: '禅让' },
];

const EVENT_PATTERNS = [
  { keywords: ['战于', '之战'], category: 'war' as const },
  { keywords: ['崩', '即位', '立', '代', '践帝位'], category: 'politics' as const },
  { keywords: ['命', '举', '荐', '为'], category: 'appointment' as const },
  { keywords: ['流', '放', '殛', '迁', '诛'], category: 'punishment' as const },
  { keywords: ['祭', '禋', '巡狩', '封禅'], category: 'ritual' as const },
];

function findNames(text: string): Set<string> {
  const found = new Set<string>();
  for (const [name, id] of KNOWN_NAMES) {
    if (text.includes(name)) {
      found.add(id);
    }
  }
  return found;
}

function deduceRelations(sentences: string[]): Relation[] {
  const relations: Relation[] = [];
  let counter = 0;
  for (const sentence of sentences) {
    const namesInSent = Array.from(findNames(sentence));
    if (namesInSent.length >= 2) {
      for (const pattern of RELATION_PATTERNS) {
        if (pattern.keywords.some(k => sentence.includes(k))) {
          // Try pair all names in sentence (simplified)
          for (let i = 0; i < namesInSent.length - 1; i++) {
            const from = namesInSent[i];
            const to = namesInSent[i + 1];
            if (from !== to) {
              relations.push({
                id: `auto-${counter++}`,
                from,
                to,
                type: pattern.type,
                typeLabel: pattern.typeLabel,
                description: sentence.slice(0, 30) + (sentence.length > 30 ? '…' : ''),
              });
            }
          }
          break;
        }
      }
    }
  }
  // Deduplicate by from+to+type
  const seen = new Set<string>();
  return relations.filter(r => {
    const key = `${r.from}-${r.to}-${r.type}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function deduceEvents(sentences: string[]): HistoryEvent[] {
  const events: HistoryEvent[] = [];
  let counter = 0;
  for (const sentence of sentences) {
    for (const pattern of EVENT_PATTERNS) {
      if (pattern.keywords.some(k => sentence.includes(k))) {
        const related = Array.from(findNames(sentence));
        if (related.length > 0) {
          events.push({
            id: `auto-e${counter++}`,
            title: sentence.slice(0, 20) + (sentence.length > 20 ? '…' : ''),
            order: counter,
            description: sentence,
            relatedPeople: related,
            category: pattern.category,
          });
        }
        break;
      }
    }
  }
  return events;
}

// 已知人物分类映射
const GROUP_HINTS: Record<string, Person['group']> = {
  huangdi: 'emperor', yandi: 'emperor', shennong: 'emperor', chiyou: 'enemy',
  zhuanxu: 'emperor', ku: 'emperor', fangxun: 'emperor', shun: 'emperor', yu: 'emperor',
  leizu: 'royal', xuanxiao: 'royal', changyi: 'royal', changpu: 'royal',
  danzhu: 'royal', shangjun: 'royal', gusou: 'royal', xiang: 'other',
  gun: 'official', gonggong: 'enemy', huandou: 'enemy', sanmiao: 'enemy',
  gaoyao: 'official', qi: 'official', houji: 'official', boyi: 'official',
  kui: 'official', long: 'official', chui: 'official', yi: 'official',
  siyue: 'official', xiehe: 'official', fangqi: 'official', jiaoji: 'royal',
  qiongchan: 'royal', zhi: 'royal',
};

function buildPeopleFromIds(ids: Set<string>): Person[] {
  const list: Person[] = [];
  for (const id of ids) {
    let name = id;
    for (const [n, mappedId] of KNOWN_NAMES) {
      if (mappedId === id) { name = n; break; }
    }
    list.push({ id, name, group: GROUP_HINTS[id] || 'other' });
  }
  return list;
}

export function analyzeWithRules(text: string): AnalysisResult {
  // Split by sentence terminators in Chinese text
  const sentences = text
    .replace(/[。！？\n]/g, '\n')
    .split('\n')
    .map(s => s.trim())
    .filter(s => s.length > 5);

  const allIds = findNames(text);
  const people = buildPeopleFromIds(allIds);
  const relations = deduceRelations(sentences);
  const events = deduceEvents(sentences);

  return { people, relations, events };
}

export async function analyzeWithLLM(
  text: string,
  apiKey: string,
  endpoint = 'https://api.openai.com/v1/chat/completions',
  model = 'gpt-4o-mini',
  signal?: AbortSignal
): Promise<AnalysisResult> {
  const systemPrompt = `你是一个中国历史文献分析专家。请分析给定的古文史料，提取以下结构化信息：

1. 人物：所有出现的重要人物，包含姓名、称号、简短描述。
2. 关系：人物之间的关系（父子、夫妻、君臣、敌对、禅让等）。
3. 事件：重要事件，包含时间线索、事件描述、相关人物。

请严格输出纯JSON（不要用\`\`\`json标记包裹），格式如下：
{
  "people": [{"id":"唯一标识","name":"常用名","fullName":"全名或称号","title":"帝号","group":"emperor|royal|official|enemy|other","description":"描述"}],
  "relations": [{"id":"r1","from":"人物id","to":"人物id","type":"father|son|husband|wife|monarch|minister|enemy|brother|abdicate|other","typeLabel":"中文标签","description":"描述"}],
  "events": [{"id":"e1","title":"事件标题","timeNote":"时间线索","order":1,"description":"描述","relatedPeople":["人物id"],"category":"war|politics|ritual|appointment|punishment|other"}]
}`;

  const raw = await callLLM(
    [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: `请分析以下史料：\n\n${text.slice(0, 8000)}` },
    ],
    { apiKey, endpoint, model, temperature: 0.2, signal, responseFormat: 'json_object' },
  );

  // 提取 JSON：去除可能的 markdown 代码块标记
  let jsonStr = raw.trim();
  if (jsonStr.startsWith('```')) {
    jsonStr = jsonStr.replace(/^```\w*\n?/, '').replace(/\n?```$/, '');
  }

  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(jsonStr);
  } catch {
    throw new Error(`LLM 返回了非标准 JSON，原始内容前 200 字：${jsonStr.slice(0, 200)}`);
  }

  return {
    people: (parsed.people as Person[]) || [],
    relations: (parsed.relations as Relation[]) || [],
    events: (parsed.events as HistoryEvent[]) || [],
  };
}
