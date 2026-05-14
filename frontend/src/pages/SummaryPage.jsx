import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Download, Trash2, FileAudio, BarChart3, CheckCircle, Clock, RefreshCw } from 'lucide-react';
import { api } from '../api.js';

const TAG_COLORS = {
  'Normal': '#10b981',
  'Bearing Fault': '#f59e0b',
  'Overheating': '#ef4444',
};

export default function SummaryPage() {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [resetting, setResetting] = useState(false);
  const navigate = useNavigate();

  useEffect(() => { loadSummary(); }, []);

  const loadSummary = async () => {
    setLoading(true);
    try {
      const res = await api.getSummary();
      if (res.success) setSummary(res.summary);
    } catch (err) {
      console.error('Failed to load summary:', err);
    }
    setLoading(false);
  };

  const handleReset = async () => {
    if (!window.confirm('Are you sure? This will delete ALL files and annotations.')) return;
    setResetting(true);
    try {
      await api.resetDataset();
      await loadSummary();
    } catch (err) {
      console.error('Reset error:', err);
    }
    setResetting(false);
  };

  if (loading) {
    return (
      <div className="empty-state-page">
        <div className="spinner" style={{ width: 40, height: 40, borderWidth: 3 }}></div>
        <h3 style={{ marginTop: 20 }}>Loading summary...</h3>
      </div>
    );
  }

  if (!summary || summary.totalFiles === 0) {
    return (
      <div className="empty-state-page">
        <div className="icon-circle">
          <BarChart3 size={36} color="var(--accent)" />
        </div>
        <h3>No dataset yet</h3>
        <p>Upload and annotate audio files to see the summary</p>
        <button className="btn btn-primary" onClick={() => navigate('/')}>
          Upload Files
        </button>
      </div>
    );
  }

  const circumference = 2 * Math.PI * 50;
  const dashOffset = circumference - (summary.progressPercent / 100) * circumference;
  const maxTagCount = Math.max(...Object.values(summary.tagCounts), 1);

  return (
    <div className="summary-page">
      <div className="summary-header">
        <h2>Dataset Summary</h2>
        <div className="actions">
          <button className="btn btn-secondary" onClick={loadSummary}>
            <RefreshCw size={16} /> Refresh
          </button>
          <a
            href={api.getDownloadUrl()}
            className="btn btn-primary"
            style={{ textDecoration: 'none' }}
          >
            <Download size={16} /> Download ZIP
          </a>
          <button className="btn btn-danger" onClick={handleReset} disabled={resetting}>
            <Trash2 size={16} /> Reset
          </button>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Total Files</div>
          <div className="stat-value accent">{summary.totalFiles}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Annotated</div>
          <div className="stat-value success">
            <CheckCircle size={24} style={{ verticalAlign: 'middle', marginRight: 8 }} />
            {summary.annotatedFiles}
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Pending</div>
          <div className="stat-value warning">
            <Clock size={24} style={{ verticalAlign: 'middle', marginRight: 8 }} />
            {summary.unannotatedFiles}
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Tag Categories</div>
          <div className="stat-value accent">{Object.keys(summary.tagCounts).length}</div>
        </div>
      </div>

      {/* Progress Card */}
      <div className="progress-card">
        <h3>Annotation Progress</h3>
        <div className="progress-ring">
          <div className="progress-circle">
            <svg width="120" height="120" viewBox="0 0 120 120">
              <circle className="bg" cx="60" cy="60" r="50" />
              <circle
                className="fill"
                cx="60" cy="60" r="50"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
              />
            </svg>
            <div className="percent">{summary.progressPercent}%</div>
          </div>

          <div className="tag-breakdown">
            {Object.entries(summary.tagCounts).map(([tag, count]) => (
              <div key={tag} className="tag-bar-item">
                <span className="tag-label">{tag}</span>
                <div className="bar-track">
                  <div
                    className="bar-fill"
                    style={{
                      width: `${(count / maxTagCount) * 100}%`,
                      background: TAG_COLORS[tag] || '#8b5cf6',
                    }}
                  ></div>
                </div>
                <span className="tag-count">{count}</span>
              </div>
            ))}
            {Object.keys(summary.tagCounts).length === 0 && (
              <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>
                No annotations yet. Start annotating to see the breakdown.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
