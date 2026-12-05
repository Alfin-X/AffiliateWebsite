'use client';

import { useCallback, useRef, useState } from 'react';
import Link from 'next/link';
import { ChevronDown, LayoutDashboard, LogOut, User } from 'lucide-react';
import { signOut } from '@/lib/actions/account';
import { useDismissable } from '@/lib/hooks/useDismissable';

interface AccountMenuProps {
  email: string;
  isAdmin: boolean;
}

export function AccountMenu({ email, isAdmin }: AccountMenuProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useDismissable(open, ref, close);

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-sm text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label="Menu akun"
      >
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300 font-semibold uppercase">
          {email.charAt(0) || <User className="h-4 w-4" />}
        </span>
        <ChevronDown className="h-4 w-4 text-zinc-400" aria-hidden="true" />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 mt-2 w-60 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 py-1 shadow-lg z-50"
        >
          <div className="px-4 py-2 border-b border-zinc-200 dark:border-zinc-700">
            <p className="text-sm font-medium text-zinc-900 dark:text-white truncate">{email}</p>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">{isAdmin ? 'Administrator' : 'Pengunjung'}</p>
          </div>
          {isAdmin && (
            <Link
              href="/admin"
              role="menuitem"
              onClick={close}
              className="flex items-center gap-2 px-4 py-2 text-sm text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800"
            >
              <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
              Panel Admin
            </Link>
          )}
          <form action={signOut}>
            <button
              type="submit"
              role="menuitem"
              className="flex w-full items-center gap-2 px-4 py-2 text-sm text-red-600 dark:text-red-400 hover:bg-zinc-100 dark:hover:bg-zinc-800"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              Keluar
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
