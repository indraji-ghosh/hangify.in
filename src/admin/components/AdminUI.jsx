import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Download,
  FileSpreadsheet,
  FileText,
  Printer,
  X,
} from 'lucide-react';
import { downloadCSV, downloadExcel, printTableReport } from '../exportUtils.js';

export function StatusBadge({ value }) {
  const slug = String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-');
  return <span className={`adm-badge adm-st-${slug}`}>{value}</span>;
}

export function ConfirmDialog({ title, message, confirmLabel = 'Confirm', danger = true, onConfirm, onCancel }) {
  return (
    <div className="backdrop" role="dialog" aria-modal="true" onClick={(e) => e.target === e.currentTarget && onCancel()}>
      <div className="modal-card" style={{ maxWidth: 430 }}>
        <div className="modal-header">
          <h2 style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <AlertTriangle size={20} color={danger ? '#b91c1c' : '#b45309'} />
            {title}
          </h2>
          <button type="button" className="icon-btn" onClick={onCancel} aria-label="Cancel">
            <X size={20} />
          </button>
        </div>
        <div className="modal-body">
          <p style={{ margin: '0 0 18px', fontSize: 13.5, color: '#3f3a32', lineHeight: 1.5 }}>{message}</p>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" className="btn-ghost-dark" onClick={onCancel}>
              Cancel
            </button>
            <button
              type="button"
              className={`btn-comic ${danger ? 'adm-btn-danger' : ''}`}
              onClick={onConfirm}
            >
              {confirmLabel}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function ExportModal({ title, filename, rows, columns, onClose, onDone }) {
  const [selectedKeys, setSelectedKeys] = useState(() => columns.map((c) => c.key));
  const [format, setFormat] = useState('csv');
  const [customName, setCustomName] = useState(`${filename}_${new Date().toISOString().slice(0, 10)}`);

  const toggleKey = (key) => {
    setSelectedKeys((prev) =>
      prev.includes(key) ? (prev.length > 1 ? prev.filter((k) => k !== key) : prev) : [...prev, key]
    );
  };

  const handleExport = () => {
    const activeCols = columns.filter((c) => selectedKeys.includes(c.key));
    const name = customName.trim() || filename;
    if (format === 'csv') downloadCSV(rows, activeCols, name);
    else if (format === 'xls') downloadExcel(rows, activeCols, name);
    else printTableReport(title, rows, activeCols);
    onDone?.(`Exported ${rows.length} rows as ${format.toUpperCase()}`);
    onClose();
  };

  return (
    <div className="backdrop" role="dialog" aria-modal="true" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal-card" style={{ maxWidth: 520 }}>
        <div className="modal-header">
          <h2>EXPORT {title.toUpperCase()}</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close export modal">
            <X size={20} />
          </button>
        </div>
        <div className="modal-body">
          <div style={{ fontSize: 12.5, color: '#5a554c', fontWeight: 600, marginBottom: 12 }}>
            Ready to export <strong>{rows.length}</strong> record{rows.length === 1 ? '' : 's'}. Pick your file format and columns:
          </div>

          <div className="adm-format-row">
            <button
              type="button"
              className={`adm-fmt-btn ${format === 'csv' ? 'active' : ''}`}
              onClick={() => setFormat('csv')}
            >
              <FileText size={16} /> CSV
            </button>
            <button
              type="button"
              className={`adm-fmt-btn ${format === 'xls' ? 'active' : ''}`}
              onClick={() => setFormat('xls')}
            >
              <FileSpreadsheet size={16} /> Excel (.xls)
            </button>
            <button
              type="button"
              className={`adm-fmt-btn ${format === 'pdf' ? 'active' : ''}`}
              onClick={() => setFormat('pdf')}
            >
              <Printer size={16} /> Printable PDF
            </button>
          </div>

          <label className="adm-field" style={{ marginBottom: 12 }}>
            <span>File Name</span>
            <input
              type="text"
              value={customName}
              onChange={(e) => setCustomName(e.target.value)}
            />
          </label>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <span style={{ fontSize: 11, fontWeight: 800, textTransform: 'uppercase' }}>
              Columns ({selectedKeys.length}/{columns.length})
            </span>
            <button
              type="button"
              className="section-link"
              onClick={() => setSelectedKeys(columns.map((c) => c.key))}
            >
              Select All
            </button>
          </div>

          <div className="adm-col-grid">
            {columns.map((c) => (
              <label key={c.key} className="adm-col-check">
                <input
                  type="checkbox"
                  checked={selectedKeys.includes(c.key)}
                  onChange={() => toggleKey(c.key)}
                />
                <span>{c.label}</span>
              </label>
            ))}
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 16 }}>
            <button type="button" className="btn-ghost-dark" onClick={onClose}>
              Cancel
            </button>
            <button type="button" className="btn-comic" onClick={handleExport}>
              <Download size={15} /> Download Export
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function DataTable({
  rows,
  columns,
  rowKey = 'id',
  pageSize = 8,
  selectable = false,
  selectedIds = [],
  onSelectionChange,
  onRowClick,
  emptyMessage = 'No records match your filters.',
  bulkBar,
}) {
  const [page, setPage] = useState(1);
  const [sortKey, setSortKey] = useState(null);
  const [sortDir, setSortDir] = useState('asc');

  const sortedRows = useMemo(() => {
    if (!sortKey) return rows;
    const col = columns.find((c) => c.key === sortKey);
    if (!col) return rows;
    return [...rows].sort((a, b) => {
      const av = col.sortValue ? col.sortValue(a) : a[sortKey];
      const bv = col.sortValue ? col.sortValue(b) : b[sortKey];
      if (typeof av === 'number' && typeof bv === 'number') {
        return sortDir === 'asc' ? av - bv : bv - av;
      }
      return sortDir === 'asc'
        ? String(av ?? '').localeCompare(String(bv ?? ''))
        : String(bv ?? '').localeCompare(String(av ?? ''));
    });
  }, [rows, columns, sortKey, sortDir]);

  const totalPages = Math.max(1, Math.ceil(sortedRows.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedRows = sortedRows.slice((safePage - 1) * pageSize, safePage * pageSize);

  const pageIds = pagedRows.map((r) => r[rowKey]);
  const allOnPageSelected = pageIds.length > 0 && pageIds.every((id) => selectedIds.includes(id));

  const toggleAll = () => {
    if (!onSelectionChange) return;
    if (allOnPageSelected) {
      onSelectionChange(selectedIds.filter((id) => !pageIds.includes(id)));
    } else {
      onSelectionChange([...new Set([...selectedIds, ...pageIds])]);
    }
  };

  const toggleOne = (id) => {
    if (!onSelectionChange) return;
    onSelectionChange(
      selectedIds.includes(id) ? selectedIds.filter((x) => x !== id) : [...selectedIds, id]
    );
  };

  const handleSort = (col) => {
    if (!col.sortable) return;
    if (sortKey === col.key) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    else {
      setSortKey(col.key);
      setSortDir('asc');
    }
  };

  return (
    <div className="adm-table-shell">
      {selectable && selectedIds.length > 0 && bulkBar && (
        <div className="adm-bulk-bar">
          <strong>{selectedIds.length} selected</strong>
          <div className="adm-bulk-actions">{bulkBar}</div>
        </div>
      )}

      <div className="dash-table-wrap">
        <table className="dash-table">
          <thead>
            <tr>
              {selectable && (
                <th style={{ width: 34 }}>
                  <input
                    type="checkbox"
                    checked={allOnPageSelected}
                    onChange={toggleAll}
                    aria-label="Select all on page"
                  />
                </th>
              )}
              {columns.map((c) => (
                <th
                  key={c.key}
                  style={{
                    ...(c.width ? { width: c.width } : {}),
                    ...(c.minWidth ? { minWidth: c.minWidth } : {}),
                  }}
                >
                  {c.sortable ? (
                    <button
                      type="button"
                      className="adm-sort-btn"
                      onClick={() => handleSort(c)}
                    >
                      {c.label}
                      <ArrowUpDown size={11} />
                    </button>
                  ) : (
                    c.label
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {pagedRows.length === 0 ? (
              <tr>
                <td colSpan={columns.length + (selectable ? 1 : 0)} className="adm-empty-cell">
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              pagedRows.map((row) => {
                const id = row[rowKey];
                return (
                  <tr
                    key={id}
                    className={onRowClick ? 'adm-row-click' : ''}
                    onClick={(e) => {
                      if (!onRowClick) return;
                      if (e.target.closest('button, input, select, a')) return;
                      onRowClick(row);
                    }}
                  >
                    {selectable && (
                      <td>
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(id)}
                          onChange={() => toggleOne(id)}
                          aria-label={`Select ${id}`}
                        />
                      </td>
                    )}
                    {columns.map((c) => (
                      <td key={c.key} style={c.minWidth ? { minWidth: c.minWidth } : undefined}>
                        {c.render ? c.render(row) : row[c.key]}
                      </td>
                    ))}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {sortedRows.length > 0 && (
        <div className="adm-pagination">
          <span>
            Showing {(safePage - 1) * pageSize + 1}–{Math.min(safePage * pageSize, sortedRows.length)} of{' '}
            <strong>{sortedRows.length}</strong>
          </span>
          <div className="adm-page-btns">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              aria-label="Previous page"
            >
              <ChevronLeft size={14} />
            </button>
            <span>
              Page {safePage} / {totalPages}
            </span>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              aria-label="Next page"
            >
              <ChevronRight size={14} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export function BarChart({ series, valueKey = 'revenue', formatVal = (v) => `₹${v}` }) {
  const [hovered, setHovered] = useState(null);
  const max = Math.max(1, ...series.map((d) => d[valueKey] || 0));
  return (
    <div className="dash-chart-wrap">
      {series.map((pt, idx) => {
        const val = pt[valueKey] || 0;
        const pct = Math.max(10, Math.round((val / max) * 100));
        const active = hovered === idx;
        return (
          <div
            key={pt.label}
            className="dash-bar-col"
            onMouseEnter={() => setHovered(idx)}
            onMouseLeave={() => setHovered(null)}
          >
            <div className={`dash-bar-tip ${active ? 'show' : ''}`}>
              <strong>{formatVal(val)}</strong>
              {pt.sub && <span>{pt.sub}</span>}
            </div>
            <div className="dash-bar-track">
              <div className={`dash-bar-fill ${active ? 'active' : ''}`} style={{ height: `${pct}%` }} />
            </div>
            <span className="dash-bar-label">{pt.label}</span>
          </div>
        );
      })}
    </div>
  );
}
