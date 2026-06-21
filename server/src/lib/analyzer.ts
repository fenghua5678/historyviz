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
  { keywords: ['娶'], type: 'husband', typeLabel: '夫妻' },
  { keywords: ['之子', '生'], type: 'father', typeLabel: '父子' },
  { keywords: ['崩', '立', '代', '践帝位'], type: 'other', typeLabel: '继承' },
  { keywords: ['战'], type: 'enemy', typeLabel: '战争' },
  { keywords: ['征', '伐'], type: 'enemy', typeLabel: '征伐' },
  { keywords: ['荐', '举'], type: 'other', typeLabel: '举荐' },
  { keywords: ['命', '为'], type: 'monarch', typeLabel: '任命' },
  { keywords: ['让', '授'], type: 'abdicate', typeLabel: '禅让' },
] as const;

const EVENT_PATTERNS = [
  { keywords: ['战于', '之战'], category: 'war' },
  { keywords: ['崩', '即位', '立', '代', '践帝位'], category: 'politics' },
  { keywords: ['命', '举', '荐', '为'], category: 'appointment' },
  { keywords: ['流', '放', '殛', '迁', '诛'], category: 'punishment' },
  { keywords: ['祭', '禋', '巡狩', '封禅'], category: 'ritual' },
] as const;

function findNames(text: string): Set<string> {
  const found = new Set<string>();
  for (const [name, id] of KNOWN_NAMES) {
    if (text.includes(name)) {
      found.add(id);
    }
  }
  return found;
}

function deduceRelations(sentences: string[]) {
  const relations: Array<{ id: string; from: string; to: string; type: string; typeLabel: string; description?: string; count?: number }> = [];
  let counter = 0;
  for (const sentence of sentences) {
    const namesInSent = Array.from(findNames(sentence));
    if (namesInSent.length >= 2) {
      for (const pattern of RELATION_PATTERNS) {
        if (pattern.keywords.some(k => sentence.includes(k))) {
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
  const seen = new Set<string>();
  return relations.filter(r => {
    const key = `${r.from}-${r.to}-${r.type}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function deduceEvents(sentences: string[]) {
  const events: Array<{ id: string; title: string; order: number; description: string; relatedPeople: string[]; category: string; timeNote?: string }> = [];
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

const GROUP_HINTS: Record<string, string> = {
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

function buildPeopleFromIds(ids: Set<string>) {
  const list: Array<{ id: string; name: string; group: string; fullName?: string; title?: string; description?: string }> = [];
  for (const id of ids) {
    let name = id;
    for (const [n, mappedId] of KNOWN_NAMES) {
      if (mappedId === id) { name = n; break; }
    }
    list.push({ id, name, group: GROUP_HINTS[id] || 'other' });
  }
  return list;
}

export function analyzeWithRules(text: string) {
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
