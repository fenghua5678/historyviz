import { useMemo } from 'react';
import type React from 'react';
import type { HistoryEvent, Person } from '@/types';
import { Badge } from '@/components/ui/badge';
import { Sword, Landmark, Scroll, UserPlus, Gavel, Sparkles } from 'lucide-react';

const CATEGORY_CONFIG: Record<string, { label: string; icon: React.ReactNode; color: string }> = {
  war: { label: '战争', icon: <Sword className="w-3.5 h-3.5" />, color: 'bg-red-100 text-red-700 border-red-200' },
  politics: { label: '政治', icon: <Landmark className="w-3.5 h-3.5" />, color: 'bg-amber-100 text-amber-700 border-amber-200' },
  ritual: { label: '礼制', icon: <Scroll className="w-3.5 h-3.5" />, color: 'bg-purple-100 text-purple-700 border-purple-200' },
  appointment: { label: '任命', icon: <UserPlus className="w-3.5 h-3.5" />, color: 'bg-blue-100 text-blue-700 border-blue-200' },
  punishment: { label: '刑罚', icon: <Gavel className="w-3.5 h-3.5" />, color: 'bg-orange-100 text-orange-700 border-orange-200' },
  other: { label: '其他', icon: <Sparkles className="w-3.5 h-3.5" />, color: 'bg-gray-100 text-gray-700 border-gray-200' },
};

interface Props {
  events: HistoryEvent[];
  people: Person[];
  onSelectEvent?: (eventId: string) => void;
}

export default function TimelineView({ events, people, onSelectEvent }: Props) {
  const sorted = [...events].sort((a, b) => a.order - b.order);

  // O(1) 人名查找
  const peopleMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const p of people) map.set(p.id, p.name);
    return map;
  }, [people]);

  return (
    <div className="overflow-y-auto h-full" style={{ maxHeight: 'calc(100vh - 100px)' }}>
      <div className="p-6">
        <div className="relative pl-8">
          {/* 中央竖线 */}
          <div className="absolute left-[11px] top-2 bottom-2 w-0.5 bg-gradient-to-b from-amber-300 via-amber-200 to-gray-200" />

          <div className="space-y-5">
            {sorted.length === 0 ? (
              <div className="text-center py-12 text-stone-gray text-sm">
                暂无事件数据
              </div>
            ) : (
            sorted.map((event, index) => {
              const cat = CATEGORY_CONFIG[event.category] || CATEGORY_CONFIG.other;
              const names = event.relatedPeople
                .map(id => peopleMap.get(id))
                .filter((n): n is string => !!n);

              return (
                <div
                  key={event.id}
                  role="button"
                  tabIndex={0}
                  className="relative group cursor-pointer"
                  onClick={() => onSelectEvent?.(event.id)}
                  onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') onSelectEvent?.(event.id); }}
                >
                  {/* 圆点 */}
                  <div className="absolute -left-[21px] top-1.5 w-5 h-5 rounded-full border-2 border-white shadow-sm flex items-center justify-center bg-amber-500 group-hover:bg-amber-600 group-hover:scale-110 transition-all" />

                  {/* 内容卡片 */}
                  <div className="bg-white border rounded-lg p-4 shadow-sm group-hover:shadow-md group-hover:border-amber-300 transition-all">
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div className="flex items-center gap-2">
                        <Badge variant="outline" className={`text-[10px] font-medium flex items-center gap-1 ${cat.color}`}>
                          {cat.icon}
                          {cat.label}
                        </Badge>
                        {event.timeNote && (
                          <span className="text-[11px] text-muted-foreground">{event.timeNote}</span>
                        )}
                      </div>
                      <span className="text-[10px] text-muted-foreground font-mono">#{index + 1}</span>
                    </div>

                    <h3 className="text-sm font-semibold text-foreground mb-1 leading-snug">
                      {event.title}
                    </h3>

                    <p className="text-xs text-muted-foreground leading-relaxed mb-2">
                      {event.description}
                    </p>

                    {names.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {names.map(name => (
                          <span key={name} className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] bg-muted text-muted-foreground">
                            {name}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}
          </div>
        </div>
      </div>
    </div>
  );
}
