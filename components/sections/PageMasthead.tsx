'use client';

import React from 'react';
import { BlueVoiceHeading } from '@/components/brand/BlueVoiceHeading';
import { HorizonLine } from '@/components/brand/HorizonMark';
import { HorizonShaderCanvas } from '@/components/brand/HorizonShaderCanvas';
import type { LocalizedText } from '@/lib/i18n/types';

interface PageMastheadProps {
  kickerEn: string;
  kickerJa: string;
  jaPrefix?: string;
  jaBlue: string;
  jaSuffix?: string;
  enPrefix?: string;
  enBlue: string;
  enSuffix?: string;
  subtitle?: LocalizedText;
  children?: React.ReactNode;
}

export function PageMasthead({
  kickerEn,
  kickerJa,
  jaPrefix,
  jaBlue,
  jaSuffix,
  enPrefix,
  enBlue,
  enSuffix,
  subtitle,
  children,
}: PageMastheadProps) {
  return (
    <section
      data-hour="night"
      className="relative bg-night-sky text-[#F5F8FD] pt-32 pb-16 sm:pt-40 sm:pb-24 px-5 sm:px-10 lg:px-16 overflow-hidden"
    >
      <HorizonShaderCanvas variant="masthead" />
      <div
        className="pointer-events-none absolute inset-0 bg-night-dotgrid opacity-45"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-0 noise-overlay"
        aria-hidden="true"
      />

      <div className="relative z-10 mx-auto max-w-[1200px]">
        <BlueVoiceHeading
          kickerEn={kickerEn}
          kickerJa={kickerJa}
          as="h1"
          theme="night"
          jaPrefix={jaPrefix}
          jaBlue={jaBlue}
          jaSuffix={jaSuffix}
          enPrefix={enPrefix}
          enBlue={enBlue}
          enSuffix={enSuffix}
          subtitle={subtitle}
        />

        {children && <div className="mt-10">{children}</div>}
      </div>

      {/* Ground-level straight horizon hairline carrying first-light point */}
      <div className="pointer-events-none absolute bottom-0 inset-x-0 z-10" aria-hidden="true">
        <HorizonLine variant="night" />
      </div>
    </section>
  );
}
