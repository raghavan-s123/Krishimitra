import React, { useState } from 'react';
import api from '../api/axios';
import PageHeader from '../components/PageHeader';

export default function DiseaseDetection() {
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleFileChange = (e) => {
    const selected = e.target.files[0];
    setFile(selected);
    setResult(null);
    setError('');
    if (selected) setPreview(URL.createObjectURL(selected));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!file) return;
    setLoading(true);
    setError('');

    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await api.post('/disease/detect', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setResult(res.data);
    } catch (err) {
      setError('Could not analyze the image. Please make sure the AI service is running.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <PageHeader title="Disease Scan 🌿" subtitle="Upload a photo of the affected leaf to get an instant diagnosis (pre-trained CNN)." />
      <div className="grid grid-2">
        <form onSubmit={handleSubmit} className="card">
          <div className="form-group">
            <label className="form-label">Leaf / Crop Photo</label>
            <input className="form-input" type="file" accept="image/*" onChange={handleFileChange} required />
          </div>
          {preview && <img src={preview} alt="preview" style={{ width: '100%', borderRadius: 12, marginBottom: 16, maxHeight: 260, objectFit: 'cover' }} />}
          {error && <p style={{ color: 'var(--color-danger)', fontSize: 14, marginBottom: 12 }}>{error}</p>}
          <button className="btn btn-primary btn-block" type="submit" disabled={loading || !file}>
            {loading ? 'Analyzing...' : 'Detect Disease'}
          </button>
        </form>

        <div className="card card-accent-left">
          <h3 className="font-display" style={{ marginBottom: 12 }}>Diagnosis Result</h3>
          {!result && <p className="text-muted">Upload an image to see the CNN prediction and treatment advice here.</p>}
          {result && (
            <div>
              <span className="badge badge-green">{result.disease}</span>
              <p style={{ marginTop: 12 }}><strong>Confidence:</strong> {(result.confidence * 100).toFixed(1)}%</p>
              <div className="divider" />
              <p><strong>Recommended action:</strong></p>
              <p className="text-muted">{result.recommendation}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
