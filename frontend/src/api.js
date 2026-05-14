const API_BASE = 'http://localhost:4000/api';

export const api = {
  // Upload files
  async uploadFiles(files) {
    const formData = new FormData();
    for (const file of files) {
      formData.append('files', file);
    }
    const res = await fetch(`${API_BASE}/upload`, { method: 'POST', body: formData });
    return res.json();
  },

  // Get all files
  async getFiles() {
    const res = await fetch(`${API_BASE}/files`);
    return res.json();
  },

  // Get single file
  async getFile(id) {
    const res = await fetch(`${API_BASE}/files/${id}`);
    return res.json();
  },

  // Get audio URL
  getAudioUrl(id) {
    return `${API_BASE}/files/${id}/audio`;
  },

  // Save annotation
  async saveAnnotation(id, description, tags) {
    const res = await fetch(`${API_BASE}/files/${id}/annotate`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ description, tags })
    });
    return res.json();
  },

  // Delete file
  async deleteFile(id) {
    const res = await fetch(`${API_BASE}/files/${id}`, { method: 'DELETE' });
    return res.json();
  },

  // Get dataset summary
  async getSummary() {
    const res = await fetch(`${API_BASE}/dataset/summary`);
    return res.json();
  },

  // Get download URL
  getDownloadUrl() {
    return `${API_BASE}/dataset/download`;
  },

  // Reset dataset
  async resetDataset() {
    const res = await fetch(`${API_BASE}/dataset/reset`, { method: 'DELETE' });
    return res.json();
  }
};
