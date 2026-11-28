import NewsCard from '../NewsCard/NewsCard';
import type { ScrapedArticle } from '@/lib/api';
import styles from './CategoryColumn.module.css';

interface CategoryColumnProps {
  title: string;
  items: ScrapedArticle[];
  icon?: React.ReactNode;
  animationDelay?: number;
  onEditArticle: (article: ScrapedArticle) => void;
  onDeleteArticle: (article: ScrapedArticle) => void;
  deletingId?: string | null;
}

export default function CategoryColumn({
  title,
  items,
  icon,
  animationDelay = 0,
  onEditArticle,
  onDeleteArticle,
  deletingId,
}: CategoryColumnProps) {
  return (
    <section className={styles.column} style={{ animationDelay: `${animationDelay}s` }}>
      <div className={styles.header}>
        {icon && <span className={styles.headerIcon}>{icon}</span>}
        <div className={styles.titleWrapper}>
          <h2 className={styles.title}>{title}</h2>
        </div>
        <span className={styles.count}>{items.length}</span>
      </div>

      <div className={styles.cards}>
        {items.length === 0 ? (
          <div className={styles.emptyBox}>No articles in this category yet.</div>
        ) : (
          items.map((item) => (
            <NewsCard
              key={item.id}
              article={item}
              onEdit={onEditArticle}
              onDelete={onDeleteArticle}
              isDeleting={deletingId === item.id}
            />
          ))
        )}
      </div>
    </section>
  );
}
