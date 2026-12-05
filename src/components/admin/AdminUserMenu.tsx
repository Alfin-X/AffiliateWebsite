'use client';

import { useEffect, useRef, useState } from 'react';
import { ChevronDown, LogOut, User } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { logout } from '@/lib/actions/auth';

interface AdminUserMenuProps {
  email: string;
}

export function AdminUserMenu({ email }: AdminUserMenuProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Tutup menu saat klik di luar atau tekan Escape
  useEffect(() => {
    if (!open) return;

    const handleClick = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };

    document.addEventListener('mousedown', handleClick);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleClick);
      document.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  return (
    <div className="relative" ref={containerRef}>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="flex items-center gap-2"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-controls="admin-user-menu"
      >
        <User className="h-5 w-5" aria-hidden="true" />
        <span className="hidden sm:block text-zinc-700 dark:text-zinc-300">{email}</span>
        <ChevronDown className="h-4 w-4 text-zinc-400" aria-hidden="true" />
      </Button>

      {open && (
        <div
          id="admin-user-menu"
          role="menu"
          aria-label="Menu pengguna"
          className="absolute right-0 mt-2 w-56 bg-white dark:bg-zinc-800 rounded-lg shadow-lg border border-zinc-200 dark:border-zinc-700 py-1 z-50"
        >
          <div className="px-4 py-2 border-b border-zinc-200 dark:border-zinc-700">
            <p className="text-sm font-medium text-zinc-900 dark:text-white truncate">{email}</p>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">Administrator</p>
          </div>
          <form action={logout} className="w-full">
            <Button
              type="submit"
              variant="ghost"
              role="menuitem"
              className="w-full justify-start px-4 py-2 text-red-600 dark:text-red-400 hover:bg-zinc-100 dark:hover:bg-zinc-800"
            >
              <LogOut className="h-4 w-4 mr-2" aria-hidden="true" />
              Keluar
            </Button>
          </form>
        </div>
      )}
    </div>
  );
}
