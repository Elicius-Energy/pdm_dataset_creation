import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Play, Pause, SkipBack, SkipForward, FileAudio,
  Save, Upload, Tag, PenTool, Plus, X
} from 'lucide-react';
import WaveSurfer from 'wavesurfer.js';
import { api } from '../api.js';

const PREDEFINED_TAGS = ['Normal', 'Bearing Fault', 'Overheating'];

export default function AnnotationPage() {
  const [files, setFiles] = useState([]);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [description, setDescription] = useState('');
  const [selectedTags, setSelectedTags] = useState([]);
  const [customTags, setCustomTags] = useState([]);
  const [newTagInput, setNewTagInput] = useState('');
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null);
  const [loading, setLoading] = useState(true);

  const wavesurferRef = useRef(null);
  const waveformRef = useRef(null);
  const navigate = useNavigate();

  const currentFile = files[selectedIndex] || null;

  // Load files
  useEffect(() => {
    loadFiles();
  }, []);

  const loadFiles = async () => {
    setLoading(true);
    try {
      const res = await api.getFiles();
      if (res.success) {
        setFiles(res.files);
        if (res.files.length > 0 && selectedIndex >= res.files.length) {
          setSelectedIndex(0);
        }
      }
    } catch (err) {
      console.error('Failed to load files:', err);
    }
    setLoading(false);
  };

  // Initialize / update WaveSurfer when file changes
  useEffect(() => {
    if (!currentFile || !waveformRef.current) return;

    // Destroy previous instance
    if (wavesurferRef.current) {
      wavesurferRef.current.destroy();
      wavesurferRef.current = null;
    }

    const ws = WaveSurfer.create({
      container: waveformRef.current,
      waveColor: '#3b82f6',
      progressColor: '#8b5cf6',
      cursorColor: '#f1f5f9',
      cursorWidth: 2,
      barWidth: 2,
      barGap: 1,
      barRadius: 2,
      height: 96,
      responsive: true,
      normalize: true,
      backend: 'WebAudio',
    });

    ws.load(api.getAudioUrl(currentFile.id));

    ws.on('ready', () => {
      setDuration(ws.getDuration());
      ws.setPlaybackRate(playbackRate);
    });
    ws.on('audioprocess', () => setCurrentTime(ws.getCurrentTime()));
    ws.on('seeking', () => setCurrentTime(ws.getCurrentTime()));
    ws.on('play', () => setIsPlaying(true));
    ws.on('pause', () => setIsPlaying(false));
    ws.on('finish', () => setIsPlaying(false));

    wavesurferRef.current = ws;

    // Load saved annotation data
    setDescription(currentFile.description || '');
    setSelectedTags(currentFile.tags || []);

    return () => {
      if (wavesurferRef.current) {
        wavesurferRef.current.destroy();
        wavesurferRef.current = null;
      }
    };
  }, [currentFile?.id]);

  // Update playback rate
  useEffect(() => {
    if (wavesurferRef.current) {
      wavesurferRef.current.setPlaybackRate(playbackRate);
    }
  }, [playbackRate]);

  const togglePlay = () => {
    if (wavesurferRef.current) wavesurferRef.current.playPause();
  };

  const goNext = () => {
    if (selectedIndex < files.length - 1) setSelectedIndex(selectedIndex + 1);
  };

  const goPrev = () => {
    if (selectedIndex > 0) setSelectedIndex(selectedIndex - 1);
  };

  const toggleTag = (tag) => {
    setSelectedTags(prev =>
      prev.includes(tag) ? prev.filter(t => t !== tag) : [...prev, tag]
    );
  };

  const addCustomTag = () => {
    const tag = newTagInput.trim();
    if (tag && !PREDEFINED_TAGS.includes(tag) && !customTags.includes(tag)) {
      setCustomTags(prev => [...prev, tag]);
      setSelectedTags(prev => [...prev, tag]);
    }
    setNewTagInput('');
  };

  const removeCustomTag = (tag) => {
    setCustomTags(prev => prev.filter(t => t !== tag));
    setSelectedTags(prev => prev.filter(t => t !== tag));
  };

  const handleSave = async () => {
    if (!currentFile) return;
    if (selectedTags.length === 0) {
      showToast('Please select at least one tag', 'error');
      return;
    }

    setSaving(true);
    try {
      const res = await api.saveAnnotation(currentFile.id, description, selectedTags);
      if (res.success) {
        showToast('Annotation saved successfully', 'success');
        await loadFiles();
        // Auto-advance to next
        if (selectedIndex < files.length - 1) {
          setSelectedIndex(selectedIndex + 1);
        }
      }
    } catch (err) {
      showToast('Failed to save annotation', 'error');
    }
    setSaving(false);
  };

  const showToast = (message, type = 'info') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const formatTime = (s) => {
    const m = Math.floor(s / 60);
    const sec = Math.floor(s % 60);
    return `${m}:${sec.toString().padStart(2, '0')}`;
  };

  const getTagClass = (tag) => {
    if (tag === 'Normal') return 'normal';
    if (tag === 'Bearing Fault') return 'bearing';
    if (tag === 'Overheating') return 'overheating';
    return 'custom';
  };

  if (loading) {
    return (
      <div className="empty-state-page">
        <div className="spinner" style={{ width: 40, height: 40, borderWidth: 3 }}></div>
        <h3 style={{ marginTop: 20 }}>Loading files...</h3>
      </div>
    );
  }

  if (files.length === 0) {
    return (
      <div className="empty-state-page">
        <div className="icon-circle">
          <FileAudio size={36} color="var(--accent)" />
        </div>
        <h3>No files uploaded yet</h3>
        <p>Upload audio files first to start annotating</p>
        <button className="btn btn-primary" onClick={() => navigate('/')}>
          <Upload size={16} /> Go to Upload
        </button>
      </div>
    );
  }

  return (
    <div className="annotation-page">
      {/* Toast */}
      {toast && (
        <div className="toast-container">
          <div className={`toast ${toast.type}`}>{toast.message}</div>
        </div>
      )}

      {/* File Sidebar */}
      <div className="file-sidebar">
        <div className="sidebar-header">
          <h3>Audio Files</h3>
          <span className="badge">{files.length}</span>
        </div>
        <div className="file-list">
          {files.map((file, idx) => (
            <div
              key={file.id}
              className={`file-item ${idx === selectedIndex ? 'active' : ''}`}
              onClick={() => setSelectedIndex(idx)}
            >
              <FileAudio size={16} className="file-icon" />
              <div className="file-info">
                <div className="file-name">{file.originalName}</div>
                <div className="file-status">
                  {file.annotated ? file.tags.join(', ') : 'Not annotated'}
                </div>
              </div>
              <div className={`status-dot ${file.annotated ? 'annotated' : 'pending'}`}></div>
            </div>
          ))}
        </div>
      </div>

      {/* Main Content */}
      <div className="annotation-main">
        {/* Audio Player */}
        <div className="player-card">
          <div className="now-playing">
            <div>
              <div className="label">Now Playing</div>
              <div className="name">{currentFile?.originalName || '—'}</div>
            </div>
          </div>

          <div className="waveform-container">
            <div ref={waveformRef}></div>
          </div>

          <div className="player-controls">
            <button className="control-btn" onClick={goPrev} disabled={selectedIndex === 0}>
              <SkipBack size={20} />
            </button>
            <button className="control-btn play-btn" onClick={togglePlay}>
              {isPlaying ? <Pause size={24} /> : <Play size={24} style={{ marginLeft: 2 }} />}
            </button>
            <button className="control-btn" onClick={goNext} disabled={selectedIndex === files.length - 1}>
              <SkipForward size={20} />
            </button>
          </div>

          <div className="player-meta">
            <span className="time-display">
              {formatTime(currentTime)} / {formatTime(duration)}
            </span>
            <div className="speed-controls">
              {[0.5, 1, 2].map(rate => (
                <button
                  key={rate}
                  className={`speed-btn ${playbackRate === rate ? 'active' : ''}`}
                  onClick={() => setPlaybackRate(rate)}
                >
                  {rate}x
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Annotation Form */}
        <div className="annotation-card">
          <h3><PenTool size={18} /> Annotation</h3>

          <div className="form-group">
            <label>Technical Description</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the motor condition based on the audio characteristics (e.g., bearing irregularities, harmonic patterns, rubbing sounds, thermal noise patterns...)"
            />
          </div>

          <div className="tags-section">
            <label><Tag size={14} style={{ verticalAlign: 'middle', marginRight: 4 }} /> Condition Tags</label>
            <div className="tags-grid">
              {PREDEFINED_TAGS.map(tag => (
                <button
                  key={tag}
                  className={`tag-chip ${getTagClass(tag)} ${selectedTags.includes(tag) ? 'selected' : ''}`}
                  onClick={() => toggleTag(tag)}
                >
                  {tag}
                </button>
              ))}
              {customTags.map(tag => (
                <button
                  key={tag}
                  className={`tag-chip custom ${selectedTags.includes(tag) ? 'selected' : ''}`}
                  onClick={() => toggleTag(tag)}
                >
                  {tag}
                  <X size={12} onClick={(e) => { e.stopPropagation(); removeCustomTag(tag); }} style={{ marginLeft: 4 }} />
                </button>
              ))}
            </div>
            <div className="custom-tag-input">
              <input
                value={newTagInput}
                onChange={(e) => setNewTagInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && addCustomTag()}
                placeholder="Add custom tag..."
              />
              <button className="btn btn-secondary btn-sm" onClick={addCustomTag}>
                <Plus size={14} /> Add
              </button>
            </div>
          </div>

          <div className="form-actions">
            <button className="btn btn-secondary" onClick={() => {
              setDescription(currentFile?.description || '');
              setSelectedTags(currentFile?.tags || []);
            }}>
              Reset
            </button>
            <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
              {saving ? <><span className="spinner"></span> Saving...</> : <><Save size={16} /> Save Annotation</>}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
