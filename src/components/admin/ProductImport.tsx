'use client';

import { useMemo, useRef, useState, type DragEvent } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  RefreshCw,
  Upload,
  XCircle,
  PlusCircle,
  FolderPlus,
} from 'lucide-react';
import { previewProductImport, runProductImport } from '@/lib/actions/import';
import type { ImportPlan, ImportResult, PlannedRow, RowAction } from '@/lib/import/server';
import { MAX_IMPORT_ROWS } from '@/lib/import/products';
import { getMarketplace } from '@/config/marketplaces';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';
import { cn } from '@/lib/utils';

type Filter = 'all' | RowAction;

const ACTION_BADGE: Record<RowAction, { label: string; variant: 'success' | 'info' | 'danger'; icon: typeof CheckCircle2 }> = {
  create: { label: 'Baru', variant: 'success', icon: PlusCircle },
  update: { label: 'Perbarui', variant: 'info', icon: RefreshCw },
  error: { label: 'Error', variant: 'danger', icon: XCircle },
};

const linkButtonClass =
  'inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2';

export function ProductImport() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [plan, setPlan] = useState<ImportPlan | null>(null);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<'preview' | 'import' | null>(null);
  const [dragging, setDragging] = useState(false);
  const [filter, setFilter] = useState<Filter>('all');

  const reset = () => {
    setFile(null);
    setPlan(null);
    setResult(null);
    setError(null);
    setFilter('all');
    if (inputRef.current) inputRef.current.value = '';
  };

  const handleFile = async (selected: File | undefined | null) => {
    if (!selected) return;
    setFile(selected);
    setPlan(null);
    setResult(null);
    setError(null);
    setFilter('all');

    if (selected.size > 3 * 1024 * 1024) {
      setError('Ukuran file maksimal 3 MB.');
      return;
    }

    setBusy('preview');
    try {
      const formData = new FormData();
      formData.append('file', selected);
      const res = await previewProductImport(formData);
      if (res.success) setPlan(res.data);
      else setError(res.error);
    } catch {
      setError('Gagal membaca file. Periksa koneksi internet lalu coba lagi.');
    } finally {
      setBusy(null);
    }
  };

  const handleImport = async () => {
    if (!file || !plan) return;
    setBusy('import');
    setError(null);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await runProductImport(formData);
      if (res.success) {
        setResult(res.data);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        setError(res.error);
      }
    } catch {
      setError('Import terputus. Periksa koneksi internet, lalu cek daftar produk sebelum mencoba lagi.');
    } finally {
      setBusy(null);
    }
  };

  const onDrop = (event: DragEvent<HTMLLabelElement>) => {
    event.preventDefault();
    setDragging(false);
    void handleFile(event.dataTransfer.files?.[0]);
  };

  const visibleRows = useMemo(
    () => (plan ? plan.rows.filter((r) => filter === 'all' || r.action === filter) : []),
    [plan, filter]
  );

  const validCount = plan ? plan.summary.create + plan.summary.update : 0;

  // ---------- Hasil akhir ----------
  if (result) {
    const saved = result.created + result.updated;
    return (
      <div className="space-y-6">
        <Card>
          <div className="flex flex-col items-center text-center gap-3 py-4">
            {saved > 0 ? (
              <CheckCircle2 className="h-14 w-14 text-emerald-500" aria-hidden="true" />
            ) : (
              <AlertTriangle className="h-14 w-14 text-amber-500" aria-hidden="true" />
            )}
            <h2 className="text-2xl font-bold text-zinc-900 dark:text-white">
              {saved > 0 ? 'Import selesai!' : 'Tidak ada produk yang tersimpan'}
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 w-full max-w-2xl mt-2">
              <Stat label="Produk baru" value={result.created} className="text-emerald-600" />
              <Stat label="Diperbarui" value={result.updated} className="text-blue-600" />
              <Stat label="Dilewati (error)" value={result.skipped} className="text-zinc-500" />
              <Stat label="Gagal disimpan" value={result.failed.length} className="text-red-600" />
            </div>
            {result.categoriesCreated.length > 0 && (
              <p className="text-sm text-zinc-600 dark:text-zinc-400">
                Kategori baru dibuat: <strong>{result.categoriesCreated.join(', ')}</strong>
              </p>
            )}
            {result.notification === 'summary' && (
              <p className="text-sm text-zinc-600 dark:text-zinc-400">
                🔔 Pengunjung menerima 1 notifikasi ringkasan tentang produk baru.
              </p>
            )}
          </div>

          {result.failed.length > 0 && (
            <div className="mt-4">
              <Alert variant="error">
                <p className="font-medium mb-1">Baris berikut gagal disimpan:</p>
                <ul className="list-disc pl-5 space-y-0.5">
                  {result.failed.map((f) => (
                    <li key={f.rowNumber}>
                      Baris {f.rowNumber} ({f.name}): {f.error}
                    </li>
                  ))}
                </ul>
              </Alert>
            </div>
          )}

          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link href="/admin/produk" className={cn(linkButtonClass, 'bg-emerald-600 text-white hover:bg-emerald-700 focus:ring-emerald-500')}>
              Lihat Daftar Produk
            </Link>
            <Button variant="outline" onClick={reset}>
              Import File Lain
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Langkah 1: Template */}
      <Card>
        <Step number={1} title="Unduh template Excel">
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Isi data produk di file template (satu baris = satu produk). Petunjuk lengkap ada di sheet
            &quot;Petunjuk&quot; di dalam file.
          </p>
          <div className="mt-3 flex flex-wrap gap-3">
            <a
              href="/api/admin/import/template"
              className={cn(linkButtonClass, 'bg-emerald-600 text-white hover:bg-emerald-700 focus:ring-emerald-500')}
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              Unduh Template Kosong
            </a>
            <a
              href="/api/admin/import/template?isi=produk"
              className={cn(
                linkButtonClass,
                'border border-zinc-300 hover:bg-zinc-100 focus:ring-zinc-500 dark:border-zinc-600 dark:hover:bg-zinc-800'
              )}
            >
              <FileSpreadsheet className="h-4 w-4" aria-hidden="true" />
              Unduh Semua Produk (untuk edit massal)
            </a>
          </div>
        </Step>
      </Card>

      {/* Langkah 2: Upload */}
      <Card>
        <Step number={2} title="Upload file yang sudah diisi">
          <label
            htmlFor="import-file"
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={onDrop}
            className={cn(
              'mt-1 flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-6 py-10 text-center cursor-pointer transition-colors',
              dragging
                ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-900/20'
                : 'border-zinc-300 hover:border-emerald-400 hover:bg-zinc-50 dark:border-zinc-700 dark:hover:bg-zinc-800/50'
            )}
          >
            <Upload className="h-10 w-10 text-zinc-400" aria-hidden="true" />
            {file ? (
              <span className="font-medium text-zinc-900 dark:text-white break-all">{file.name}</span>
            ) : (
              <span className="font-medium text-zinc-900 dark:text-white">Klik untuk memilih file, atau seret file ke sini</span>
            )}
            <span className="text-sm text-zinc-500">
              Format .xlsx atau .csv • maksimal 3 MB • maksimal {MAX_IMPORT_ROWS} produk
            </span>
            <input
              ref={inputRef}
              id="import-file"
              type="file"
              accept=".xlsx,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv"
              className="sr-only"
              disabled={busy !== null}
              onChange={(e) => void handleFile(e.target.files?.[0])}
            />
          </label>
          {busy === 'preview' && (
            <p className="mt-3 text-sm text-zinc-600 dark:text-zinc-400 flex items-center gap-2" role="status">
              <RefreshCw className="h-4 w-4 animate-spin" aria-hidden="true" /> Membaca file…
            </p>
          )}
        </Step>
      </Card>

      {error && (
        <Alert variant="error" onClose={() => setError(null)}>
          {error}
        </Alert>
      )}

      {plan && plan.fileErrors.length > 0 && (
        <Alert variant="error">
          <p className="font-medium mb-1">File tidak bisa diproses:</p>
          <ul className="list-disc pl-5">
            {plan.fileErrors.map((e) => (
              <li key={e}>{e}</li>
            ))}
          </ul>
        </Alert>
      )}

      {/* Langkah 3: Pratinjau */}
      {plan && plan.fileErrors.length === 0 && (
        <Card>
          <Step number={3} title="Periksa lalu simpan">
            <div className="grid grid-cols-3 gap-3">
              <FilterButton active={filter === 'create'} onClick={() => setFilter(filter === 'create' ? 'all' : 'create')}>
                <Stat label="Produk baru" value={plan.summary.create} className="text-emerald-600" />
              </FilterButton>
              <FilterButton active={filter === 'update'} onClick={() => setFilter(filter === 'update' ? 'all' : 'update')}>
                <Stat label="Diperbarui" value={plan.summary.update} className="text-blue-600" />
              </FilterButton>
              <FilterButton active={filter === 'error'} onClick={() => setFilter(filter === 'error' ? 'all' : 'error')}>
                <Stat label="Error (dilewati)" value={plan.summary.error} className="text-red-600" />
              </FilterButton>
            </div>

            {plan.summary.newCategories.length > 0 && (
              <p className="mt-3 text-sm text-zinc-600 dark:text-zinc-400 flex items-start gap-2">
                <FolderPlus className="h-4 w-4 mt-0.5 flex-shrink-0 text-amber-500" aria-hidden="true" />
                <span>
                  Kategori baru akan dibuat: <strong>{plan.summary.newCategories.join(', ')}</strong>
                </span>
              </p>
            )}
            {plan.ignoredHeaders.length > 0 && (
              <p className="mt-2 text-sm text-zinc-500">
                Kolom tidak dikenal (diabaikan): {plan.ignoredHeaders.join(', ')}
              </p>
            )}

            <div className="mt-4 overflow-x-auto rounded-lg border border-zinc-200 dark:border-zinc-800">
              <table className="min-w-full text-sm">
                <thead className="bg-zinc-50 dark:bg-zinc-800/60 text-left text-zinc-600 dark:text-zinc-400">
                  <tr>
                    <th scope="col" className="px-3 py-2 font-medium w-14">Baris</th>
                    <th scope="col" className="px-3 py-2 font-medium w-28">Status</th>
                    <th scope="col" className="px-3 py-2 font-medium">Produk</th>
                    <th scope="col" className="px-3 py-2 font-medium">Kategori</th>
                    <th scope="col" className="px-3 py-2 font-medium">Link</th>
                    <th scope="col" className="px-3 py-2 font-medium">Gambar</th>
                    <th scope="col" className="px-3 py-2 font-medium">Terbit</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                  {visibleRows.map((row) => (
                    <PreviewRow key={row.rowNumber} row={row} />
                  ))}
                  {visibleRows.length === 0 && (
                    <tr>
                      <td colSpan={7} className="px-3 py-6 text-center text-zinc-500">
                        Tidak ada baris.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="mt-5 flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-3">
              <p className="text-sm text-zinc-500">
                {plan.summary.error > 0
                  ? `${plan.summary.error} baris error akan dilewati. Perbaiki di Excel lalu upload ulang bila perlu.`
                  : 'Semua baris siap disimpan.'}
              </p>
              <div className="flex gap-3">
                <Button variant="outline" onClick={reset} disabled={busy !== null}>
                  Batal
                </Button>
                <Button onClick={handleImport} loading={busy === 'import'} disabled={validCount === 0 || busy !== null}>
                  {busy === 'import' ? 'Menyimpan…' : `Import ${validCount} Produk`}
                </Button>
              </div>
            </div>
          </Step>
        </Card>
      )}
    </div>
  );
}

function Step({ number, title, children }: { number: number; title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="flex items-center gap-3 text-lg font-semibold text-zinc-900 dark:text-white mb-3">
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-600 text-sm font-bold text-white">
          {number}
        </span>
        {title}
      </h2>
      {children}
    </section>
  );
}

function Stat({ label, value, className }: { label: string; value: number; className?: string }) {
  return (
    <div className="rounded-lg bg-zinc-50 dark:bg-zinc-800/50 px-3 py-3 text-center w-full">
      <p className={cn('text-2xl font-bold', className)}>{value}</p>
      <p className="text-xs text-zinc-500 dark:text-zinc-400">{label}</p>
    </div>
  );
}

function FilterButton({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      title="Klik untuk menyaring tabel"
      className={cn(
        'rounded-lg transition-shadow focus:outline-none focus:ring-2 focus:ring-emerald-500',
        active && 'ring-2 ring-emerald-500'
      )}
    >
      {children}
    </button>
  );
}

function PreviewRow({ row }: { row: PlannedRow }) {
  const badge = ACTION_BADGE[row.action];
  const Icon = badge.icon;

  return (
    <tr className={cn('align-top', row.action === 'error' && 'bg-red-50/60 dark:bg-red-900/10')}>
      <td className="px-3 py-2 text-zinc-500">{row.rowNumber}</td>
      <td className="px-3 py-2">
        <Badge variant={badge.variant} className="gap-1">
          <Icon className="h-3 w-3" aria-hidden="true" />
          {badge.label}
        </Badge>
      </td>
      <td className="px-3 py-2 min-w-48">
        <p className="font-medium text-zinc-900 dark:text-white">{row.name || <em className="text-zinc-400">(kosong)</em>}</p>
        {row.errors.map((e) => (
          <p key={e} className="text-xs text-red-600 dark:text-red-400 mt-0.5">• {e}</p>
        ))}
        {row.warnings.map((w) => (
          <p key={w} className="text-xs text-amber-600 dark:text-amber-400 mt-0.5">• {w}</p>
        ))}
      </td>
      <td className="px-3 py-2 whitespace-nowrap">
        {row.category || <em className="text-zinc-400">(kosong)</em>}
        {row.category && row.categoryIsNew && row.action !== 'error' && (
          <Badge variant="warning" className="ml-1">baru</Badge>
        )}
      </td>
      <td className="px-3 py-2">
        <div className="flex flex-wrap gap-1">
          {row.links.length === 0 ? (
            <span className="text-zinc-400">{row.action === 'update' ? 'tidak diubah' : '—'}</span>
          ) : (
            row.links.map((l) => (
              <span
                key={l.platform}
                className={cn('rounded px-1.5 py-0.5 text-xs text-white', getMarketplace(l.platform).color)}
              >
                {getMarketplace(l.platform).label}
              </span>
            ))
          )}
        </div>
      </td>
      <td className="px-3 py-2 whitespace-nowrap text-zinc-600 dark:text-zinc-400">
        {row.newImages.length > 0 ? `+${row.newImages.length}` : '—'}
      </td>
      <td className="px-3 py-2 whitespace-nowrap">
        {row.published === undefined ? (
          <span className="text-zinc-400">{row.action === 'update' ? 'tidak diubah' : 'Draft'}</span>
        ) : row.published ? (
          'Ya'
        ) : (
          'Draft'
        )}
      </td>
    </tr>
  );
}
