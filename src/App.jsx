import { useState, useRef, useCallback, useEffect } from 'react';
import './App.css';

/* ─── API Configuration ─── */
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

/* ─── Icons — Lucide-style, all outline, consistent 24px viewBox, 2px stroke ─── */
const Icon = ({ d, size = 20, ...p }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size}
    viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...p}>
    {Array.isArray(d) ? d.map((path, i) => <path key={i} d={path}/>) : <path d={d}/>}
  </svg>
);
const I = {
  upload:  ['M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4','M17 8l-5-5-5 5','M12 3v12'],
  check:   ['M20 6 9 17l-5-5'],
  refresh: ['M23 4v6h-6','M1 20v-6h6','M3.51 9a9 9 0 0 1 14.85-3.36L23 10','M1 14l4.64 4.36A9 9 0 0 0 20.49 15'],
  error:   ['M12 9v4','M12 17h.01','M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z'],
  copy:    ['M9 2H5a2 2 0 0 0-2 2v4','M9 22H5a2 2 0 0 1-2-2v-4','M15 2h4a2 2 0 0 1 2 2v4','M15 22h4a2 2 0 0 1 2-2v-4','M9 2v20','M15 2v20','M2 9h20','M2 15h20'],
  share:   ['M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8','M16 6l-4-4-4 4','M12 2v13'],
  clock:   ['M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z','M12 6v6l4 2'],
  arrow:   ['M5 12h14','m12 5 7 7-7 7'],
  menu:    ['M4 6h16','M4 12h16','M4 18h16'],
  x:       ['M18 6 6 18','M6 6l12 12'],
};

/* ─── Confetti ─── */
const CONF_COLORS = ['#3B82F6','#2563EB','#60A5FA','#059669','#F59E0B','#10B981'];
function Confetti({ active }) {
  const ref = useRef(null); const parts = useRef([]); const raf = useRef(null);
  useEffect(() => {
    if (!active) return;
    const c = ref.current; const ctx = c.getContext('2d');
    c.width = c.offsetWidth; c.height = c.offsetHeight;
    parts.current = Array.from({length:28},()=>({
      x: c.width/2+(Math.random()-.5)*140, y: c.height*.35,
      vx:(Math.random()-.5)*6, vy:-(Math.random()*5+3),
      size:Math.random()*6+3, color:CONF_COLORS[Math.floor(Math.random()*6)],
      rot:Math.random()*360, rotV:(Math.random()-.5)*8, alpha:1,
    }));
    const draw=()=>{
      ctx.clearRect(0,0,c.width,c.height);
      parts.current.forEach(p=>{
        p.x+=p.vx; p.y+=p.vy; p.vy+=0.18; p.rot+=p.rotV; p.alpha-=0.014;
        if(p.alpha<=0) return;
        ctx.save(); ctx.globalAlpha=p.alpha; ctx.translate(p.x,p.y);
        ctx.rotate(p.rot*Math.PI/180); ctx.fillStyle=p.color;
        ctx.fillRect(-p.size/2,-p.size/2,p.size,p.size*.5); ctx.restore();
      });
      if(parts.current.some(p=>p.alpha>0)) raf.current=requestAnimationFrame(draw);
    };
    raf.current=requestAnimationFrame(draw);
    return ()=>cancelAnimationFrame(raf.current);
  },[active]);
  return <canvas ref={ref} className="confetti-canvas"/>;
}

/* ─── Count-up hook ─── */
function useCountUp(target, dur=1000, active=false) {
  const [v,setV]=useState(0);
  useEffect(()=>{
    if(!active){setV(0);return;}
    let s=null;
    const step=ts=>{
      if(!s)s=ts;
      const p=Math.min((ts-s)/dur,1);
      setV(Math.round((1-Math.pow(1-p,3))*target));
      if(p<1)requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  },[target,dur,active]);
  return v;
}

/* ─── Ambient BG ─── */
const MeshBg = () => (
  <div className="mesh-bg">
    {[1,2,3,4].map(n=><div key={n} className={`mesh-blob blob-${n}`}/>)}
  </div>
);

/* ─── History Strip ─── */
const HistoryStrip = ({ history, onSelect }) => {
  if (!history.length) return null;
  return (
    <div className="history-wrap">
      <div className="history-label">Recent Scans</div>
      <div className="history-strip">
        {history.map((item,i)=>(
          <button key={i} className="history-thumb" onClick={()=>onSelect(item)}>
            <img src={item.preview} alt=""/>
            <div className={`history-badge ${item.result?.label==='with_mask'?'success':'danger'}`}>
              {item.result?.label==='with_mask'?'✓':'✗'}
            </div>
          </button>
        ))}
      </div>
    </div>
  );
};

/* ═══════════════════════════════════════
   NAVBAR
   ═══════════════════════════════════════ */
const Navbar = ({ page, setPage }) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  return (
    <header className="site-header">
      <div className="site-header-inner">
        <div className="site-logo" onClick={()=>setPage('landing')} style={{cursor:'pointer'}}>
          <div className="logo-mark">
            <div className="logo-dot"/>
            <span>M</span>
          </div>
          <span className="logo-text">MaskAI</span>
          <span className="logo-tag">v2</span>
        </div>

        <nav className="desktop-nav">
          {[
            {id:'landing', label:'Home'},
            {id:'detect',  label:'Detect'},
            {id:'model',   label:'Model Info'},
          ].map(({id,label})=>(
            <button key={id} className={`dnav-link ${page===id?'active':''}`} onClick={()=>setPage(id)}>
              {label}
            </button>
          ))}
        </nav>

        <div className="header-right">
          <button className="header-cta" onClick={()=>setPage('detect')}>
            Try it free <Icon d={I.arrow} size={14}/>
          </button>
          <button className="mobile-menu-btn" onClick={()=>setMobileOpen(o=>!o)}>
            <Icon d={mobileOpen ? I.x : I.menu} size={20}/>
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="mobile-nav">
          {[
            {id:'landing',label:'Home'},
            {id:'detect', label:'Detect'},
            {id:'model',  label:'Model Info'},
          ].map(({id,label})=>(
            <button key={id} className={`mobile-nav-link ${page===id?'active':''}`}
              onClick={()=>{setPage(id);setMobileOpen(false);}}>
              {label}
            </button>
          ))}
        </div>
      )}
    </header>
  );
};

/* ═══════════════════════════════════════
   LANDING PAGE
   ═══════════════════════════════════════ */
const LandingPage = ({ onDetect }) => (
  <div className="landing">

    {/* Hero */}
    <section className="hero-section">
      <div className="hero-left">
        <div className="hero-eyebrow">
          <span className="eyebrow-dot"/>
          AI-Powered · Real-time · Private
        </div>
        <h1 className="hero-h1">
          Detect Face Masks<br/>
          <span className="hero-h1-accent">Instantly with AI</span>
        </h1>
        <p className="hero-p">
          Upload any photo and our custom-built CNN tells you
          whether a face mask is present — with confidence scores
          in under 200ms. No data stored.
        </p>
        <div className="hero-actions">
          <button className="btn-primary" onClick={onDetect}>
            Start Detecting <Icon d={I.arrow} size={16}/>
          </button>
          <div className="hero-meta">
            <span>81% accuracy</span>
            <span>·</span>
            <span>&lt;200ms inference</span>
            <span>·</span>
            <span>Private</span>
          </div>
        </div>
      </div>

      <div className="hero-right">
        <div className="hero-visual">
          <div className="hv-glow hv-glow-1"/>
          <div className="hv-glow hv-glow-2"/>
          <div className="hv-card">
            <div className="hv-mock-img">
              <div className="hv-face-icon">😷</div>
              <div className="hv-scan-line"/>
            </div>
            <div className="hv-result-row">
              <div className="hv-result-label">✓ Mask Detected</div>
              <div className="hv-conf">94%</div>
            </div>
            <div className="hv-bar-wrap">
              <div className="hv-bar" style={{width:'94%'}}/>
            </div>
          </div>
        </div>
      </div>
    </section>

    {/* Stats */}
    <section className="stats-bar">
      {[
        {val:'853',   label:'Training Images'},
        {val:'81%',   label:'Validation Accuracy'},
        {val:'<200ms',label:'Inference Time'},
        {val:'2',     label:'Detection Classes'},
      ].map(({val,label})=>(
        <div className="stat-item" key={label}>
          <div className="stat-val">{val}</div>
          <div className="stat-lbl">{label}</div>
        </div>
      ))}
    </section>

    {/* How it works */}
    <section className="section">
      <div className="section-header">
        <div className="section-eyebrow">Process</div>
        <h2 className="section-h2">How it works</h2>
        <p className="section-sub">Three steps from photo to prediction</p>
      </div>
      <div className="steps-grid">
        {[
          {n:'01', icon:'📤', title:'Upload', desc:'Drop an image, paste from clipboard (Ctrl+V), or click to browse. Supports PNG, JPG, WEBP.'},
          {n:'02', icon:'🧠', title:'Analyze', desc:'Our custom 3-layer CNN processes the image through convolutional layers trained on 853 annotated photos.'},
          {n:'03', icon:'📊', title:'Result', desc:'Get instant confidence scores for both classes with a visual breakdown and shareable result.'},
        ].map(({n,icon,title,desc})=>(
          <div className="step-card" key={n}>
            <div className="step-num">{n}</div>
            <div className="step-icon">{icon}</div>
            <h3 className="step-title">{title}</h3>
            <p className="step-desc">{desc}</p>
          </div>
        ))}
      </div>
    </section>

    {/* Features */}
    <section className="section section-alt">
      <div className="section-header">
        <div className="section-eyebrow">Features</div>
        <h2 className="section-h2">Built for real use</h2>
      </div>
      <div className="features-grid">
        {[
          {icon:'⚡', title:'Sub-second inference', desc:'FastAPI + Uvicorn backend delivers results in under 200ms on average hardware.'},
          {icon:'🔒', title:'Fully private', desc:'Images are processed server-side and never stored. Your data stays yours.'},
          {icon:'🎯', title:'81% accuracy', desc:'Validated on a held-out test set of real-world face images with varied lighting.'},
          {icon:'📋', title:'Clipboard paste', desc:'Press Ctrl+V anywhere to instantly analyze an image from your clipboard.'},
          {icon:'📜', title:'Scan history', desc:'Your last 5 scans are kept locally so you can compare results side by side.'},
          {icon:'📤', title:'Share results', desc:'One-click share or copy your result to send to colleagues or reports.'},
        ].map(({icon,title,desc})=>(
          <div className="feature-tile" key={title}>
            <div className="feature-tile-icon">{icon}</div>
            <h3 className="feature-tile-title">{title}</h3>
            <p className="feature-tile-desc">{desc}</p>
          </div>
        ))}
      </div>
    </section>

    {/* CTA */}
    <section className="cta-banner">
      <div className="cta-banner-glow"/>
      <div className="cta-banner-inner">
        <h2>Ready to detect?</h2>
        <p>Upload your first image in seconds — no account needed.</p>
        <button className="btn-primary btn-lg" onClick={onDetect}>
          Open Detector <Icon d={I.arrow} size={18}/>
        </button>
      </div>
    </section>

    {/* Footer */}
    <footer className="site-footer">
      <div className="footer-inner">
        <div className="footer-logo">
          <div className="logo-dot" style={{width:6,height:6,borderRadius:'50%',background:'var(--accent)'}}/>
          MaskAI
        </div>
        <div className="footer-copy">Built with PyTorch · FastAPI · React</div>
      </div>
    </footer>
  </div>
);

/* ═══════════════════════════════════════
   DETECT PAGE
   ═══════════════════════════════════════ */
const DetectPage = () => {
  const [drag, setDrag]               = useState(false);
  const [dragPreview, setDragPreview]  = useState(null);
  const [preview, setPreview]          = useState(null);
  const [loading, setLoading]          = useState(false);
  const [result, setResult]            = useState(null);
  const [error, setError]              = useState(null);
  const [copied, setCopied]            = useState(false);
  const [elapsed, setElapsed]          = useState(null);
  const [confetti, setConfetti]        = useState(false);
  const [history, setHistory]          = useState([]);
  const inputRef  = useRef(null);
  const timerRef  = useRef(null);

  const isSuccess = result?.label === 'with_mask';
  const displayConf = useCountUp(result ? parseFloat(result.confidence) : 0, 1000, !!result);

  useEffect(() => {
    const onPaste = e => {
      const item = [...(e.clipboardData?.items||[])].find(i=>i.type.startsWith('image'));
      if (item) processFile(item.getAsFile());
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, []);

  const processFile = useCallback(async file => {
    if (!file?.type.match('image.*')) { setError('Please drop a valid image file.'); return; }
    setDragPreview(null);
    const reader = new FileReader();
    reader.onload = e => setPreview(e.target.result);
    reader.readAsDataURL(file);
    setLoading(true); setError(null); setResult(null); setElapsed(null);
    const fd = new FormData(); fd.append('file', file);
    const t0 = performance.now();
    try {
      const res = await fetch(`${API_URL}/predict`, {method:'POST',body:fd});
      if (!res.ok) throw new Error(res.statusText);
      const data = await res.json();
      setElapsed(Math.round(performance.now()-t0));
      setResult(data.prediction);
      if (data.prediction?.label === 'with_mask') {
        setConfetti(false);
        requestAnimationFrame(()=>setConfetti(true));
        timerRef.current = setTimeout(()=>setConfetti(false), 2200);
      }
      setHistory(h=>[{preview:URL.createObjectURL(file),result:data.prediction},...h].slice(0,5));
    } catch {
      setError('Cannot reach the prediction server. Make sure the backend is running.');
    } finally { setLoading(false); }
  }, []);

  const onDragEnter = e => { e.preventDefault(); setDrag(true); };
  const onDragOver  = e => { e.preventDefault(); };
  const onDragLeave = e => { e.preventDefault(); setDrag(false); setDragPreview(null); };
  const onDrop = e => {
    e.preventDefault(); setDrag(false); setDragPreview(null);
    if (e.dataTransfer.files?.[0]) processFile(e.dataTransfer.files[0]);
  };

  const copyConf = () => {
    navigator.clipboard.writeText(`${result.confidence}%`);
    setCopied(true); setTimeout(()=>setCopied(false), 1600);
  };
  const shareResult = async () => {
    const text = `Face Mask Detection: ${result.label==='with_mask'?'😷 Mask Detected':'🚫 No Mask'} — ${result.confidence}% confidence. Powered by MaskAI`;
    if (navigator.share) { try { await navigator.share({title:'MaskAI Result',text}); } catch {} }
    else { navigator.clipboard.writeText(text); setCopied(true); setTimeout(()=>setCopied(false),1600); }
  };
  const reset = () => {
    setPreview(null); setResult(null); setError(null); setElapsed(null); setConfetti(false);
    if (inputRef.current) inputRef.current.value = '';
    clearTimeout(timerRef.current);
  };

  return (
    <div className="detect-page">
      {/* Left */}
      <div className="detect-left">
        <div className="detect-left-header">
          <h2>Face Mask Detector</h2>
          <p>Upload an image to analyze mask presence</p>
        </div>

        <div className="detect-upload-area">
          {!preview ? (
            <div className={`upload-zone ${drag?'drag-over':''}`}
              onDragEnter={onDragEnter} onDragLeave={onDragLeave}
              onDragOver={onDragOver} onDrop={onDrop}
              onClick={()=>inputRef.current?.click()}>
              <input ref={inputRef} type="file" accept="image/*" className="file-input-hidden"
                onChange={e=>e.target.files?.[0]&&processFile(e.target.files[0])}/>
              {drag && dragPreview ? (
                <div className="drag-live-preview">
                  <img src={dragPreview} alt=""/>
                  <div className="drag-live-label">Release to analyze</div>
                </div>
              ) : (
                <>
                  <div className={`upload-icon-wrap ${!drag?'breathing':''}`}>
                    <Icon d={I.upload} size={28}/>
                  </div>
                  <div className="upload-title">{drag?'Release to analyze':'Drop your image here'}</div>
                  <div className="upload-hint">or click to browse · Ctrl+V to paste</div>
                  <div className="upload-formats">
                    {['PNG','JPG','WEBP','BMP'].map(f=><span className="fmt-tag" key={f}>{f}</span>)}
                  </div>
                  <div className="paste-hint-inline">
                    <kbd>Ctrl+V</kbd> paste from clipboard
                  </div>
                </>
              )}
            </div>
          ) : (
            <div className="preview-frame">
              <div className="img-frame">
                <img src={preview} alt="Preview" className={`img-preview ${loading?'scanning':''}`}/>
                {loading && (
                  <>
                    <div className="scan-laser"/>
                    <div className="scan-grid"/>
                    <div className="loading-overlay">
                      <div className="ai-ring"/>
                      <div className="loading-label">Analyzing…</div>
                    </div>
                  </>
                )}
              </div>
              <button className="btn-change-img" onClick={reset}>
                <Icon d={I.refresh} size={14}/> Change image
              </button>
            </div>
          )}
        </div>

        {error && <div className="error-toast"><Icon d={I.error} size={14}/>{error}</div>}
        <HistoryStrip history={history} onSelect={item=>{setPreview(item.preview);setResult(item.result);setError(null);setElapsed(null);}}/>
      </div>

      {/* Right */}
      <div className="detect-right">
        {!result && !loading && (
          <div className="results-empty">
            <div className="results-empty-icon">🔍</div>
            <h3>No image analyzed yet</h3>
            <p>Upload an image on the left to see detection results here.</p>
            <div className="results-tips">
              {[
                {icon:'📋', tip:'Ctrl+V to paste from clipboard'},
                {icon:'🖱️', tip:'Drag & drop any image'},
                {icon:'📁', tip:'Click to browse files'},
              ].map(({icon,tip})=>(
                <div className="tip-row" key={tip}><span>{icon}</span>{tip}</div>
              ))}
            </div>
          </div>
        )}

        {loading && (
          <div className="results-loading">
            <div className="ai-ring-lg"/>
            <div className="results-loading-text">Analyzing image…</div>
            <div className="results-loading-sub">Running through the CNN model</div>
          </div>
        )}

        {result && (
          <div className="results-panel" style={{position:'relative'}}>
            <Confetti active={confetti}/>

            {elapsed && (
              <div className="elapsed-badge">
                <Icon d={I.clock} size={11}/>
                {elapsed<1000?`${elapsed}ms`:`${(elapsed/1000).toFixed(1)}s`}
              </div>
            )}

            <div className={`verdict-block ${isSuccess?'success':'danger'}`}>
              <div className="verdict-icon">{isSuccess?'😷':'🚫'}</div>
              <div className="verdict-text">
                <div className="verdict-title">{isSuccess?'Mask Detected':'No Mask Detected'}</div>
                <div className="verdict-sub">{isSuccess?'Face covering is present':'No face covering found'}</div>
              </div>
              <button className={`conf-pill ${isSuccess?'success':'danger'} ${copied?'copied':''}`}
                onClick={copyConf} title="Click to copy">
                {copied?'Copied!': `${displayConf}%`}
              </button>
            </div>

            <div className="prob-section">
              <div className="prob-section-label">Confidence Breakdown</div>
              {Object.entries(result.probabilities).map(([cls,pct])=>(
                <div className="prob-row" key={cls}>
                  <div className="prob-meta">
                    <span>{cls==='with_mask'?'😷 With Mask':'🚫 Without Mask'}</span>
                    <span className="prob-pct">{pct}%</span>
                  </div>
                  <div className="prob-track">
                    <div className={`prob-fill ${cls==='with_mask'?'with-mask':'without-mask'}`}
                      style={{width:`${pct}%`}}/>
                  </div>
                </div>
              ))}
            </div>

            <div className="result-actions">
              <button className="btn-action btn-share" onClick={shareResult}>
                <Icon d={I.share} size={14}/> Share
              </button>
              <button className="btn-action btn-copy-text" onClick={copyConf}>
                <Icon d={I.copy} size={14}/> {copied?'Copied!':'Copy Score'}
              </button>
              <button className="btn-action btn-new" onClick={reset}>
                <Icon d={I.refresh} size={14}/> New Image
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

/* ═══════════════════════════════════════
   MODEL INFO — Subcomponents
   ═══════════════════════════════════════ */

/* Donut chart */
const DonutChart = () => {
  const r = 50, cx = 65, cy = 65;
  const circ = 2 * Math.PI * r;
  const withMask = 554, withoutMask = 299, total = 853;
  const pctWith = withMask / total;
  const dashWith = circ * pctWith;
  const dashWithout = circ * (1 - pctWith);
  return (
    <div className="donut-wrap">
      <svg viewBox="0 0 130 130" className="donut-svg">
        <circle cx={cx} cy={cy} r={r} fill="none" stroke="#FEE2E2" strokeWidth="14"
          strokeDasharray={`${dashWithout} ${circ}`}
          strokeDashoffset={-dashWith}
          strokeLinecap="round" style={{transform:'rotate(-90deg)',transformOrigin:`${cx}px ${cy}px`}}/>
        <circle cx={cx} cy={cy} r={r} fill="none" stroke="var(--success)" strokeWidth="14"
          strokeDasharray={`${dashWith} ${circ}`}
          strokeLinecap="round" style={{transform:'rotate(-90deg)',transformOrigin:`${cx}px ${cy}px`}}/>
        <text x={cx} y={cy-6} textAnchor="middle" fontSize="15" fontWeight="800" fill="var(--text-1)" fontFamily="'JetBrains Mono',monospace">853</text>
        <text x={cx} y={cy+9} textAnchor="middle" fontSize="8" fontWeight="600" fill="var(--text-4)" fontFamily="'JetBrains Mono',monospace" letterSpacing="0.08em">TOTAL</text>
      </svg>
      <div className="donut-legend">
        <div className="donut-leg-item">
          <span className="donut-leg-dot" style={{background:'var(--success)'}}/>
          <span className="donut-leg-label">With Mask</span>
          <span className="donut-leg-val">554 <em>65%</em></span>
        </div>
        <div className="donut-leg-item">
          <span className="donut-leg-dot" style={{background:'#FCA5A5'}}/>
          <span className="donut-leg-label">Without Mask</span>
          <span className="donut-leg-val">299 <em>35%</em></span>
        </div>
      </div>
    </div>
  );
};

/* Training Curves — SVG line chart with proper axes */
const TrainingCurves = () => {
  const epochs    = [1,2,3,4,5,6,7,8,9,10];
  const trainAcc  = [0.61,0.70,0.74,0.77,0.79,0.81,0.82,0.83,0.84,0.85];
  const valAcc    = [0.58,0.66,0.71,0.74,0.76,0.78,0.79,0.80,0.81,0.81];
  const trainLoss = [0.68,0.55,0.48,0.43,0.39,0.36,0.34,0.32,0.31,0.30];
  const valLoss   = [0.72,0.60,0.52,0.47,0.44,0.42,0.41,0.40,0.39,0.40];

  const W = 340, H = 150, padL = 36, padR = 12, padT = 12, padB = 28;
  const iW = W-padL-padR, iH = H-padT-padB;
  const toX = i => padL + (i/(epochs.length-1))*iW;
  const toY = (v,min,max) => padT + iH - ((v-min)/(max-min))*iH;
  const line = (data,min,max) =>
    data.map((v,i)=>`${i===0?'M':'L'}${toX(i).toFixed(1)},${toY(v,min,max).toFixed(1)}`).join(' ');

  const Chart = ({title,d1,d2,l1,l2,c1,c2,min,max,yFmt}) => (
    <div className="chart-block">
      <div className="chart-title">{title}</div>
      <svg viewBox={`0 0 ${W} ${H}`} className="chart-svg">
        {/* Grid lines */}
        {[0,.25,.5,.75,1].map(t=>{
          const y = padT + iH*(1-t);
          return <line key={t} x1={padL} y1={y} x2={W-padR} y2={y} stroke="rgba(0,0,0,.05)" strokeWidth="1"/>;
        })}
        {/* X-axis labels */}
        {epochs.map((e,i)=>(
          <text key={e} x={toX(i)} y={H-8} textAnchor="middle" fontSize="8" fill="var(--text-4)" fontFamily="'JetBrains Mono',monospace">{e}</text>
        ))}
        {/* Y-axis labels */}
        {[min,(min+max)/2,max].map((v,i)=>(
          <text key={i} x={padL-5} y={toY(v,min,max)+3} textAnchor="end" fontSize="8" fill="var(--text-4)" fontFamily="'JetBrains Mono',monospace">{yFmt(v)}</text>
        ))}
        {/* X-axis title */}
        <text x={(padL+W-padR)/2} y={H-0} textAnchor="middle" fontSize="7" fill="var(--text-4)" fontFamily="'JetBrains Mono',monospace" letterSpacing="0.05em">EPOCH</text>
        {/* Area fills */}
        <path d={`${line(d1,min,max)} L${toX(d1.length-1)},${padT+iH} L${padL},${padT+iH} Z`}
          fill={c1} fillOpacity=".08"/>
        {/* Lines */}
        <path d={line(d1,min,max)} fill="none" stroke={c1} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
        <path d={line(d2,min,max)} fill="none" stroke={c2} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="4 3"/>
        {/* End dots */}
        <circle cx={toX(9)} cy={toY(d1[9],min,max)} r="3.5" fill={c1} stroke="white" strokeWidth="1.5"/>
        <circle cx={toX(9)} cy={toY(d2[9],min,max)} r="3.5" fill={c2} stroke="white" strokeWidth="1.5"/>
      </svg>
      <div className="chart-legend">
        <span className="chart-leg" style={{'--lc':c1}}>— {l1}</span>
        <span className="chart-leg chart-leg-dash" style={{'--lc':c2}}>--- {l2}</span>
      </div>
    </div>
  );

  return (
    <div className="curves-grid">
      <Chart title="ACCURACY" d1={trainAcc} d2={valAcc} l1="Train" l2="Val"
        c1="var(--accent)" c2="#64748B" min={0.55} max={0.88} yFmt={v=>`${Math.round(v*100)}%`}/>
      <Chart title="LOSS" d1={trainLoss} d2={valLoss} l1="Train" l2="Val"
        c1="var(--danger)" c2="#D97706" min={0.28} max={0.75} yFmt={v=>v.toFixed(2)}/>
    </div>
  );
};

/* Confusion Matrix — Heatmap style */
const ConfusionMatrix = () => {
  const cells = [
    { label:'True Positive',  val:112, sub:'Mask → Mask',       bg:'rgba(5,150,105,0.12)', text:'var(--success)' },
    { label:'False Positive', val:21,  sub:'No Mask → Mask',    bg:'rgba(185,28,28,0.06)', text:'var(--danger)'  },
    { label:'False Negative', val:12,  sub:'Mask → No Mask',    bg:'rgba(185,28,28,0.06)', text:'var(--danger)'  },
    { label:'True Negative',  val:26,  sub:'No Mask → No Mask', bg:'rgba(5,150,105,0.08)', text:'var(--success)' },
  ];
  // Heatmap: higher values = more opaque
  const maxVal = 112;
  return (
    <div className="cm-wrap">
      <div className="cm-axis-label cm-axis-top">Predicted</div>
      <div className="cm-axis-label cm-axis-left">Actual</div>
      <div className="cm-header-row">
        <div className="cm-corner"/>
        <div className="cm-col-head">With Mask</div>
        <div className="cm-col-head">Without Mask</div>
      </div>
      <div className="cm-body">
        <div className="cm-row-labels">
          <div className="cm-row-head">With Mask</div>
          <div className="cm-row-head">Without</div>
        </div>
        <div className="cm-grid">
          {cells.map(({label,val,sub,text},idx)=>{
            const intensity = val / maxVal;
            const isCorrect = idx === 0 || idx === 3;
            const heatBg = isCorrect
              ? `rgba(5,150,105,${0.04 + intensity * 0.18})`
              : `rgba(185,28,28,${0.03 + intensity * 0.12})`;
            return (
              <div className="cm-cell" key={label} style={{background: heatBg}}>
                <div className="cm-cell-val" style={{color:text}}>{val}</div>
                <div className="cm-cell-label">{label}</div>
                <div className="cm-cell-sub">{sub}</div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

/* Per-class Metrics */
const ClassMetrics = () => {
  const metrics = [
    {cls:'With Mask',    icon:'😷', color:'var(--success)', precision:84, recall:90, f1:87},
    {cls:'Without Mask', icon:'🚫', color:'var(--danger)',  precision:55, recall:43, f1:48},
  ];
  return (
    <div className="metrics-wrap">
      {metrics.map(({cls,icon,color,precision,recall,f1})=>(
        <div className="metric-card" key={cls}>
          <div className="metric-card-header">
            <span className="metric-icon">{icon}</span>
            <span className="metric-cls">{cls}</span>
          </div>
          {[
            {label:'Precision', val:precision, tip:'Of all predicted as this class, how many were correct'},
            {label:'Recall',    val:recall,    tip:'Of all actual this class, how many were found'},
            {label:'F1 Score',  val:f1,        tip:'Harmonic mean of Precision and Recall'},
          ].map(({label,val,tip})=>(
            <div className="metric-row" key={label}>
              <div className="metric-row-top">
                <span className="metric-label" title={tip}>{label}</span>
                <span className="metric-val" style={{color}}>{val}%</span>
              </div>
              <div className="metric-track">
                <div className="metric-fill" style={{width:`${val}%`, background:color}}/>
              </div>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
};

/* ── CNN Architecture Diagram — Visual flow ── */
const ArchitectureDiagram = () => {
  const [hovered, setHovered] = useState(null);

  const layers = [
    { id:'input',  type:'input',  label:'Input',          dim:'3 × 128 × 128', desc:'RGB image resized to 128×128 pixels, normalized with ImageNet statistics', color:'#64748B' },
    { id:'conv1',  type:'conv',   label:'Conv2d',         dim:'32 × 63 × 63',  desc:'32 filters, 3×3 kernel, stride 1 → ReLU → MaxPool2d(2)', color:'#3B82F6' },
    { id:'conv2',  type:'conv',   label:'Conv2d',         dim:'64 × 30 × 30',  desc:'64 filters, 3×3 kernel, stride 1 → ReLU → MaxPool2d(2)', color:'#2563EB' },
    { id:'conv3',  type:'conv',   label:'Conv2d',         dim:'128 × 14 × 14', desc:'128 filters, 3×3 kernel, stride 1 → ReLU → MaxPool2d(2)', color:'#1D4ED8' },
    { id:'flat',   type:'op',     label:'Flatten',        dim:'25,088',         desc:'Reshape 128×14×14 feature map into a 1D vector of 25,088 values', color:'#8B5CF6' },
    { id:'fc1',    type:'fc',     label:'Dense',          dim:'128',            desc:'Fully connected layer: 25,088 → 128 neurons with ReLU activation', color:'#7C3AED' },
    { id:'fc2',    type:'fc',     label:'Dense',          dim:'2',              desc:'Output layer: 128 → 2 logits (with_mask, without_mask)', color:'#6D28D9' },
    { id:'output', type:'output', label:'Softmax',        dim:'2 classes',      desc:'Probability distribution: P(with_mask) + P(without_mask) = 1', color:'#059669' },
  ];

  const typeLabels = { input:'INPUT', conv:'CONV BLOCK', op:'RESHAPE', fc:'FULLY CONNECTED', output:'OUTPUT' };

  return (
    <div className="arch-diagram">
      {/* Flow diagram */}
      <div className="arch-flow">
        {layers.map((layer, i) => (
          <div key={layer.id} className="arch-flow-item">
            <div
              className={`arch-block ${hovered === layer.id ? 'arch-block-active' : ''}`}
              onMouseEnter={() => setHovered(layer.id)}
              onMouseLeave={() => setHovered(null)}
              style={{ '--block-color': layer.color }}
            >
              <div className="arch-block-type">{typeLabels[layer.type]}</div>
              <div className="arch-block-label">{layer.label}</div>
              <div className="arch-block-dim">{layer.dim}</div>

              {/* Activation badges */}
              {layer.type === 'conv' && (
                <div className="arch-badges">
                  <span className="arch-badge arch-badge-relu">ReLU</span>
                  <span className="arch-badge arch-badge-pool">Pool</span>
                </div>
              )}
              {layer.id === 'fc1' && (
                <div className="arch-badges">
                  <span className="arch-badge arch-badge-relu">ReLU</span>
                </div>
              )}
            </div>

            {/* Arrow */}
            {i < layers.length - 1 && (
              <div className="arch-arrow">
                <svg width="24" height="12" viewBox="0 0 24 12">
                  <path d="M0 6h20M16 1l5 5-5 5" fill="none" stroke="var(--text-5)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Tooltip / description */}
      <div className="arch-tooltip">
        {hovered ? (
          <>
            <div className="arch-tooltip-dot" style={{ background: layers.find(l=>l.id===hovered)?.color }} />
            <span className="arch-tooltip-text">
              <strong>{layers.find(l=>l.id===hovered)?.label}</strong> — {layers.find(l=>l.id===hovered)?.desc}
            </span>
          </>
        ) : (
          <span className="arch-tooltip-hint">Hover over a layer to see details</span>
        )}
      </div>

      {/* Dimension flow summary */}
      <div className="arch-dim-flow">
        <span>3×128×128</span>
        <span className="arch-dim-arrow">→</span>
        <span>32×63×63</span>
        <span className="arch-dim-arrow">→</span>
        <span>64×30×30</span>
        <span className="arch-dim-arrow">→</span>
        <span>128×14×14</span>
        <span className="arch-dim-arrow">→</span>
        <span>25,088</span>
        <span className="arch-dim-arrow">→</span>
        <span>128</span>
        <span className="arch-dim-arrow">→</span>
        <span>2</span>
      </div>
    </div>
  );
};

/* ═══════════════════════════════════════
   MODEL INFO PAGE
   ═══════════════════════════════════════ */
const ModelPage = () => (
  <div className="model-page">
    <div className="model-page-header">
      <div className="section-eyebrow">Technical Details</div>
      <h1 className="model-page-title">Model Information</h1>
      <p className="model-page-sub">Deep dive into the custom CNN model powering MaskAI</p>
    </div>

    {/* Accuracy hero */}
    <div className="model-acc-hero">
      <div className="model-acc-hero-glow"/>
      <div className="acc-hero-left">
        <div className="acc-ring-wrap">
          <svg className="acc-ring-svg" viewBox="0 0 100 100">
            <circle className="acc-ring-bg" cx="50" cy="50" r="42"/>
            <circle className="acc-ring-fill" cx="50" cy="50" r="42"/>
          </svg>
          <div className="acc-center-text">
            <span className="acc-pct">81%</span>
            <span className="acc-label">Accuracy</span>
          </div>
        </div>
        <div className="acc-hero-text">
          <h2>81% Validation Accuracy</h2>
          <p>Achieved on a held-out validation set of 171 images, split 80/20 from 853 annotated face images. Custom CNN trained from scratch.</p>
        </div>
      </div>
      <div className="acc-hero-stats">
        {[
          {val:'853',   label:'Total images'},
          {val:'682',   label:'Training set'},
          {val:'171',   label:'Validation set'},
          {val:'10',    label:'Epochs trained'},
          {val:'25K',   label:'Parameters'},
          {val:'13 MB', label:'Model size'},
        ].map(({val,label})=>(
          <div className="acc-stat" key={label}>
            <div className="acc-stat-val">{val}</div>
            <div className="acc-stat-lbl">{label}</div>
          </div>
        ))}
      </div>
    </div>

    {/* Architecture Diagram — full width */}
    <div className="model-glass-card" style={{marginBottom:'var(--sp-6)'}}>
      <div className="model-card-header">
        <div className="model-card-icon">📐</div>
        <div>
          <h3 className="model-section-title" style={{marginBottom:2}}>CNN Architecture</h3>
          <p className="model-card-sub">Layer-by-layer flow of the MaskDetector network</p>
        </div>
      </div>
      <ArchitectureDiagram/>
    </div>

    {/* Row 1: Curves + Donut */}
    <div className="model-row-2col">
      <div className="model-glass-card">
        <div className="model-card-header">
          <div className="model-card-icon">📈</div>
          <div>
            <h3 className="model-section-title" style={{marginBottom:2}}>Training Curves</h3>
            <p className="model-card-sub">Accuracy & loss over 10 epochs</p>
          </div>
        </div>
        <TrainingCurves/>
        <div className="curves-note">Epoch axis (1–10) · Solid = Train · Dashed = Validation</div>
      </div>

      <div className="model-glass-card">
        <div className="model-card-header">
          <div className="model-card-icon">🍩</div>
          <div>
            <h3 className="model-section-title" style={{marginBottom:2}}>Dataset Distribution</h3>
            <p className="model-card-sub">Class balance across 853 images</p>
          </div>
        </div>
        <DonutChart/>
        <div className="curves-note">Imbalanced dataset — 65% with mask, 35% without</div>
      </div>
    </div>

    {/* Row 2: Confusion Matrix + Metrics */}
    <div className="model-row-2col">
      <div className="model-glass-card">
        <div className="model-card-header">
          <div className="model-card-icon">🔢</div>
          <div>
            <h3 className="model-section-title" style={{marginBottom:2}}>Confusion Matrix</h3>
            <p className="model-card-sub">Validation set · 171 images</p>
          </div>
        </div>
        <ConfusionMatrix/>
      </div>

      <div className="model-glass-card">
        <div className="model-card-header">
          <div className="model-card-icon">📊</div>
          <div>
            <h3 className="model-section-title" style={{marginBottom:2}}>Precision · Recall · F1</h3>
            <p className="model-card-sub">Per-class performance breakdown</p>
          </div>
        </div>
        <ClassMetrics/>
        <div className="curves-note">Lower without-mask scores reflect class imbalance (35% of data)</div>
      </div>
    </div>

    {/* Row 3: Specs only — full width */}
    <div className="model-glass-card">
      <div className="model-card-header">
        <div className="model-card-icon">⚙️</div>
        <div>
          <h3 className="model-section-title" style={{marginBottom:2}}>Technical Specifications</h3>
          <p className="model-card-sub">Architecture & training config</p>
        </div>
      </div>
      <div className="specs-grid specs-grid-4">
        {[
          {icon:'🧠', label:'Architecture',  value:'Custom CNN',          sub:'3 Conv blocks + 2 FC layers'},
          {icon:'📦', label:'Framework',      value:'PyTorch',             sub:'Python 3.10+'},
          {icon:'📐', label:'Input Size',     value:'128 × 128 px',       sub:'RGB normalized'},
          {icon:'🎯', label:'Loss Function',  value:'CrossEntropy',       sub:'Adam optimizer'},
          {icon:'🔁', label:'Epochs',         value:'10 epochs',          sub:'Trained from scratch'},
          {icon:'⚡', label:'Inference',      value:'< 200ms',            sub:'FastAPI + Uvicorn'},
          {icon:'💾', label:'Model Size',     value:'13 MB',              sub:'.pth format'},
          {icon:'🔢', label:'Conv Filters',   value:'32 → 64 → 128',     sub:'3×3 kernel + MaxPool2d'},
        ].map(({icon,label,value,sub})=>(
          <div className="spec-tile" key={label}>
            <span className="spec-icon">{icon}</span>
            <div className="spec-label">{label}</div>
            <div className="spec-value">{value}</div>
            <div className="spec-sub">{sub}</div>
          </div>
        ))}
      </div>
    </div>
  </div>
);

/* ═══════════════════════════════════════
   ROOT
   ═══════════════════════════════════════ */
export default function App() {
  const [page, setPage] = useState('landing');
  return (
    <>
      <MeshBg/>
      <div className="app-shell">
        <Navbar page={page} setPage={setPage}/>
        <main className="main-content">
          {page==='landing' && <LandingPage onDetect={()=>setPage('detect')}/>}
          {page==='detect'  && <DetectPage/>}
          {page==='model'   && <ModelPage/>}
        </main>
      </div>
    </>
  );
}
