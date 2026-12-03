'use client';

import { useState } from 'react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Card } from '@/components/ui/Card';
import { Label } from '@/components/ui/Label';
import { Plus, Trash2, GripVertical, ExternalLink, ShoppingBag } from 'lucide-react';

function arrayMove<T>(array: T[], from: number, to: number): T[] {
  const result = [...array];
  const [removed] = result.splice(from, 1);
  result.splice(to, 0, removed);
  return result;
}

const platforms = [
  { value: 'shopee', label: 'Shopee', color: 'bg-orange-600' },
  { value: 'tokopedia', label: 'Tokopedia', color: 'bg-green-600' },
  { value: 'lazada', label: 'Lazada', color: 'bg-red-600' },
  { value: 'bukalapak', label: 'Bukalapak', color: 'bg-blue-600' },
  { value: 'blibli', label: 'Blibli', color: 'bg-purple-600' },
  { value: 'amazon', label: 'Amazon', color: 'bg-yellow-600' },
  { value: 'other', label: 'Lainnya', color: 'bg-zinc-600' },
];

interface MarketplaceLink {
  platform: string;
  label: string;
  url: string;
  sort_order: number;
}

interface MarketplaceLinksEditorProps {
  links: MarketplaceLink[];
  onLinksChange: (links: MarketplaceLink[]) => void;
  disabled?: boolean;
}

function LinkRow({ link, index, onUpdate, onDelete, onMoveUp, onMoveDown, disabled }: {
  link: MarketplaceLink;
  index: number;
  onUpdate: (index: number, field: keyof MarketplaceLink, value: string) => void;
  onDelete: (index: number) => void;
  onMoveUp: (index: number) => void;
  onMoveDown: (index: number) => void;
  disabled?: boolean;
}) {
  const platformInfo = platforms.find(p => p.value === link.platform) || platforms[platforms.length - 1];

  return (
    <Card className="p-4 flex items-start gap-4 bg-zinc-50 dark:bg-zinc-800/50">
      <div className="flex flex-col items-center gap-1 text-zinc-400 p-2" aria-hidden="true">
        <GripVertical className="h-5 w-5 cursor-grab active:cursor-grabbing" />
        <Button
          variant="ghost"
          size="icon"
          className="p-1 h-7 w-7"
          onClick={() => onMoveUp(index)}
          disabled={disabled || index === 0}
          aria-label="Geser ke atas"
        >
          <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
          </svg>
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="p-1 h-7 w-7"
          onClick={() => onMoveDown(index)}
          disabled={disabled}
          aria-label="Geser ke bawah"
        >
          <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </Button>
      </div>

      <div className="flex-1 space-y-3 min-w-0">
        <div className="grid gap-3 sm:grid-cols-[120px_1fr]">
          <Label htmlFor={`platform-${index}`} className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
            Platform
          </Label>
          <Select
            id={`platform-${index}`}
            value={link.platform}
            onChange={(value) => onUpdate(index, 'platform', value)}
            options={platforms.map(p => ({ value: p.value, label: p.label }))}
            placeholder="Pilih platform"
            disabled={disabled}
            className="w-full"
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-[120px_1fr]">
          <Label htmlFor={`label-${index}`} className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
            Label Tombol
          </Label>
          <Input
            id={`label-${index}`}
            value={link.label}
            onChange={(e) => onUpdate(index, 'label', e.target.value)}
            placeholder="Contoh: Beli di Shopee"
            maxLength={50}
            disabled={disabled}
            className="w-full"
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-[120px_1fr]">
          <Label htmlFor={`url-${index}`} className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
            URL Affiliate
          </Label>
          <Input
            id={`url-${index}`}
            type="url"
            value={link.url}
            onChange={(e) => onUpdate(index, 'url', e.target.value)}
            placeholder="https://shopee.co.id/..."
            disabled={disabled}
            className="w-full"
          />
        </div>
      </div>

      <div className="flex flex-col items-center gap-2">
        <div className={cn(
          'w-10 h-10 rounded-lg flex items-center justify-center',
          platformInfo.color
        )}>
          <ShoppingBag className="h-5 w-5 text-white" aria-hidden="true" />
        </div>
        <Button
          variant="ghost"
          size="icon"
          className="text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 p-2"
          onClick={() => onDelete(index)}
          disabled={disabled}
          aria-label={`Hapus tautan ${link.label || platformInfo.label}`}
        >
          <Trash2 className="h-5 w-5" />
        </Button>
      </div>
    </Card>
  );
}

export function MarketplaceLinksEditor({ links, onLinksChange, disabled }: MarketplaceLinksEditorProps) {
  const [isAdding, setIsAdding] = useState(false);
  const [newLink, setNewLink] = useState<MarketplaceLink>({
    platform: 'shopee',
    label: '',
    url: '',
    sort_order: links.length,
  });

  const handleUpdate = (index: number, field: keyof MarketplaceLink, value: string) => {
    const updated = [...links];
    updated[index] = { ...updated[index], [field]: value };
    onLinksChange(updated);
  };

  const handleDelete = (index: number) => {
    const updated = links.filter((_, i) => i !== index).map((link, i) => ({ ...link, sort_order: i }));
    onLinksChange(updated);
  };

  const handleMoveUp = (index: number) => {
    if (index === 0) return;
    const updated = arrayMove(links, index, index - 1).map((link, i) => ({ ...link, sort_order: i }));
    onLinksChange(updated);
  };

  const handleMoveDown = (index: number) => {
    if (index >= links.length - 1) return;
    const updated = arrayMove(links, index, index + 1).map((link, i) => ({ ...link, sort_order: i }));
    onLinksChange(updated);
  };

  const handleAddLink = () => {
    if (!newLink.label.trim() || !newLink.url.trim()) {
      alert('Label dan URL wajib diisi');
      return;
    }
    try {
      new URL(newLink.url);
    } catch {
      alert('URL tidak valid');
      return;
    }

    const updated = [...links, { ...newLink, sort_order: links.length }];
    onLinksChange(updated);
    setNewLink({ platform: 'shopee', label: '', url: '', sort_order: links.length });
    setIsAdding(false);
  };

  const handleCancelAdd = () => {
    setNewLink({ platform: 'shopee', label: '', url: '', sort_order: links.length });
    setIsAdding(false);
  };

  if (links.length === 0 && !isAdding) {
    return (
      <div className="text-center py-8">
        <Card className="max-w-md mx-auto">
          <div className="p-6">
            <ShoppingBag className="mx-auto h-12 w-12 text-zinc-400 mb-3" />
            <h3 className="text-lg font-medium text-zinc-900 dark:text-white mb-1">
              Belum ada tautan marketplace
            </h3>
            <p className="text-zinc-500 dark:text-zinc-400 mb-4">
              Tambahkan tautan affiliate untuk marketplace tempat produk ini dijual.
            </p>
            <Button onClick={() => setIsAdding(true)} disabled={disabled}>
              <Plus className="h-4 w-4 mr-2" />
              Tambah Tautan Pertama
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {isAdding && (
        <Card className="p-4 space-y-3 border-primary bg-primary/5">
          <h4 className="font-medium text-zinc-900 dark:text-white">Tambah Tautan Baru</h4>
          <div className="grid gap-3 sm:grid-cols-3">
            <Select
              value={newLink.platform}
              onChange={(value) => setNewLink(prev => ({ ...prev, platform: value }))}
              options={platforms.map(p => ({ value: p.value, label: p.label }))}
              placeholder="Platform"
              disabled={disabled}
            />
            <Input
              value={newLink.label}
              onChange={(e) => setNewLink(prev => ({ ...prev, label: e.target.value }))}
              placeholder="Label (misal: Beli di Shopee)"
              maxLength={50}
              disabled={disabled}
            />
            <Input
              type="url"
              value={newLink.url}
              onChange={(e) => setNewLink(prev => ({ ...prev, url: e.target.value }))}
              placeholder="URL affiliate"
              disabled={disabled}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={handleCancelAdd} disabled={disabled}>
              Batal
            </Button>
            <Button onClick={handleAddLink} disabled={disabled}>
              <Plus className="h-4 w-4 mr-2" />
              Tambah
            </Button>
          </div>
        </Card>
      )}

      <div className="space-y-3" role="list" aria-label="Daftar tautan marketplace">
        {links.map((link, index) => (
          <LinkRow
            key={`${link.platform}-${index}`}
            link={link}
            index={index}
            onUpdate={handleUpdate}
            onDelete={handleDelete}
            onMoveUp={handleMoveUp}
            onMoveDown={handleMoveDown}
            disabled={disabled}
          />
        ))}
      </div>

      {!isAdding && links.length < 10 && (
        <Button variant="outline" onClick={() => setIsAdding(true)} disabled={disabled} className="w-full">
          <Plus className="h-4 w-4 mr-2" />
          Tambah Tautan Lainnya
        </Button>
      )}

      {links.length >= 10 && (
        <p className="text-xs text-zinc-500 dark:text-zinc-400 text-center">
          Maksimal 10 tautan marketplace per produk.
        </p>
      )}
    </div>
  );
}