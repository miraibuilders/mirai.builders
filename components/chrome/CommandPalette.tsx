'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight, Globe, Search, X } from 'lucide-react';
import { useLocale } from '@/components/providers/LocaleProvider';
import { buildSearchIndex, filterSearchItems } from '@/lib/search';

export function CommandPalette() {
  const router = useRouter();
  const { locale, toggleLocale, isCommandOpen, setCommandOpen } = useLocale();
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const items = useMemo(() => buildSearchIndex(locale), [locale]);
  const results = useMemo(() => filterSearchItems(items, query), [items, query]);

  useEffect(() => {
    if (!isCommandOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const t = window.setTimeout(() => inputRef.current?.focus(), 40);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.clearTimeout(t);
    };
  }, [isCommandOpen]);

  const closePalette = () => {
    setQuery('');
    setActiveIndex(0);
    setCommandOpen(false);
  };

  const handleSelect = (href: string) => {
    closePalette();
    router.push(href);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      closePalette();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (results.length ? (prev + 1) % results.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) =>
        results.length ? (prev - 1 + results.length) % results.length : 0
      );
    } else if (e.key === 'Enter' && results[activeIndex]) {
      e.preventDefault();
      handleSelect(results[activeIndex].href);
    }
  };

  if (!isCommandOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={locale === 'ja' ? 'クイック検索パレット' : 'Command palette'}
      className="fixed inset-0 z-[70] flex items-end sm:items-start justify-center sm:pt-[12vh] p-0 sm:px-4 bg-[#030916]/80 backdrop-blur-md reveal-fade-in"
      onClick={closePalette}
    >
      <div
        className="relative w-full sm:max-w-xl rounded-t-3xl sm:rounded-2xl bg-[#071430] border-t sm:border border-white/15 text-[#F5F8FD] overflow-hidden shadow-[0_32px_90px_-16px_rgba(0,0,0,0.92)] will-change-transform reveal-panel-up"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        <div
          aria-hidden="true"
          style={{
            transformOrigin: 'center',
            background:
              'linear-gradient(90deg, transparent 0%, #2A6BFF 28%, #7FA6FF 50%, #269AD9 72%, transparent 100%)',
          }}
          className="pointer-events-none absolute top-0 inset-x-6 h-[1.5px] reveal-scale-x"
        />

        <div className="sm:hidden flex justify-center pt-2.5 pb-1" aria-hidden="true">
          <span className="w-10 h-1 rounded-full bg-white/20" />
        </div>

        <div className="flex items-center gap-3 px-4 sm:px-5 py-3.5 border-b border-white/10">
          <Search className="w-4 h-4 text-[#7FA6FF] shrink-0" aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(0);
            }}
            placeholder={
              locale === 'ja'
                ? 'サービス・実績・記事を検索...'
                : 'Search pages, services, work, or articles...'
            }
            aria-label={
              locale === 'ja' ? '検索キーワード' : 'Search pages, services, and articles'
            }
            className="w-full bg-transparent text-base sm:text-sm text-[#F5F8FD] placeholder:text-[#8FA3C4] focus:outline-none"
          />
          {query.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setActiveIndex(0);
                inputRef.current?.focus();
              }}
              className="tap-press px-2 py-1 rounded-md text-[11px] font-mono-code text-[#8FA3C4] hover:text-[#F5F8FD] bg-white/[0.06] cursor-pointer shrink-0"
            >
              {locale === 'ja' ? 'クリア' : 'Clear'}
            </button>
          )}
          <button
            type="button"
            onClick={closePalette}
            aria-label={locale === 'ja' ? '閉じる' : 'Close search'}
            className="tap-press inline-flex items-center justify-center w-9 h-9 rounded-lg text-[#8FA3C4] hover:text-[#F5F8FD] hover:bg-white/[0.06] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="max-h-[60svh] sm:max-h-[58vh] overflow-y-auto p-1.5 space-y-0.5 overscroll-contain">
          {results.length === 0 ? (
            <div className="px-5 py-10 text-center text-sm text-[#8FA3C4] reveal-fade-up">
              {locale === 'ja'
                ? '一致するページが見つかりませんでした。'
                : 'No matching pages or articles found.'}
            </div>
          ) : (
            <div key={`cmd-list-${locale}`}>
              {results.map((item, idx) => {
                const isActive = idx === activeIndex;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelect(item.href)}
                    onMouseEnter={() => setActiveIndex(idx)}
                    className={`tap-press relative w-full text-left px-4 py-3 rounded-xl flex items-center justify-between gap-4 cursor-pointer transition-colors ${isActive ? 'bg-[#2A6BFF]/22 border border-[#269AD9]/35' : 'border border-transparent'}`}
                  >
                    {isActive && (
                      <span
                        aria-hidden="true"
                        className="absolute left-0 top-2.5 bottom-2.5 w-[2px] rounded-full bg-[#269AD9] shadow-[0_0_8px_rgba(38,154,217,0.85)]"
                      />
                    )}
                    <div className="relative z-10 min-w-0">
                      <div className="flex items-center gap-2 text-xs text-[#7FA6FF] mb-0.5">
                        <span>{item.categoryLabel[locale]}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-code text-[#8FA3C4] truncate">
                          {item.href}
                        </span>
                      </div>
                      <p className="text-sm font-medium text-[#F5F8FD] truncate">
                        {item.title}
                      </p>
                      <p className="text-xs text-[#8FA3C4] truncate mt-0.5">
                        {item.subtitle}
                      </p>
                    </div>
                    <ArrowRight
                      className={`relative z-10 w-4 h-4 shrink-0 transition-transform duration-200 ${
                        isActive
                          ? 'text-[#7FA6FF] translate-x-1'
                          : 'text-[#8FA3C4]/70'
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="px-4 sm:px-5 py-3.5 border-t border-white/10 bg-[#030916]/75 flex items-center justify-between gap-4 text-xs text-[#8FA3C4]">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => toggleLocale()}
              className="tap-press inline-flex items-center gap-1.5 min-h-[32px] text-[#7FA6FF] hover:text-[#F5F8FD] transition-colors cursor-pointer"
            >
              <Globe className="w-3.5 h-3.5" aria-hidden="true" />
              <span>
                {locale === 'ja' ? 'English に切り替え' : 'Switch to 日本語'}
              </span>
            </button>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => handleSelect('/contact')}
              className="tap-press min-h-[32px] text-[#7FA6FF] hover:text-[#F5F8FD] transition-colors cursor-pointer"
            >
              {locale === 'ja' ? 'お問い合わせへ' : 'Jump to Contact'}
            </button>
          </div>
          <span className="hidden sm:inline font-mono-code text-[11px] text-[#8FA3C4]/80">
            ↑↓ Enter · Esc
          </span>
        </div>
      </div>
    </div>
  );
}
