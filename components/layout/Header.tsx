'use client';

import { Moon, Sun } from 'lucide-react';
import { useTheme } from 'next-themes';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { useIsClient } from '@/hooks/useIsClient';
import { cn } from '@/lib/utils';

function Header() {
  const { resolvedTheme, systemTheme, setTheme } = useTheme();
  // サーバーではテーマが分からないため、ハイドレーション後に aria-pressed へ反映する
  const isClient = useIsClient();
  const isDark = isClient && resolvedTheme === 'dark';
  const pathname = usePathname();
  const isLP = pathname === '/';

  const toggleTheme = () => {
    const nextTheme = resolvedTheme === 'dark' ? 'light' : 'dark';
    // OS の設定と同じテーマに戻す操作で固定すると、以後 OS の設定変更に追従しなくなる
    setTheme(nextTheme === systemTheme ? 'system' : nextTheme);
  };

  return (
    <header className="bg-background/80 sticky top-0 z-50 border-b backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4 sm:px-6">
        <Link
          href="/"
          className="focus-visible:ring-ring flex items-center gap-2 rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
        >
          <span className="flex gap-0.5" aria-hidden="true">
            <span className="h-3 w-3 rounded-[3px] bg-blue-400" />
            <span className="h-3 w-3 rounded-[3px] bg-yellow-300" />
            <span className="bg-muted-foreground/40 h-3 w-3 rounded-[3px]" />
          </span>
          <span className="text-foreground text-sm font-bold tracking-tight">Schedutch</span>
        </Link>

        <nav className="flex items-center gap-3">
          {isLP && (
            <div className="hidden items-center gap-5 sm:flex">
              <a
                href="#how"
                className="text-muted-foreground hover:text-foreground text-sm transition-colors"
              >
                使い方
              </a>
              <a
                href="#extract"
                className="text-muted-foreground hover:text-foreground text-sm transition-colors"
              >
                予定抽出
              </a>
            </div>
          )}

          <Button variant="ghost" size="icon" aria-pressed={isDark} onClick={toggleTheme}>
            <Sun className="h-4 w-4 scale-100 rotate-0 transition-all motion-reduce:transition-none dark:scale-0 dark:-rotate-90" />
            <Moon className="absolute h-4 w-4 scale-0 rotate-90 transition-all motion-reduce:transition-none dark:scale-100 dark:rotate-0" />
            <span className="sr-only">ダークモード</span>
          </Button>

          {/* LP 以外では各画面の主操作（回答する等）より目立たせないよう控えめにする */}
          <Link
            href="/new"
            className={cn(
              'focus-visible:ring-ring rounded-lg px-4 py-2 text-sm font-bold focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2',
              isLP
                ? 'border-foreground bg-primary text-primary-foreground dark:border-foreground/25 border-2 transition-all duration-150 motion-safe:hover:-translate-y-0.5 motion-reduce:transition-none'
                : 'border-border bg-background hover:bg-muted text-foreground border transition-colors motion-reduce:transition-none',
            )}
          >
            イベントを作成
          </Link>
        </nav>
      </div>
    </header>
  );
}

export default Header;
