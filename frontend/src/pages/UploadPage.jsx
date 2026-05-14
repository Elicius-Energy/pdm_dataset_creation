import { useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Upload, FileAudio, Archive, FolderOpen } from 'lucide-react';
import { api } from '../api.js';

export default function UploadPage() {
  const [dragOver, setDragOver] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState({ uploaded: 0, total: 0 });
  const [result, setResult] = useState(null);
  const navigate = useNavigate();

  const handleFiles = useCallback(async (fileList) => {
    const files = Array.from(fileList).filter(f => {
      const ext = f.name.toLowerCase();
      return ext.endsWith('.wav') || ext.endsWith('.zip');
    });
    if (files.length === 0) return;

    setUploading(true);
    setProgress({ uploaded: 0, total: files.length });

    // Upload in batches of 10
    const batchSize = 10;
    let totalAdded = 0;
    for (let i = 0; i < files.length; i += batchSize) {
      const batch = files.slice(i, i + batchSize);
      try {
        const res = await api.uploadFiles(batch);
        totalAdded += res.filesAdded || 0;
        setProgress({ uploaded: Math.min(i + batchSize, files.length), total: files.length });
      } catch (err) {
        console.error('Upload error:', err);
      }
    }

    setResult({ filesAdded: totalAdded });
    setUploading(false);
  }, []);

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    setDragOver(false);

    // Handle folder drops via webkitGetAsEntry
    const items = e.dataTransfer.items;
    if (items) {
      const filePromises = [];
      for (const item of items) {
        const entry = item.webkitGetAsEntry?.();
        if (entry) {
          filePromises.push(traverseEntry(entry));
        }
      }
      Promise.all(filePromises).then(results => {
        const allFiles = results.flat();
        if (allFiles.length > 0) handleFiles(allFiles);
      });
      return;
    }

    handleFiles(e.dataTransfer.files);
  }, [handleFiles]);

  const handleInputChange = (e) => {
    handleFiles(e.target.files);
  };

  return (
    <div className="upload-page">
      <h2>Upload Audio Files</h2>
      <p className="subtitle">
        Upload ultrasound .wav recordings for predictive maintenance annotation
      </p>

      <div
        className={`upload-zone ${dragOver ? 'drag-over' : ''}`}
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        onClick={() => document.getElementById('file-input').click()}
      >
        <div className="icon">
          <Upload size={32} />
        </div>
        <h3>{dragOver ? 'Drop files here' : 'Drag & drop audio files'}</h3>
        <p>or click to browse your files</p>
        <div className="formats">
          <span className="format-badge"><FileAudio size={12} /> .wav files</span>
          <span className="format-badge"><Archive size={12} /> .zip archive</span>
          <span className="format-badge"><FolderOpen size={12} /> Folder</span>
        </div>
        <input
          id="file-input"
          type="file"
          multiple
          accept=".wav,.zip"
          onChange={handleInputChange}
          style={{ display: 'none' }}
          /* webkitdirectory for folder support */
        />
      </div>

      {/* Folder upload button */}
      <div style={{ marginTop: 16, display: 'flex', gap: 12 }}>
        <button className="btn btn-secondary" onClick={() => {
          const input = document.createElement('input');
          input.type = 'file';
          input.webkitdirectory = true;
          input.multiple = true;
          input.onchange = (e) => handleFiles(e.target.files);
          input.click();
        }}>
          <FolderOpen size={16} /> Upload Folder
        </button>
      </div>

      {uploading && (
        <div className="upload-progress">
          <div className="upload-status">
            <span className="label">
              <span className="spinner" style={{ display: 'inline-block', marginRight: 8, verticalAlign: 'middle' }}></span>
              Uploading...
            </span>
            <span className="count">{progress.uploaded} / {progress.total}</span>
          </div>
          <div className="progress-bar-track">
            <div
              className="progress-bar-fill"
              style={{ width: `${(progress.uploaded / progress.total) * 100}%` }}
            ></div>
          </div>
        </div>
      )}

      {result && !uploading && (
        <div className="upload-progress">
          <div className="upload-status">
            <span className="label" style={{ color: 'var(--success)' }}>
              ✓ {result.filesAdded} file(s) uploaded successfully
            </span>
          </div>
          <div style={{ marginTop: 16, display: 'flex', gap: 12 }}>
            <button className="btn btn-primary" onClick={() => navigate('/annotate')}>
              Start Annotating →
            </button>
            <button className="btn btn-secondary" onClick={() => setResult(null)}>
              Upload More
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// Recursively traverse directory entries
function traverseEntry(entry) {
  return new Promise((resolve) => {
    if (entry.isFile) {
      entry.file(file => {
        if (file.name.toLowerCase().endsWith('.wav') || file.name.toLowerCase().endsWith('.zip')) {
          resolve([file]);
        } else {
          resolve([]);
        }
      });
    } else if (entry.isDirectory) {
      const reader = entry.createReader();
      reader.readEntries(entries => {
        Promise.all(entries.map(e => traverseEntry(e))).then(results => {
          resolve(results.flat());
        });
      });
    } else {
      resolve([]);
    }
  });
}
