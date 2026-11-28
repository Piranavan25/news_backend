'use client';

import { useState } from 'react';
import { supabase } from '@/lib/supabase';
import DashboardLayout from '@/components/DashboardLayout/DashboardLayout';
import styles from './settings.module.css';

export default function SettingsPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleEmailUpdate = async () => {
    setLoading(true);
    setMessage(null);

    const { error } = await supabase.auth.updateUser({ email });
    setMessage(
      error
        ? error.message
        : 'Email update initiated. Please check your new email for verification.'
    );
    setLoading(false);
  };

  const handlePasswordUpdate = async () => {
    setLoading(true);
    setMessage(null);

    const { error } = await supabase.auth.updateUser({ password });
    setMessage(error ? error.message : 'Password updated successfully.');
    setLoading(false);
  };

  return (
    <DashboardLayout>
      <div className={styles.container}>
        <h1 className={styles.title}>Account Settings</h1>

        <div className={styles.section}>
          <h2>Update Email</h2>
          <input
            type="email"
            placeholder="New email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={styles.input}
          />
          <button
            type="button"
            onClick={handleEmailUpdate}
            className={styles.button}
            disabled={loading || !email.trim()}
          >
            Update Email
          </button>
        </div>

        <div className={styles.section}>
          <h2>Update Password</h2>
          <div className={styles.passwordWrapper}>
            <input
              type={showPassword ? 'text' : 'password'}
              placeholder="New password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={styles.input}
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              className={styles.toggleButton}
              aria-label="Toggle password visibility"
            >
              {showPassword ? 'Hide' : 'Show'}
            </button>
          </div>
          <button
            type="button"
            onClick={handlePasswordUpdate}
            className={styles.button}
            disabled={loading || !password.trim()}
          >
            Update Password
          </button>
        </div>

        {message && <p className={styles.message}>{message}</p>}
      </div>
    </DashboardLayout>
  );
}
