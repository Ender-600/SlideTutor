'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import styles from './page.module.css';

export default function Home() {
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
      setError(null);
    }
  };

  const handleUpload = async () => {
    if (!file) return;

    setUploading(true);
    setError(null);

    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await fetch('/api/decks/upload', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || 'Upload failed');
      }

      const data = await response.json();
      // Redirect to deck page
      router.push(`/deck/${data.deck_id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className={styles.container}>
      <main className={styles.main}>
        <h1 className={styles.title}>AI Lecture Tutor</h1>
        <p className={styles.description}>
          Upload a PowerPoint or PDF deck to get started with interactive lecture playback.
        </p>

        <div className={styles.uploadCard}>
          <div className={styles.fileInput}>
            <label htmlFor="file-upload" className={styles.fileLabel}>
              {file ? file.name : 'Choose a file (PPTX or PDF)'}
            </label>
            <input
              id="file-upload"
              type="file"
              accept=".pdf,.pptx,.ppt"
              onChange={handleFileChange}
              className={styles.hiddenInput}
            />
          </div>

          {file && (
            <button
              onClick={handleUpload}
              disabled={uploading}
              className={styles.uploadButton}
            >
              {uploading ? 'Uploading...' : 'Upload & Start'}
            </button>
          )}

          {error && <div className={styles.error}>{error}</div>}
        </div>

        <div className={styles.features}>
          <div className={styles.feature}>
            <h3>📊 Interactive Playback</h3>
            <p>Navigate through slides with automated highlighting and narration</p>
          </div>
          <div className={styles.feature}>
            <h3>❓ Ask Questions</h3>
            <p>Interrupt at any time to ask questions and get contextual answers</p>
          </div>
          <div className={styles.feature}>
            <h3>📈 Full Logging</h3>
            <p>All interactions are logged for analysis and improvement</p>
          </div>
        </div>
      </main>
    </div>
  );
}

