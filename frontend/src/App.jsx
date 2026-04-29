import { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import BrainModel from './components/BrainModel';

const API_BASE = '/api';

export default function App() {
  const [modelStatus, setModelStatus] = useState('loading');
  const [datasetStats, setDatasetStats] = useState(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [samples, setSamples] = useState([]);
  const [activeCategory, setActiveCategory] = useState('all');
  const [toast, setToast] = useState(null);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef(null);

  useEffect(() => {
    fetch(`${API_BASE}/health`)
      .then(r => r.json())
      .then(data => setModelStatus(data.model_loaded ? 'online' : 'offline'))
      .catch(() => setModelStatus('offline'));

    fetch(`${API_BASE}/dataset-stats`)
      .then(r => r.json())
      .then(setDatasetStats)
      .catch(() => {});
  }, []);

  const loadSamples = useCallback((category = null) => {
    const url = category && category !== 'all'
      ? `${API_BASE}/sample-images?category=${category}&count=12`
      : `${API_BASE}/sample-images?count=12`;
    
    fetch(url)
      .then(r => r.json())
      .then(data => setSamples(data.samples || []))
      .catch(() => {});
  }, []);

  useEffect(() => { loadSamples(); }, [loadSamples]);

  const showToast = (message) => {
    setToast(message);
    setTimeout(() => setToast(null), 3000);
  };

  const handleFileSelect = (file) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showToast('Please select an image file');
      return;
    }
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setResult(null);
    // Auto scroll down to the analyze button
    setTimeout(() => {
      window.scrollTo({ top: 600, behavior: 'smooth' });
    }, 300);
  };

  const handlePredict = async () => {
    if (!selectedFile) return;
    setLoading(true);
    setResult(null);

    try {
      const formData = new FormData();
      formData.append('file', selectedFile);
      const response = await fetch(`${API_BASE}/predict`, { method: 'POST', body: formData });
      if (!response.ok) throw new Error(`Server error`);
      const data = await response.json();
      setResult(data);
    } catch (err) {
      showToast('Error analyzing image');
    } finally {
      setLoading(false);
    }
  };

  const handlePredictSample = async (sample) => {
    setLoading(true);
    setResult(null);
    setSelectedFile(null);
    setPreviewUrl(null);
    window.scrollTo({ top: 600, behavior: 'smooth' });

    try {
      const response = await fetch(`${API_BASE}/predict-sample/${sample.path}`);
      if (!response.ok) throw new Error();
      const data = await response.json();
      setResult(data);
    } catch (err) {
      showToast('Error analyzing sample');
    } finally {
      setLoading(false);
    }
  };

  const clearAll = () => {
    setSelectedFile(null);
    setPreviewUrl(null);
    setResult(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <>
      <BrainModel />
      
      <div className="hero-section">
        <motion.div 
          className="hero-content"
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.2 }}
        >
          <div className="hero-badge">NeuroScan AI v1.0</div>
          <h1 className="hero-title">Intelligent Brain Tumor Analysis.</h1>
          <p className="hero-subtitle">
            Experience state-of-the-art CNN classification in real-time. 
            Upload an MRI scan to detect Glioma, Meningioma, or Pituitary tumors instantly.
          </p>
        </motion.div>
      </div>

      <div className="app-container">
        <div className="main-content">
          
          {/* LEFT COLUMN */}
          <motion.div 
            initial={{ opacity: 0, x: -30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6, delay: 0.4 }}
          >
            {/* UPLOAD PANEL */}
            <div className="panel section-spacing">
              <div className="panel-header">
                <div className="panel-icon">⎚</div>
                <div>
                  <div className="panel-title">Upload MRI</div>
                  <div className="panel-subtitle">Process a new scan</div>
                </div>
              </div>

              <AnimatePresence mode="wait">
                {previewUrl ? (
                  <motion.div 
                    key="preview"
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                  >
                    <div className="image-preview">
                      <img src={previewUrl} alt="Preview" />
                      <div className="image-preview-overlay">
                        <span className="image-filename">{selectedFile?.name}</span>
                      </div>
                    </div>
                    <div className="btn-group">
                      <button className="btn btn-primary" onClick={handlePredict} disabled={loading || modelStatus !== 'online'}>
                        {loading ? 'Analyzing...' : 'Classify Tumor'}
                      </button>
                      <button className="btn btn-secondary" onClick={clearAll}>Cancel</button>
                    </div>
                  </motion.div>
                ) : (
                  <motion.div 
                    key="upload"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className={`upload-zone ${dragOver ? 'drag-over' : ''}`}
                    onClick={() => fileInputRef.current?.click()}
                    onDrop={(e) => { e.preventDefault(); setDragOver(false); handleFileSelect(e.dataTransfer.files[0]); }}
                    onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                    onDragLeave={() => setDragOver(false)}
                  >
                    <span className="upload-icon">↑</span>
                    <div className="upload-text"><strong>Click or drag</strong> an image here</div>
                    <div className="upload-hint">Supports JPG, PNG (150x150 optimal)</div>
                    <input ref={fileInputRef} type="file" accept="image/*" className="upload-input" onChange={e => handleFileSelect(e.target.files[0])} />
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* SAMPLES PANEL */}
            <div className="panel">
              <div className="panel-header">
                <div className="panel-icon">⌘</div>
                <div>
                  <div className="panel-title">Test Database</div>
                  <div className="panel-subtitle">Select a sample to run</div>
                </div>
              </div>
              
              <div className="category-tabs">
                {['all', 'glioma', 'meningioma', 'notumor', 'pituitary'].map(cat => (
                  <button 
                    key={cat} 
                    className={`category-tab ${activeCategory === cat ? 'active' : ''}`}
                    onClick={() => { setActiveCategory(cat); loadSamples(cat); }}
                  >
                    {cat === 'notumor' ? 'No Tumor' : cat.charAt(0).toUpperCase() + cat.slice(1)}
                  </button>
                ))}
              </div>

              <div className="samples-grid">
                {samples.map((sample, i) => (
                  <motion.div 
                    key={i} 
                    className="sample-card" 
                    onClick={() => handlePredictSample(sample)}
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: i * 0.05 }}
                  >
                    <img src={`${API_BASE}/sample-image/${sample.path}`} alt={sample.filename} loading="lazy" />
                  </motion.div>
                ))}
              </div>
            </div>
          </motion.div>

          {/* RIGHT COLUMN */}
          <motion.div
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6, delay: 0.5 }}
          >
            <div className="panel section-spacing" style={{ minHeight: '400px' }}>
              <div className="panel-header">
                <div className="panel-icon">✧</div>
                <div>
                  <div className="panel-title">Analysis Result</div>
                  <div className="panel-subtitle">Neural network output</div>
                </div>
              </div>

              <AnimatePresence mode="wait">
                {loading ? (
                  <motion.div key="loading" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} style={{ textAlign: 'center', padding: '60px 0' }}>
                    <div className="spinner" style={{ margin: '0 auto 20px' }}></div>
                    <div style={{ color: 'var(--text-muted)' }}>Running convolutional layers...</div>
                  </motion.div>
                ) : result ? (
                  <motion.div key="result" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                      <div>
                        <div className="result-class" style={{ color: result.predicted_class === 'No Tumor' ? 'var(--severity-low)' : 'var(--accent-cyan)' }}>
                          {result.predicted_class}
                        </div>
                        {result.actual_class && (
                          <div style={{ fontSize: 13, color: result.is_correct ? 'var(--severity-low)' : 'var(--severity-high)', marginTop: 8 }}>
                            {result.is_correct ? '✓ Verified Match' : '⚠ Mismatch'} (Actual: {result.actual_class})
                          </div>
                        )}
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <div className="confidence-value">{(result.confidence * 100).toFixed(1)}<span style={{ fontSize: 24 }}>%</span></div>
                        <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>CONFIDENCE</div>
                      </div>
                    </div>

                    <div className="result-description">
                      {result.description}
                    </div>

                    <div style={{ marginTop: 32 }}>
                      <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 16, letterSpacing: 1 }}>PROBABILITY DISTRIBUTION</div>
                      {Object.entries(result.probabilities || {}).sort(([,a], [,b]) => b - a).map(([cls, prob]) => (
                        <div key={cls} className="probability-item">
                          <div className="probability-label">{cls}</div>
                          <div className="probability-bar-container">
                            <div className={`probability-bar ${cls.replace(' ', '').toLowerCase()}`} style={{ width: `${prob * 100}%` }} />
                          </div>
                          <div className="probability-value">{(prob * 100).toFixed(1)}%</div>
                        </div>
                      ))}
                    </div>
                  </motion.div>
                ) : (
                  <motion.div key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} style={{ textAlign: 'center', padding: '80px 0', opacity: 0.5 }}>
                    <div style={{ fontSize: 48, marginBottom: 16 }}>◬</div>
                    <div style={{ color: 'var(--text-secondary)' }}>Awaiting image input...</div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>

        </div>
      </div>

      <AnimatePresence>
        {toast && (
          <motion.div 
            className="toast"
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 50 }}
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
