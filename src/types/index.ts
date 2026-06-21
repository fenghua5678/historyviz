export interface Person {
  id: string;
  name: string;
  fullName?: string;
  title?: string;
  group: 'emperor' | 'royal' | 'official' | 'enemy' | 'other';
  description?: string;
  dynasty?: string;
  birthYear?: string;
  deathYear?: string;
  office?: string;
  location?: string;
  origin?: string;
}

export interface Relation {
  id: string;
  from: string;
  to: string;
  type: 'father' | 'son' | 'husband' | 'wife' | 'monarch' | 'minister' | 'enemy' | 'brother' | 'abdicate' | 'other';
  typeLabel: string;
  description?: string;
  count?: number;
}

export interface HistoryEvent {
  id: string;
  title: string;
  timeNote?: string;
  order: number;
  description: string;
  relatedPeople: string[];
  category: 'war' | 'politics' | 'ritual' | 'appointment' | 'punishment' | 'other';
  location?: string;
  significance?: string;
}

export interface AnalysisResult {
  people: Person[];
  relations: Relation[];
  events: HistoryEvent[];
}

export interface SearchResultItem {
  id: number | string;
  title: string;
  name?: string;
  source?: string | null;
  textId?: number | null;
  matchField: string;
  context: string;
}

export interface SearchResults {
  texts: SearchResultItem[];
  persons: SearchResultItem[];
  events: SearchResultItem[];
}
