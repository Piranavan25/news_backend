'use client';

import { useCallback, useEffect, useState } from 'react';
import DashboardLayout from '@/components/DashboardLayout/DashboardLayout';
import StatCard from '@/components/StatCard/StatCard';
import { apiFetch, formatCategoryLabel, type ChannelStats } from '@/lib/api';
import { useNewsActions } from '@/lib/NewsActionsContext';
import styles from './statistics.module.css';

export default function StatisticsPage() {
  const [stats, setStats] = useState<ChannelStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<string>('just now');

  const { registerActions, clearActions } = useNewsActions();

  const fetchStats = useCallback(async () => {
    setError(null);
    try {
      const data = await apiFetch<ChannelStats>('/api/scraped-articles/stats');
      setStats(data);
      setLastUpdated(new Date().toLocaleTimeString());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load statistics');
    }
  }, []);

  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true);
    await fetchStats();
    setIsRefreshing(false);
  }, [fetchStats]);

  useEffect(() => {
    (async () => {
      setLoading(true);
      await fetchStats();
      setLoading(false);
    })();
  }, [fetchStats]);

  useEffect(() => {
    registerActions({
      onRefresh: handleRefresh,
      isRefreshing,
      hasMore: false,
    });
    return () => clearActions();
  }, [registerActions, clearActions, handleRefresh, isRefreshing]);

  const approvedCount = stats?.status_counts?.approved ?? 0;
  const pendingCount = stats?.status_counts?.pending ?? 0;

  const cards = [
    {
      label: 'Total Websites',
      value: stats?.total_sources ?? 0,
      color: 'primary' as const,
      trend: `${stats?.active_sources ?? 0} active`,
      trendUp: true,
      icon: (
        <svg width="22" height="22" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
          <circle cx="12" cy="12" r="10" />
          <line x1="2" y1="12" x2="22" y2="12" />
          <path d="M12 2a15.3 15.3 0 010 20M12 2a15.3 15.3 0 000 20" />
        </svg>
      ),
    },
    {
      label: 'Articles Scraped Today',
      value: stats?.scraped_today ?? 0,
      color: 'success' as const,
      trend: 'UTC today',
      trendUp: true,
      icon: (
        <svg width="22" height="22" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
          <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" />
          <polyline points="14 2 14 8 20 8" />
        </svg>
      ),
    },
    {
      label: 'Total Scraped Articles',
      value: stats?.total_articles ?? 0,
      color: 'info' as const,
      trend: `${approvedCount} approved · ${pendingCount} pending`,
      trendUp: true,
      icon: (
        <svg width="22" height="22" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
          <polyline points="9 11 12 14 22 4" />
          <path d="M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11" />
        </svg>
      ),
    },
    {
      label: 'Active Pipelines',
      value: stats?.active_sources ?? 0,
      color: 'success' as const,
      trend: 'Scheduled & ready',
      trendUp: true,
      icon: (
        <svg width="22" height="22" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
          <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
        </svg>
      ),
    },
    {
      label: 'Failed Pipelines',
      value: stats?.failed_sources ?? 0,
      color: 'danger' as const,
      trend: (stats?.failed_sources ?? 0) > 0 ? 'Needs attention' : 'All healthy',
      trendUp: (stats?.failed_sources ?? 0) === 0,
      icon: (
        <svg width="22" height="22" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
          <circle cx="12" cy="12" r="10" />
          <line x1="12" y1="8" x2="12" y2="12" />
          <line x1="12" y1="16" x2="12.01" y2="16" />
        </svg>
      ),
    },
  ];

  return (
    <DashboardLayout>
      <div className={styles.pageHeader}>
        <div>
          <h1 className={styles.pageTitle}>Channel Statistics</h1>
          <p className={styles.pageSubtitle}>
            Live overview of scraping pipeline performance and article metrics
          </p>
        </div>
        <span className={styles.lastUpdated}>Last updated: {lastUpdated}</span>
      </div>

      {error && <div className={styles.errorBanner}>{error}</div>}

      <div className={styles.statsGrid}>
        {cards.map((s) => (
          <StatCard
            key={s.label}
            label={s.label}
            value={loading ? '—' : s.value}
            icon={s.icon}
            trend={s.trend}
            trendUp={s.trendUp}
            color={s.color}
          />
        ))}
      </div>

      <div className={styles.section}>
        <h2 className={styles.sectionTitle}>Recent Scrape Activity</h2>
        <div className={styles.activityTable}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Website</th>
                <th>Articles</th>
                <th>Last Run</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {(stats?.source_activity || []).length === 0 ? (
                <tr>
                  <td colSpan={4} className={styles.emptyCell}>
                    {loading ? 'Loading activity…' : 'No scraping sources found.'}
                  </td>
                </tr>
              ) : (
                (stats?.source_activity || []).map((row) => {
                  const statusOk = row.last_scrape_status === 'success';
                  const statusWarn = row.last_scrape_status === 'partial_success';
                  return (
                    <tr key={row.source_id}>
                      <td className={styles.siteName}>{row.name}</td>
                      <td className={styles.articles}>{row.article_count}</td>
                      <td className={styles.time}>
                        {row.last_scraped_at
                          ? new Date(row.last_scraped_at).toLocaleString()
                          : 'Never'}
                      </td>
                      <td>
                        <span
                          className={`badge ${
                            statusOk
                              ? 'badge-success'
                              : statusWarn
                              ? 'badge-warning'
                              : row.last_scrape_status === 'failed'
                              ? 'badge-danger'
                              : 'badge-muted'
                          }`}
                        >
                          {row.last_scrape_status || 'pending'}
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className={styles.section}>
        <h2 className={styles.sectionTitle}>Category Breakdown</h2>
        <div className={styles.categoryGrid}>
          {(stats?.categories || []).length === 0 ? (
            <div className={styles.emptyCell}>
              {loading ? 'Loading categories…' : 'No articles categorized yet.'}
            </div>
          ) : (
            (stats?.categories || []).map((item) => (
              <div key={item.category} className={styles.catItem}>
                <div className={styles.catHeader}>
                  <span className={styles.catName}>{formatCategoryLabel(item.category)}</span>
                  <span className={styles.catCount}>{item.count}</span>
                </div>
                <div className={styles.barBg}>
                  <div className={styles.barFill} style={{ width: `${item.percentage}%` }} />
                </div>
                <span className={styles.catPct}>{item.percentage}%</span>
              </div>
            ))
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
