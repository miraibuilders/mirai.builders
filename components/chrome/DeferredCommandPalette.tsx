'use client';

import dynamic from 'next/dynamic';
import { useLocale } from '@/components/providers/LocaleProvider';

const CommandPalette = dynamic(
  () => import('@/components/chrome/CommandPalette').then((m) => m.CommandPalette),
  { ssr: false },
);

export function DeferredCommandPalette() {
  const { isCommandOpen } = useLocale();
  return isCommandOpen ? <CommandPalette /> : null;
}
