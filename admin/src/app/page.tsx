'use client';

import { useEffect, useState, useCallback, useMemo, useRef } from 'react';
import DashboardLayout from '@/components/DashboardLayout/DashboardLayout';
import CategoryColumn from '@/components/CategoryColumn/CategoryColumn';
import ArticleEditModal from '@/components/ArticleEditModal/ArticleEditModal';
import {
  API_URL,
  apiFetch,
  formatCategoryLabel,
  type ScrapedArticle,
} from '@/lib/api';
import { useNewsActions } from '@/lib/NewsActionsContext';
import styles from './page.module.css';

const PER_CATEGORY_LIMIT = 20;

const CategoryIcon = ({ slug }: { slug: string }) => {
  const key = slug.toLowerCase();
  if (key === 'world' || key === 'international') {
    return (
      <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
        <path d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    );
  }
  if (key === 'malayagam') {
    return (
      <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
        <path d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
      </svg>
    );
  }
  return (
    <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
      <path d="M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10l6 6v8a2 2 0 01-2 2z" />
      <line x1="8" y1="13" x2="16" y2="13" />
      <line x1="8" y1="17" x2="13" y2="17" />
    </svg>
  );
};

export default function NewsPortalPage() {
  const [categories, setCategories] = useState<string[]>([]);
  const [categoryArticles, setCategoryArticles] = useState<Record<string, ScrapedArticle[]>>({});
  const [hasMorePerCategory, setHasMorePerCategory] = useState<Record<string, boolean>>({});
  const offsetsRef = useRef<Record<string, number>>({});

  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [runningScrape, setRunningScrape] = useState(false);
  const [errorStatus, setErrorStatus] = useState<string | null>(null);
  const [engineStatus, setEngineStatus] = useState<'checking' | 'good' | 'bad'>('checking');

  const [editingArticle, setEditingArticle] = useState<ScrapedArticle | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const { registerActions, clearActions } = useNewsActions();

  const fetchEngineStatus = useCallback(async () => {
    try {
      const res = await fetch(`${API_URL}/health`);
      if (res.ok) {
        const json = await res.json();
        setEngineStatus(json.status === 'ok' || json.status === 'healthy' ? 'good' : 'bad');
      } else {
        setEngineStatus('bad');
      }
    } catch {
      setEngineStatus('bad');
    }
  }, []);

  const loadPortal = useCallback(
    async (filterStatus: string) => {
      setErrorStatus(null);
      try {
        const catRes = await apiFetch<{ categories: string[] }>('/api/scraped-articles/categories');
        const discoveredCategories = catRes.categories;
        setCategories(discoveredCategories);
        setSelectedCategory((prev) =>
          prev && discoveredCategories.includes(prev) ? prev : discoveredCategories[0] || ''
        );

        const queryStatus = filterStatus !== 'all' ? `&status=${encodeURIComponent(filterStatus)}` : '';
        const results = await Promise.all(
          discoveredCategories.map((cat) =>
            apiFetch<{ articles: ScrapedArticle[] }>(
              `/api/scraped-articles/?category=${encodeURIComponent(cat)}&limit=${PER_CATEGORY_LIMIT}&offset=0${queryStatus}`
            )
          )
        );

        const nextArticles: Record<string, ScrapedArticle[]> = {};
        const nextHasMore: Record<string, boolean> = {};
        discoveredCategories.forEach((cat, idx) => {
          const items = results[idx]?.articles || [];
          nextArticles[cat] = items;
          offsetsRef.current[cat] = items.length;
          nextHasMore[cat] = items.length >= PER_CATEGORY_LIMIT;
        });

        setCategoryArticles(nextArticles);
        setHasMorePerCategory(nextHasMore);
      } catch (err) {
        setErrorStatus(err instanceof Error ? err.message : 'Failed to load scraped articles');
      }
    },
    []
  );

  const handleRefresh = useCallback(async () => {
    if (isRefreshing) return;
    setIsRefreshing(true);
    await Promise.all([loadPortal(statusFilter), fetchEngineStatus()]);
    setIsRefreshing(false);
  }, [isRefreshing, loadPortal, fetchEngineStatus, statusFilter]);

  const handleLoadMore = useCallback(async () => {
    if (loadingMore) return;
    setLoadingMore(true);
    try {
      const queryStatus = statusFilter !== 'all' ? `&status=${encodeURIComponent(statusFilter)}` : '';
      const results = await Promise.all(
        categories.map((cat) => {
          if (!hasMorePerCategory[cat]) return Promise.resolve({ articles: [] as ScrapedArticle[] });
          const offset = offsetsRef.current[cat] || 0;
          return apiFetch<{ articles: ScrapedArticle[] }>(
            `/api/scraped-articles/?category=${encodeURIComponent(cat)}&limit=${PER_CATEGORY_LIMIT}&offset=${offset}${queryStatus}`
          );
        })
      );

      setCategoryArticles((prev) => {
        const next = { ...prev };
        const nextHasMore = { ...hasMorePerCategory };
        categories.forEach((cat, idx) => {
          const batch = results[idx]?.articles || [];
          if (batch.length > 0) {
            next[cat] = [...(prev[cat] || []), ...batch];
            offsetsRef.current[cat] = (offsetsRef.current[cat] || 0) + batch.length;
          }
          nextHasMore[cat] = batch.length >= PER_CATEGORY_LIMIT;
        });
        setHasMorePerCategory(nextHasMore);
        return next;
      });
    } catch (err) {
      setErrorStatus(err instanceof Error ? err.message : 'Failed to load more articles');
    } finally {
      setLoadingMore(false);
    }
  }, [loadingMore, categories, hasMorePerCategory, statusFilter]);

  const handleRunAllScraping = async () => {
    setRunningScrape(true);
    try {
      await apiFetch('/api/scraping/run', { method: 'POST' });
      await loadPortal(statusFilter);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to run scraping');
    } finally {
      setRunningScrape(false);
    }
  };

  const handleDeleteArticle = async (article: ScrapedArticle) => {
    if (!confirm(`Delete "${article.title}"?`)) return;
    setDeletingId(article.id);
    try {
      await apiFetch(`/api/scraped-articles/${article.id}`, { method: 'DELETE' });
      setCategoryArticles((prev) => ({
        ...prev,
        [article.category]: (prev[article.category] || []).filter((a) => a.id !== article.id),
      }));
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to delete article');
    } finally {
      setDeletingId(null);
    }
  };

  const handleArticleSaved = (updated: ScrapedArticle) => {
    setCategoryArticles((prev) => {
      const next: Record<string, ScrapedArticle[]> = {};
      for (const [cat, list] of Object.entries(prev)) {
        next[cat] = list.filter((item) => item.id !== updated.id);
      }
      if (statusFilter === 'all' || updated.status === statusFilter) {
        const targetList = next[updated.category] || [];
        next[updated.category] = [updated, ...targetList];
      }
      return next;
    });
    if (!categories.includes(updated.category)) {
      setCategories((prev) => [...prev, updated.category]);
    }
    setEditingArticle(null);
  };

  useEffect(() => {
    (async () => {
      setLoading(true);
      await Promise.all([loadPortal(statusFilter), fetchEngineStatus()]);
      setLoading(false);
    })();
    const healthInterval = setInterval(fetchEngineStatus, 60_000);
    return () => clearInterval(healthInterval);
  }, [loadPortal, fetchEngineStatus, statusFilter]);

  const hasMore = Object.values(hasMorePerCategory).some(Boolean);

  useEffect(() => {
    registerActions({
      onRefresh: handleRefresh,
      onLoadMore: handleLoadMore,
      isRefreshing,
      isLoadingMore: loadingMore,
      hasMore,
    });
    return () => clearActions();
  }, [registerActions, clearActions, handleRefresh, handleLoadMore, isRefreshing, loadingMore, hasMore]);

  const totalArticles = useMemo(
    () => Object.values(categoryArticles).reduce((sum, arr) => sum + arr.length, 0),
    [categoryArticles]
  );

  return (
    <DashboardLayout>
      <div className={styles.pageHeader}>
        <div>
          <h1 className={styles.pageTitle}>News Portal</h1>
          <p className={styles.pageSubtitle}>
            Scraped news organized dynamically by category — edit content, replace watermarked images, or delete
          </p>
        </div>
        <div className={styles.headerRight}>
          <button
            type="button"
            className={styles.scrapeNowBtn}
            onClick={handleRunAllScraping}
            disabled={runningScrape}
          >
            {runningScrape ? 'Scraping…' : 'Run Scraper'}
          </button>
          <div className={styles.liveIndicator}>
            {loading || isRefreshing ? (
              <span className={styles.loadingText}>
                {isRefreshing ? 'Refreshing…' : 'Connecting…'}
              </span>
            ) : errorStatus ? (
              <span className={styles.errorText}>Disconnected</span>
            ) : (
              <>
                <span className={styles.liveDot} />
                Live Feed
              </>
            )}
          </div>
        </div>
      </div>

      {errorStatus && (
        <div className={styles.errorBanner}>
          <strong>Backend connection error:</strong> {errorStatus}
          <br />
          <small>Make sure FastAPI is running on {API_URL}.</small>
        </div>
      )}

      <div className={styles.topControls}>
        <div className={styles.statsContainer}>
          <div className={styles.statBox}>
            <div className={styles.statRow}>
              <span className={styles.statLabel}>Total Loaded</span>
              <span className={styles.statValue}>{totalArticles}</span>
            </div>
          </div>
          <div className={styles.statBox}>
            <div className={styles.statRow}>
              <span className={styles.statLabel}>Categories</span>
              <span className={styles.statValue}>{categories.length}</span>
            </div>
          </div>
          <div className={styles.statBox}>
            <div className={styles.statRow}>
              <span className={styles.statLabel}>Engine Status</span>
              <span className={styles.statusText}>
                <span
                  className={`${styles.statusIndicator} ${
                    engineStatus === 'good'
                      ? styles.statusGood
                      : engineStatus === 'checking'
                      ? styles.statusChecking
                      : styles.statusBad
                  }`}
                />
                {engineStatus === 'good'
                  ? 'Good'
                  : engineStatus === 'checking'
                  ? 'Checking…'
                  : 'Bad'}
              </span>
            </div>
          </div>
        </div>

        <div className={styles.filterPills}>
          {['all', 'pending', 'approved', 'rejected'].map((st) => (
            <button
              key={st}
              type="button"
              className={`${styles.filterPill} ${statusFilter === st ? styles.filterPillActive : ''}`}
              onClick={() => setStatusFilter(st)}
            >
              {st.charAt(0).toUpperCase() + st.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* Mobile category tabs */}
      {categories.length > 0 && (
        <div className={styles.categoryTabs}>
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              className={`${styles.categoryTab} ${
                selectedCategory === cat ? styles.categoryTabActive : ''
              }`}
              onClick={() => setSelectedCategory(cat)}
            >
              <CategoryIcon slug={cat} />
              <span>{formatCategoryLabel(cat)}</span>
            </button>
          ))}
        </div>
      )}

      {!loading && categories.length === 0 ? (
        <div className={styles.emptyPortal}>
          No categories found yet. Add a news source section in Pipeline Setup to begin scraping.
        </div>
      ) : (
        <div className={styles.grid}>
          {categories.map((cat, index) => (
            <div
              key={cat}
              className={`${styles.gridItem} ${
                selectedCategory === cat ? styles.gridItemActive : ''
              }`}
            >
              <CategoryColumn
                title={formatCategoryLabel(cat)}
                items={categoryArticles[cat] || []}
                icon={<CategoryIcon slug={cat} />}
                animationDelay={index * 0.1}
                onEditArticle={setEditingArticle}
                onDeleteArticle={handleDeleteArticle}
                deletingId={deletingId}
              />
            </div>
          ))}
        </div>
      )}

      {editingArticle && (
        <ArticleEditModal
          article={editingArticle}
          availableCategories={categories}
          onClose={() => setEditingArticle(null)}
          onSaved={handleArticleSaved}
        />
      )}
    </DashboardLayout>
  );
}
