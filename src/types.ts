export type GeographyId =
  | 'global'
  | 'national'
  | 'ap'
  | 'telangana'
  | 'hyderabad'
  | 'visakhapatnam';

export const GEOGRAPHY_LABELS: Record<GeographyId, string> = {
  global: 'Global',
  national: 'India National',
  ap: 'Andhra Pradesh',
  telangana: 'Telangana',
  hyderabad: 'Hyderabad',
  visakhapatnam: 'Visakhapatnam',
};

export const SUBJECTS = [
  'Technology, AI & Startups',
  'Science, Research & Space',
  'Business, Banking & Finance',
  'Economics & Financial Markets',
  'Politics & Geopolitics',
  'Education & Research Opportunities',
  'Healthcare & Medical',
  'Society & Current Affairs',
  'Environment & Sustainability',
  'Philosophy & Psychology',
  'History & Discoveries',
  'Sports',
  'Arts, Cinema & Books',
  'Culture & General Knowledge',
] as const;

export interface SourceLink {
  publisher: string;
  title: string;
  url: string;
  published_at: string;
}

export interface TimelineEntry {
  time: string;
  note: string;
}

export interface StoryCluster {
  id: string;
  title: string;
  geography: GeographyId;
  subject: string;
  is_serendipity: boolean;
  is_developing: boolean;
  is_longform: boolean;
  summary: string;
  why_it_matters: string;
  historical_context: string;
  facts: string[];
  analysis: string[];
  opinions: string[];
  speculation: string[];
  perspectives: string[];
  timeline: TimelineEntry[];
  sources: SourceLink[];
  why_recommended: string;
  reading_minutes: number;
  importance_score: number;
  published_at: string;
  created_at: string;
  library?: {
    id?: string;
    status?: string;
    highlights: string;
    personal_notes: string;
    collection_name: string;
    read_completed: boolean;
    saved_at?: string;
  };
}

export interface EditionMeta {
  id: string;
  edition_date: string;
  edition_type: 'morning' | 'evening';
  headline_note: string;
  created_at: string;
}

export interface SourceItem {
  id: string;
  name: string;
  url: string;
  kind: 'rss' | 'arxiv' | 'newsdata';
  geography: GeographyId;
  default_subject: string;
  is_active: boolean;
  is_serendipity: boolean;
}

export interface UserPreferences {
  enabled_geographies: GeographyId[];
  subject_weights: Record<string, number>;
  morning_time: string;
  evening_time: string;
  serendipity_count: number;
  edition_limit: number;
}

export type ActiveSection = 'today' | 'explore' | 'pulse' | 'read' | 'library';
