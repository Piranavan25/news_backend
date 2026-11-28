'use client';

import DashboardLayout from '@/components/DashboardLayout/DashboardLayout';
import styles from './blog.module.css';

export default function BlogPage() {
  return (
    <DashboardLayout>
      <div className={styles.pageHeader}>
        <div>
          <h1 className={styles.pageTitle}>Blog</h1>
          <p className={styles.pageSubtitle}>
            Editorial blog management section (in development by frontend team)
          </p>
        </div>
        <span className="badge badge-info">Planned</span>
      </div>

      <div className={styles.card}>
        <div className={styles.iconCircle}>
          <svg width="28" height="28" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
            <path d="M12 20h9" />
            <path d="M16.5 3.5a2.121 2.121 0 013 3L7 19l-4 1 1-4L16.5 3.5z" />
          </svg>
        </div>
        <h2 className={styles.cardTitle}>Blog Section Coming Soon</h2>
        <p className={styles.cardDesc}>
          This space is reserved for the Blog feature being developed on the public site (`newsalpha`).
          Once your blog table and endpoints are ready, moderation and publishing controls can be connected right here.
        </p>
      </div>
    </DashboardLayout>
  );
}
