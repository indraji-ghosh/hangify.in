import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  ClipboardCopy,
  ImagePlus,
  Rocket,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { api } from '../../api.js';
import { StatusBadge } from '../components/AdminUI.jsx';

export default function PipelinePage({
  products,
  jobs = [],
  onPublishDrafts,
  onDeleteProduct,
  onNotify,
}) {
  const [selected, setSelected] = useState([]);
  const [expandedJob, setExpandedJob] = useState(jobs[0]?.id || null);
  const [inbox, setInbox] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [activeThumbs, setActiveThumbs] = useState({});

  const drafts = products.filter((p) => (p.status || 'Published') === 'Draft');

  const loadInbox = () => {
    api.listInboxPosters().then((r) => setInbox(r.data || [])).catch(() => {});
  };

  useEffect(() => {
    loadInbox();
  }, []);

  const handleUploadPoster = async (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setUploading(true);
    try {
      for (const file of files) {
        const base64Data = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result);
          reader.onerror = reject;
          reader.readAsDataURL(file);
        });
        await api.uploadInboxPoster(file.name, base64Data);
      }
      loadInbox();
      onNotify(`Uploaded ${files.length} poster(s) to poster_inbox!`);
    } catch (err) {
      onNotify(`Upload failed: ${err.message}`);
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const toggleSelect = (id) => {
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const activePrompt = inbox.length
    ? `Run automation/hangify_pipeline.py with poster_paths=${JSON.stringify(inbox.map((i) => i.path))}.`
    : 'Run automation/hangify_pipeline.py with poster_paths=["automation/poster_inbox/my-poster.png"].';

  const copyPrompt = async (prompt) => {
    try {
      await navigator.clipboard.writeText(prompt);
      onNotify('Process Uploaded Poster prompt copied!');
    } catch {
      onNotify('Copy failed — select text manually');
    }
  };

  return (
    <div className="dash-content">
      {/* Process Uploaded Poster Flow */}
      <section className="dash-panel" style={{ background: 'linear-gradient(135deg, #fff9e5 0%, #fcebd0 100%)' }}>
        <div className="dash-panel-head" style={{ marginBottom: 8 }}>
          <div>
            <h2 style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
              <Sparkles size={18} /> Process Uploaded Poster
            </h2>
            <p>
              Upload your poster below to turn it into a framed A4 product saved strictly as <strong>Draft</strong> until you approve it.
            </p>
          </div>
          <span className="save-pill">{drafts.length} awaiting approval</span>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, fontSize: 11, fontWeight: 800 }}>
          {[
            '1. Upload Poster',
            '2. Poster Analysis',
            '3. Match or Create Category (+ Thumbnail)',
            '4. 1 Random Black Frame Mockup',
            '5. Quality Check',
            '6. SEO & Details',
            '7. Save Product Folder',
            '8. Upload as DRAFT',
            '9. Your Approval → Publish',
          ].map((step) => (
            <span key={step} className="adm-mini-chip" style={{ background: '#fff', borderColor: '#161616' }}>
              {step}
            </span>
          ))}
        </div>
      </section>

      {/* Poster Upload Box */}
      <section className="dash-panel">
        <div className="dash-panel-head">
          <div>
            <h2>Upload Poster to Inbox ({inbox.length})</h2>
            <p>Saved straight to <code>automation/poster_inbox/</code> for the Antigravity pipeline</p>
          </div>
          <label className="btn-comic" style={{ cursor: 'pointer', padding: '9px 16px', fontSize: 12 }}>
            <ImagePlus size={15} />
            {uploading ? 'Uploading...' : 'Upload Poster'}
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              multiple
              hidden
              disabled={uploading}
              onChange={handleUploadPoster}
            />
          </label>
        </div>

        {inbox.length > 0 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
            {inbox.map((f) => (
              <span key={f.filename} className="adm-mini-chip" style={{ background: '#fff', borderColor: '#161616' }}>
                {f.filename} ({Math.round(f.size / 1024)} KB)
              </span>
            ))}
          </div>
        )}

        <div className="adm-note-item" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap', marginBottom: 0 }}>
          <div style={{ minWidth: 0, flex: 1 }}>
            <strong style={{ fontSize: 12.5 }}>Ready-to-Run Antigravity Prompt</strong>
            <div style={{ fontSize: 11.5, fontFamily: 'monospace', color: '#4c473f', wordBreak: 'break-word' }}>
              {activePrompt}
            </div>
          </div>
          <button type="button" className="btn-ghost-dark" onClick={() => copyPrompt(activePrompt)}>
            <ClipboardCopy size={13} /> Copy Prompt
          </button>
        </div>
      </section>

      {/* Pending Draft Approvals */}
      <section className="dash-panel">
        <div className="dash-panel-head">
          <div>
            <h2>Drafts Awaiting Approval ({drafts.length})</h2>
            <p>Review generated A4 mockups, SEO &amp; pricing before publishing live</p>
          </div>
          {selected.length > 0 && (
            <button
              type="button"
              className="btn-comic"
              onClick={async () => {
                await onPublishDrafts(selected);
                setSelected([]);
              }}
            >
              <Rocket size={14} /> Approve &amp; Publish ({selected.length})
            </button>
          )}
        </div>

        {drafts.length === 0 ? (
          <p style={{ margin: 0, fontSize: 13, color: '#5a554c', fontWeight: 600 }}>
            No pending Drafts right now. Upload a poster above and run the pipeline to create Drafts!
          </p>
        ) : (
          <div className="adm-grid-3">
            {drafts.map((d) => {
              const checked = selected.includes(d.id);
              const galleryUrls = Array.isArray(d.gallery) && d.gallery.length
                ? d.gallery.map((g) => (typeof g === 'string' ? g : g?.url)).filter(Boolean)
                : [d.image].filter(Boolean);
              const activeIdx = activeThumbs[d.id] || 0;
              const activeUrl = galleryUrls[activeIdx] || d.image;
              return (
                <article
                  key={d.id}
                  style={{
                    background: '#fbf7ef',
                    border: checked ? '2.5px solid #111111' : '1.5px solid #dfd7c7',
                    borderRadius: 16,
                    overflow: 'hidden',
                    display: 'flex',
                    flexDirection: 'column',
                  }}
                >
                  <div style={{ position: 'relative', aspectRatio: '4 / 3', background: '#ece8e0' }}>
                    <img src={activeUrl} alt={d.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    <label
                      style={{
                        position: 'absolute',
                        top: 8,
                        left: 8,
                        background: '#fff',
                        border: '1.5px solid #161616',
                        borderRadius: 8,
                        padding: '3px 7px',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 5,
                        fontSize: 11,
                        fontWeight: 800,
                        cursor: 'pointer',
                      }}
                    >
                      <input type="checkbox" checked={checked} onChange={() => toggleSelect(d.id)} />
                      Select
                    </label>
                    <div style={{ position: 'absolute', top: 8, right: 8 }}>
                      <StatusBadge value="Draft" />
                    </div>
                  </div>
                  {galleryUrls.length > 1 && (
                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: `repeat(${Math.min(galleryUrls.length, 4)}, minmax(0, 1fr))`,
                        gap: 6,
                        padding: '8px 12px 0',
                      }}
                    >
                      {galleryUrls.map((url, idx) => (
                        <button
                          key={`${d.id}-thumb-${idx}`}
                          type="button"
                          onClick={() => setActiveThumbs((prev) => ({ ...prev, [d.id]: idx }))}
                          title={`Preview mockup ${idx + 1}`}
                          style={{
                            padding: 0,
                            border: idx === activeIdx ? '2px solid #111111' : '1px solid #d5ccb9',
                            borderRadius: 6,
                            overflow: 'hidden',
                            aspectRatio: '1 / 1',
                            background: '#ece8e0',
                            cursor: 'pointer',
                          }}
                        >
                          <img src={url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                        </button>
                      ))}
                    </div>
                  )}
                  <div style={{ padding: 12, display: 'flex', flexDirection: 'column', gap: 6, flex: 1 }}>
                    <strong style={{ fontSize: 13.5 }}>{d.title}</strong>
                    <span style={{ fontSize: 11.5, color: '#5a554c', fontWeight: 600 }}>
                      {d.category} · ₹{d.price} (MRP ₹{d.mrp}) · {galleryUrls.length} mockups
                    </span>
                    <p style={{ margin: 0, fontSize: 11.5, color: '#4c473f', lineHeight: 1.4 }}>
                      {d.shortDescription || d.seoDescription || d.description?.slice(0, 90)}
                    </p>
                    <div style={{ display: 'flex', gap: 6, marginTop: 'auto', paddingTop: 6 }}>
                      <button
                        type="button"
                        className="btn-comic"
                        style={{ flex: 1, padding: '8px 10px', fontSize: 11 }}
                        onClick={() => onPublishDrafts([d.id])}
                      >
                        <CheckCircle2 size={13} /> Approve &amp; Publish
                      </button>
                      <button
                        type="button"
                        className="icon-btn"
                        style={{ width: 34, height: 34, color: '#b91c1c' }}
                        onClick={() => onDeleteProduct(d.id)}
                        aria-label={`Reject ${d.title}`}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Pipeline Job Logs */}
      <section className="dash-panel">
        <div className="dash-panel-head">
          <div>
            <h2>Poster Processing Logs ({jobs.length})</h2>
            <p>Every analysis, mockup batch, QC check, and Draft upload logged in MongoDB</p>
          </div>
        </div>
        {jobs.length === 0 ? (
          <p style={{ margin: 0, fontSize: 13, color: '#5a554c' }}>No poster processing jobs run yet.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {jobs.map((job) => {
              const isOpen = expandedJob === job.id;
              return (
                <div key={job.id} className="adm-note-item" style={{ marginBottom: 0 }}>
                  <button
                    type="button"
                    style={{
                      width: '100%',
                      background: 'none',
                      border: 'none',
                      padding: 0,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 10,
                      textAlign: 'left',
                    }}
                    onClick={() => setExpandedJob(isOpen ? null : job.id)}
                  >
                    <div>
                      <strong style={{ fontSize: 13 }}>{job.id} · {job.quantity} poster(s)</strong>
                      <div style={{ fontSize: 11, color: '#5a554c' }}>{job.createdAt}</div>
                    </div>
                    <StatusBadge value={job.status} />
                  </button>
                  {isOpen && (
                    <div style={{ marginTop: 10, paddingTop: 8, borderTop: '1px dashed #d5ccb9', display: 'flex', flexDirection: 'column', gap: 4 }}>
                      {(job.logs || []).map((lg, i) => (
                        <div key={i} style={{ fontSize: 11.5, fontFamily: 'monospace' }}>
                          <strong>[{lg.agent}]</strong> {lg.message}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
