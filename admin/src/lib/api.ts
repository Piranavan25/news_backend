export const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

export type ScrapedArticleStatus = 'pending' | 'approved' | 'rejected' | 'duplicate' | 'failed';

export interface ScrapedArticle {
  id: string;
  source_id: string;
  section_id: string | null;
  original_url: string;
  canonical_url: string;
  title: string;
  excerpt: string | null;
  content: string | null;
  image_url: string | null;
  language: string;
  category: string;
  published_at: string | null;
  status: ScrapedArticleStatus;
  article_id: string | null;
  scraped_at: string;
  created_at: string;
  updated_at: string;
  news_sources?: {
    name?: string;
    base_url?: string;
  } | null;
}

export interface NewsSourceSection {
  id: string;
  source_id: string;
  name: string;
  listing_url: string;
  category: string;
  selectors: Record<string, unknown>;
  article_selectors?: Record<string, unknown> | null;
  is_active: boolean;
  last_scraped_at: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface NewsSource {
  id: string;
  name: string;
  base_url: string;
  language: string;
  config?: Record<string, unknown>;
  is_active: boolean;
  last_scraped_at: string | null;
  last_scrape_status: string | null;
  created_at?: string;
  updated_at?: string;
  sections?: NewsSourceSection[];
}

export interface ChannelStats {
  total_sources: number;
  active_sources: number;
  failed_sources: number;
  total_articles: number;
  scraped_today: number;
  status_counts: Record<string, number>;
  categories: { category: string; count: number; percentage: number }[];
  source_activity: {
    source_id: string;
    name: string;
    base_url: string;
    is_active: boolean;
    last_scraped_at: string | null;
    last_scrape_status: string | null;
    article_count: number;
  }[];
}

const KNOWN_CATEGORY_LABELS: Record<string, string> = {
  world: 'International News',
  malayagam: 'Malayagam',
  'north-srilanka': 'North - Sri Lanka',
  local: 'Local News',
  sports: 'Sports News',
  health: 'Health',
};

export function formatCategoryLabel(slug: string): string {
  const key = slug.trim().toLowerCase();
  if (KNOWN_CATEGORY_LABELS[key]) return KNOWN_CATEGORY_LABELS[key];
  return slug
    .split(/[-_\s]+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

export async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers || {}),
    },
  });

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const errBody = await res.json();
      if (errBody?.detail) message = errBody.detail;
    } catch {
      // ignore non-json error response
    }
    throw new Error(message);
  }

  return res.json() as Promise<T>;
}

export async function uploadArticleImage(file: File): Promise<{ url: string; path: string }> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.readAsDataURL(file);
  });

  return apiFetch<{ url: string; path: string }>('/api/uploads/image', {
    method: 'POST',
    body: JSON.stringify({
      filename: file.name,
      content_type: file.type || 'image/jpeg',
      data_base64: dataUrl,
    }),
  });
}
