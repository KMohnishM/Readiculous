export const GEOGRAPHIES = [
  { id: 'global', label: 'Global' },
  { id: 'national', label: 'India National' },
  { id: 'ap', label: 'Andhra Pradesh' },
  { id: 'telangana', label: 'Telangana' },
  { id: 'hyderabad', label: 'Hyderabad' },
  { id: 'visakhapatnam', label: 'Visakhapatnam' },
] as const;

export type GeographyId = (typeof GEOGRAPHIES)[number]['id'];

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

export type SubjectName = (typeof SUBJECTS)[number];

export interface DefaultSourceSeed {
  id: string;
  name: string;
  url: string;
  kind: 'rss' | 'arxiv' | 'newsdata';
  geography: GeographyId;
  default_subject: SubjectName;
  is_serendipity?: boolean;
}

export const DEFAULT_SOURCES: DefaultSourceSeed[] = [
  // Global
  {
    id: 'bbc-world',
    name: 'BBC News — World',
    url: 'https://feeds.bbci.co.uk/news/world/rss.xml',
    kind: 'rss',
    geography: 'global',
    default_subject: 'Politics & Geopolitics',
  },
  {
    id: 'guardian-world',
    name: 'The Guardian — World',
    url: 'https://www.theguardian.com/world/rss',
    kind: 'rss',
    geography: 'global',
    default_subject: 'Politics & Geopolitics',
  },
  {
    id: 'mit-tech-review',
    name: 'MIT Technology Review',
    url: 'https://www.technologyreview.com/feed/',
    kind: 'rss',
    geography: 'global',
    default_subject: 'Technology, AI & Startups',
  },
  {
    id: 'nature-news',
    name: 'Nature — Latest Science',
    url: 'https://www.nature.com/nature.rss',
    kind: 'rss',
    geography: 'global',
    default_subject: 'Science, Research & Space',
  },
  {
    id: 'aeon-essays',
    name: 'Aeon Essays',
    url: 'https://aeon.co/feed.rss',
    kind: 'rss',
    geography: 'global',
    default_subject: 'Philosophy & Psychology',
    is_serendipity: true,
  },
  {
    id: 'smithsonian-history',
    name: 'Smithsonian — History & Discoveries',
    url: 'https://www.smithsonianmag.com/rss/history/',
    kind: 'rss',
    geography: 'global',
    default_subject: 'History & Discoveries',
    is_serendipity: true,
  },
  {
    id: 'arxiv-cs-ai',
    name: 'arXiv — AI & Computing',
    url: 'http://export.arxiv.org/api/query?search_query=cat:cs.AI+OR+cat:cs.CL&sortBy=submittedDate&sortOrder=descending&max_results=8',
    kind: 'arxiv',
    geography: 'global',
    default_subject: 'Science, Research & Space',
  },

  // India National
  {
    id: 'hindu-national',
    name: 'The Hindu — National',
    url: 'https://www.thehindu.com/news/national/feeder/default.rss',
    kind: 'rss',
    geography: 'national',
    default_subject: 'Politics & Geopolitics',
  },
  {
    id: 'indian-express-india',
    name: 'The Indian Express — India',
    url: 'https://indianexpress.com/section/india/feed/',
    kind: 'rss',
    geography: 'national',
    default_subject: 'Society & Current Affairs',
  },
  {
    id: 'livemint-economy',
    name: 'LiveMint — Economy & Markets',
    url: 'https://www.livemint.com/rss/economy',
    kind: 'rss',
    geography: 'national',
    default_subject: 'Economics & Financial Markets',
  },
  {
    id: 'pib-india',
    name: 'PIB — Government of India',
    url: 'https://pib.gov.in/RssMain.aspx?ModId=6&Lang=1&Regid=3',
    kind: 'rss',
    geography: 'national',
    default_subject: 'Politics & Geopolitics',
  },

  // Andhra Pradesh
  {
    id: 'hindu-ap',
    name: 'The Hindu — Andhra Pradesh',
    url: 'https://www.thehindu.com/news/national/andhra-pradesh/feeder/default.rss',
    kind: 'rss',
    geography: 'ap',
    default_subject: 'Society & Current Affairs',
  },
  {
    id: 'gnews-ap',
    name: 'AP Policy & Industry (Google News RSS)',
    url: 'https://news.google.com/rss/search?q=%22Andhra+Pradesh%22+(government+OR+industry+OR+education+OR+infrastructure)&hl=en-IN&gl=IN&ceid=IN:en',
    kind: 'rss',
    geography: 'ap',
    default_subject: 'Society & Current Affairs',
  },

  // Telangana
  {
    id: 'hindu-telangana',
    name: 'The Hindu — Telangana',
    url: 'https://www.thehindu.com/news/national/telangana/feeder/default.rss',
    kind: 'rss',
    geography: 'telangana',
    default_subject: 'Society & Current Affairs',
  },
  {
    id: 'gnews-telangana',
    name: 'Telangana Policy & IT (Google News RSS)',
    url: 'https://news.google.com/rss/search?q=%22Telangana%22+(IT+OR+policy+OR+agriculture+OR+infrastructure)&hl=en-IN&gl=IN&ceid=IN:en',
    kind: 'rss',
    geography: 'telangana',
    default_subject: 'Business, Banking & Finance',
  },

  // Local: Hyderabad
  {
    id: 'hindu-hyderabad',
    name: 'The Hindu — Hyderabad',
    url: 'https://www.thehindu.com/news/cities/Hyderabad/feeder/default.rss',
    kind: 'rss',
    geography: 'hyderabad',
    default_subject: 'Society & Current Affairs',
  },
  {
    id: 'gnews-hyderabad',
    name: 'Hyderabad Civic & Tech (Google News RSS)',
    url: 'https://news.google.com/rss/search?q=%22Hyderabad%22+(metro+OR+civic+OR+tech+OR+startup+OR+events)&hl=en-IN&gl=IN&ceid=IN:en',
    kind: 'rss',
    geography: 'hyderabad',
    default_subject: 'Technology, AI & Startups',
  },

  // Local: Visakhapatnam
  {
    id: 'hindu-vizag',
    name: 'The Hindu — Visakhapatnam',
    url: 'https://www.thehindu.com/news/cities/Visakhapatnam/feeder/default.rss',
    kind: 'rss',
    geography: 'visakhapatnam',
    default_subject: 'Society & Current Affairs',
  },
  {
    id: 'gnews-vizag',
    name: 'Visakhapatnam Civic & Port (Google News RSS)',
    url: 'https://news.google.com/rss/search?q=(%22Visakhapatnam%22+OR+%22Vizag%22)+(port+OR+IT+OR+civic+OR+steel+OR+metro)&hl=en-IN&gl=IN&ceid=IN:en',
    kind: 'rss',
    geography: 'visakhapatnam',
    default_subject: 'Business, Banking & Finance',
  },

  // NewsData.io India Supplement
  {
    id: 'newsdata-in',
    name: 'NewsData.io — India Multi-Topic',
    url: 'https://newsdata.io/api/1/latest?country=in&language=en',
    kind: 'newsdata',
    geography: 'national',
    default_subject: 'Society & Current Affairs',
  },

  // Dedicated Subject Feeds for Balanced Topic Distribution
  {
    id: 'hindu-health',
    name: 'The Hindu — Health',
    url: 'https://www.thehindu.com/sci-tech/health/feeder/default.rss',
    kind: 'rss',
    geography: 'national',
    default_subject: 'Healthcare & Medical',
  },
  {
    id: 'hindu-education',
    name: 'The Hindu — Education',
    url: 'https://www.thehindu.com/education/feeder/default.rss',
    kind: 'rss',
    geography: 'national',
    default_subject: 'Education & Research Opportunities',
  },
  {
    id: 'hindu-sport',
    name: 'The Hindu — Sport',
    url: 'https://www.thehindu.com/sport/feeder/default.rss',
    kind: 'rss',
    geography: 'national',
    default_subject: 'Sports',
  },
  {
    id: 'hindu-entertainment',
    name: 'The Hindu — Arts & Cinema',
    url: 'https://www.thehindu.com/entertainment/feeder/default.rss',
    kind: 'rss',
    geography: 'national',
    default_subject: 'Arts, Cinema & Books',
  },
  {
    id: 'mongabay-india',
    name: 'Mongabay India — Environment',
    url: 'https://india.mongabay.com/feed/',
    kind: 'rss',
    geography: 'national',
    default_subject: 'Environment & Sustainability',
  },
  {
    id: 'guardian-culture',
    name: 'The Guardian — Culture & Ideas',
    url: 'https://www.theguardian.com/culture/rss',
    kind: 'rss',
    geography: 'global',
    default_subject: 'Culture & General Knowledge',
    is_serendipity: true,
  },
];
