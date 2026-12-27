import { useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Upload,
} from 'lucide-react';
import {
  downloadSampleTemplate,
  exportProductsToSpreadsheet,
  parseSpreadsheetForImport,
  type SpreadsheetRowPreview,
} from '../../lib/spreadsheet';
import type {
  CategoryRecord,
  ImportHistoryRecord,
  ProductRecord,
} from '../../types/catalog';

interface SpreadsheetManagerPanelProps {
  products: ProductRecord[];
  categories: CategoryRecord[];
  history: ImportHistoryRecord[];
  onCommitImport: (
    rows: SpreadsheetRowPreview[],
    fileName: string,
  ) => Promise<{ created: number; updated: number; skipped: number; errors: number }>;
}

export function SpreadsheetManagerPanel({
  products,
  categories,
  history,
  onCommitImport,
}: SpreadsheetManagerPanelProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [fileName, setFileName] = useState<string>('');
  const [previewRows, setPreviewRows] = useState<SpreadsheetRowPreview[]>([]);
  const [parseError, setParseError] = useState<string | null>(null);
  const [committing, setCommitting] = useState(false);
  const [resultMsg, setResultMsg] = useState<string | null>(null);

  const handleFileChange = async (file: File | undefined) => {
    if (!file) return;
    setParseError(null);
    setResultMsg(null);
    setFileName(file.name);
    try {
      const parsed = await parseSpreadsheetForImport(file, products, categories);
      setPreviewRows(parsed);
    } catch (err) {
      setParseError(err instanceof Error ? err.message : 'Unable to parse spreadsheet.');
      setPreviewRows([]);
    }
  };

  const validRows = previewRows.filter((r) => r.action !== 'error' && r.mergedPreview);
  const createCount = previewRows.filter((r) => r.action === 'create').length;
  const updateCount = previewRows.filter((r) => r.action === 'update').length;
  const errorCount = previewRows.filter((r) => r.action === 'error').length;

  const handleCommit = async () => {
    if (validRows.length === 0) return;
    setCommitting(true);
    setParseError(null);
    try {
      const res = await onCommitImport(previewRows, fileName || 'upload.xlsx');
      setResultMsg(
        `Import complete: ${res.created} created, ${res.updated} updated, ${res.skipped} skipped, ${res.errors} errors.`,
      );
      setPreviewRows([]);
      setFileName('');
      if (inputRef.current) inputRef.current.value = '';
    } catch (err) {
      setParseError(err instanceof Error ? err.message : 'Import failed.');
    } finally {
      setCommitting(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Export & Templates */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white border border-hairline rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-2 text-rose-ink">
            <Download className="w-4 h-4" />
            <h3 className="font-serif text-2xl font-medium text-ink">Export Catalogue</h3>
          </div>
          <p className="text-xs text-ink-muted leading-relaxed">
            Download all {products.length} product records with SKUs, categories, prices, stock, status, and notes. Blank prices stay blank (never 0).
          </p>
          <div className="flex flex-wrap gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => exportProductsToSpreadsheet(products, categories, 'xlsx')}
              className="px-4 py-2 rounded-full bg-rose-ink text-cream text-xs font-medium hover:bg-rose-deep cursor-pointer"
            >
              Export Excel (.xlsx)
            </button>
            <button
              type="button"
              onClick={() => exportProductsToSpreadsheet(products, categories, 'csv')}
              className="px-4 py-2 rounded-full border border-hairline text-ink text-xs font-medium hover:bg-blush/50 cursor-pointer"
            >
              Export CSV
            </button>
          </div>
        </div>

        <div className="bg-white border border-hairline rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-2 text-rose-ink">
            <FileSpreadsheet className="w-4 h-4" />
            <h3 className="font-serif text-2xl font-medium text-ink">Sample Template</h3>
          </div>
          <p className="text-xs text-ink-muted leading-relaxed">
            Download a pre-formatted spreadsheet showing the exact column names for bulk updates by SKU without creating duplicates.
          </p>
          <div className="flex flex-wrap gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => downloadSampleTemplate('xlsx')}
              className="px-4 py-2 rounded-full border border-hairline text-ink text-xs font-medium hover:bg-blush/50 cursor-pointer"
            >
              Template (.xlsx)
            </button>
            <button
              type="button"
              onClick={() => downloadSampleTemplate('csv')}
              className="px-4 py-2 rounded-full border border-hairline text-ink text-xs font-medium hover:bg-blush/50 cursor-pointer"
            >
              Template (.csv)
            </button>
          </div>
        </div>
      </div>

      {/* Upload & Preview */}
      <div className="bg-white border border-hairline rounded-2xl p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="font-serif text-2xl font-medium text-ink">Import Excel or CSV</h3>
            <p className="text-xs text-ink-muted mt-1">
              Matches existing items by unique SKU. Blank cells will never overwrite existing product details.
            </p>
          </div>
          <label className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-rose-ink text-cream text-xs font-medium hover:bg-rose-deep cursor-pointer whitespace-nowrap shrink-0">
            <Upload className="w-3.5 h-3.5" />
            <span>Choose File (.xlsx / .csv)</span>
            <input
              ref={inputRef}
              type="file"
              accept=".xlsx,.xls,.csv"
              className="hidden"
              onChange={(e) => handleFileChange(e.target.files?.[0])}
            />
          </label>
        </div>

        {parseError && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800">
            {parseError}
          </div>
        )}

        {resultMsg && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-800 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{resultMsg}</span>
          </div>
        )}

        {previewRows.length > 0 && (
          <div className="space-y-4 pt-2 border-t border-hairline">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-4 text-xs">
                <span className="font-medium text-ink">{fileName}</span>
                <span className="text-ink-muted tabular-nums">{previewRows.length} rows</span>
                <span className="text-emerald-700 tabular-nums">{createCount} new</span>
                <span className="text-rose-ink tabular-nums">{updateCount} updates</span>
                {errorCount > 0 && (
                  <span className="text-red-700 tabular-nums">{errorCount} errors</span>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setPreviewRows([]);
                    setFileName('');
                    if (inputRef.current) inputRef.current.value = '';
                  }}
                  className="px-4 py-2 rounded-full border border-hairline text-xs text-ink-muted hover:text-ink cursor-pointer"
                >
                  Discard
                </button>
                <button
                  type="button"
                  disabled={committing || validRows.length === 0}
                  onClick={handleCommit}
                  className="px-5 py-2 rounded-full bg-rose-ink text-cream text-xs font-medium hover:bg-rose-deep disabled:opacity-40 cursor-pointer"
                >
                  {committing ? 'Saving...' : `Apply ${validRows.length} Valid Rows`}
                </button>
              </div>
            </div>

            <div className="overflow-x-auto max-h-96 border border-hairline rounded-xl">
              <table className="w-full text-xs text-left">
                <thead className="bg-cream border-b border-hairline sticky top-0 text-ink-muted">
                  <tr>
                    <th className="py-2.5 px-3 font-medium">Row</th>
                    <th className="py-2.5 px-3 font-medium">Action</th>
                    <th className="py-2.5 px-3 font-medium">SKU</th>
                    <th className="py-2.5 px-3 font-medium">Name</th>
                    <th className="py-2.5 px-3 font-medium">Price (AED)</th>
                    <th className="py-2.5 px-3 font-medium">Status</th>
                    <th className="py-2.5 px-3 font-medium">Checks</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline">
                  {previewRows.map((row) => (
                    <tr key={`${row.rowNumber}-${row.sku}`} className="bg-white">
                      <td className="py-2.5 px-3 tabular-nums text-ink-muted">{row.rowNumber}</td>
                      <td className="py-2.5 px-3 font-medium">
                        {row.action === 'error' ? (
                          <span className="text-red-700">Error</span>
                        ) : row.action === 'update' ? (
                          <span className="text-rose-ink">Update</span>
                        ) : (
                          <span className="text-emerald-700">Create</span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 font-mono">{row.sku}</td>
                      <td className="py-2.5 px-3">{row.mergedPreview?.name ?? row.name ?? '—'}</td>
                      <td className="py-2.5 px-3 tabular-nums">
                        {row.mergedPreview?.priceAed ? row.mergedPreview.priceAed : '—'}
                      </td>
                      <td className="py-2.5 px-3">{row.mergedPreview?.status ?? '—'}</td>
                      <td className="py-2.5 px-3 max-w-xs">
                        {row.errors.length > 0 ? (
                          <span className="text-red-700 inline-flex items-start gap-1">
                            <AlertTriangle className="w-3 h-3 shrink-0 mt-0.5" />
                            {row.errors.join(' ')}
                          </span>
                        ) : row.warnings.length > 0 ? (
                          <span className="text-amber-800">{row.warnings.join(' · ')}</span>
                        ) : (
                          <span className="text-emerald-700">Ready</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Import History */}
      <div className="bg-white border border-hairline rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-hairline">
          <h3 className="font-serif text-xl font-medium text-ink">Import History</h3>
        </div>
        {history.length === 0 ? (
          <p className="px-6 py-8 text-xs text-ink-muted">No spreadsheet imports recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="border-b border-hairline text-ink-muted">
                <tr>
                  <th className="py-3 px-4 font-medium">File</th>
                  <th className="py-3 px-4 font-medium text-right">Rows</th>
                  <th className="py-3 px-4 font-medium text-right">Created</th>
                  <th className="py-3 px-4 font-medium text-right">Updated</th>
                  <th className="py-3 px-4 font-medium text-right">Errors</th>
                  <th className="py-3 px-4 font-medium">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                {history.map((h) => (
                  <tr key={h.id}>
                    <td className="py-3 px-4 font-medium text-ink">{h.fileName}</td>
                    <td className="py-3 px-4 text-right tabular-nums">{h.totalRows}</td>
                    <td className="py-3 px-4 text-right tabular-nums text-emerald-700">{h.createdCount}</td>
                    <td className="py-3 px-4 text-right tabular-nums text-rose-ink">{h.updatedCount}</td>
                    <td className="py-3 px-4 text-right tabular-nums text-red-700">{h.errorCount}</td>
                    <td className="py-3 px-4 text-ink-muted tabular-nums">
                      {h.importedAt ? new Date(h.importedAt).toLocaleString() : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
