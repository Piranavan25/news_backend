import Link from 'next/link';
import { formatCategoryLabel, type ScrapedArticle } from '@/lib/api';
import styles from './NewsCard.module.css';

interface NewsCardProps {
  article: ScrapedArticle;
  onEdit: (article: ScrapedArticle) => void;
  onDelete: (article: ScrapedArticle) => void;
  isDeleting?: boolean;
}

const statusBadgeMap: Record<string, string> = {
  pending: 'badge-warning',
  approved: 'badge-success',
  rejected: 'badge-danger',
  duplicate: 'badge-muted',
  failed: 'badge-danger',
};

export default function NewsCard({
  article,
  onEdit,
  onDelete,
  isDeleting = false,
}: NewsCardProps) {
  const sourceName = article.news_sources?.name || 'Source';
  const publishedDisplay = article.published_at || article.scraped_at;
  const formattedTime = publishedDisplay
    ? new Date(publishedDisplay).toLocaleString(undefined, {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : 'Recently';

  const preview = article.excerpt || article.content || 'No content extracted yet.';

  return (
    <article className={styles.card}>
      <div className={styles.imageWrapper}>
        {article.image_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={article.image_url}
            alt={article.title}
            className={styles.image}
            loading="lazy"
          />
        ) : (
          <div className={styles.imagePlaceholder}>
            <svg width="30" height="30" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.5">
              <rect x="3" y="3" width="18" height="18" rx="2" />
              <circle cx="8.5" cy="8.5" r="1.5" />
              <polyline points="21 15 16 10 5 21" />
            </svg>
            <span>No Image</span>
          </div>
        )}
        <span className={styles.categoryBadge}>{formatCategoryLabel(article.category)}</span>
        <span className={`${styles.statusBadge} badge ${statusBadgeMap[article.status] || 'badge-muted'}`}>
          {article.status}
        </span>
      </div>

      <div className={styles.body}>
        <h3 className={styles.title}>{article.title}</h3>
        <p className={styles.description}>{preview}</p>

        <div className={styles.meta}>
          <div className={styles.metaLeft}>
            <span className={styles.sourceIcon}>
              <svg width="12" height="12" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z" />
              </svg>
            </span>
            <span className={styles.source}>{sourceName}</span>
          </div>
          <span className={styles.time}>{formattedTime}</span>
        </div>

        <div className={styles.cardFooter}>
          <Link href={`/news/${article.id}`} className={styles.readMore}>
            View
            <svg width="12" height="12" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5">
              <path d="M5 12h14M12 5l7 7-7 7" />
            </svg>
          </Link>

          <div className={styles.actionGroup}>
            <button
              type="button"
              className={styles.editBtn}
              onClick={() => onEdit(article)}
              title="Edit article content & image"
            >
              <svg width="12" height="12" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7" />
                <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z" />
              </svg>
              Edit
            </button>

            <button
              type="button"
              className={styles.deleteBtn}
              onClick={() => onDelete(article)}
              disabled={isDeleting}
              title="Delete article"
            >
              <svg width="12" height="12" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                <polyline points="3 6 5 6 21 6" />
                <path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6" />
                <path d="M10 11v6M14 11v6" />
                <path d="M9 6V4a1 1 0 011-1h4a1 1 0 011 1v2" />
              </svg>
              {isDeleting ? 'Deleting…' : 'Delete'}
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
