'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  FileSpreadsheet,
  Pause,
  Play,
  PlusCircle,
  Radar,
  Upload,
} from 'lucide-react';
import {
  Banner,
  Button,
  FormField,
  Input,
  PageHeader,
  SectionHeader,
  Select,
  Textarea,
} from '@/components/admin/ui';
import { useAdminStore } from '@/components/admin/AdminStoreProvider';
import { useLocale } from '@/components/providers/LocaleProvider';
import { canEditLeadBot, useLeadBotStore } from '@/components/leadbot/LeadBotStoreProvider';
import {
  ConfidenceChip,
  EmptyState,
  StatusBadge,
  TierBadge,
} from '@/components/leadbot/kit';
import { LEADBOT_COPY } from '@/lib/leadbot/i18n';
import type { Prospect, SourceRun } from '@/lib/leadbot/types';

function PauseResumeControls({ run }: { run: SourceRun }) {
  const { toggleRunPaused } = useLeadBotStore();
  const { user } = useAdminStore();
  const editable = canEditLeadBot(user?.role);
  if (!editable || run.status === 'completed' || run.status === 'failed') {
    return <span className="text-xs text-[#8FA3C4]">—</span>;
  }
  const paused = run.status === 'paused';
  return (
    <Button size="sm" variant="secondary" onClick={() => toggleRunPaused(run.id)}>
      {paused ? <Play className="w-3 h-3" aria-hidden="true" /> : <Pause className="w-3 h-3" aria-hidden="true" />}
      <span>{paused ? 'Resume' : 'Pause'}</span>
    </Button>
  );
}

function ProspectCard({ prospect }: { prospect: Prospect }) {
  return (
    <Link
      href={`/leadbot/prospects/${prospect.id}`}
      className="block rounded-xl border border-[#D4E0F5] bg-white p-4 hover:border-[#2A6BFF] transition-colors space-y-2"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <TierBadge tier={prospect.tier} provisional={prospect.provisional} />
          <span className="font-semibold text-sm text-[#0A1530] truncate">
            {prospect.businessName}
          </span>
          <ConfidenceChip value={prospect.confidence} />
        </div>
        <StatusBadge status={prospect.status} />
      </div>
      <p className="text-xs text-[#5B6B86]">
        {prospect.region} · {prospect.segment} · Source: {prospect.sourceName} · {prospect.discoveredAt}
      </p>
      <p className="text-xs text-[#334666] line-clamp-2">{prospect.observationSentence.en}</p>
    </Link>
  );
}

export default function DiscoveryPage() {
  const { locale } = useLocale();
  const { user } = useAdminStore();
  const { state, triggerSourceRun, importCsvProspects } = useLeadBotStore();
  const editable = canEditLeadBot(user?.role);

  const countrySources = useMemo(
    () => state.sources.filter((s) => s.country === state.activeCountry),
    [state.sources, state.activeCountry]
  );

  const [selectedSource, setSelectedSource] = useState(countrySources[0]?.id ?? '');
  const [region, setRegion] = useState(
    state.activeCountry === 'DE' ? 'Berlin' : state.activeCountry === 'US' ? 'California' : 'Tokyo (関東)'
  );
  const [segment, setSegment] = useState('manufacturing');

  // CSV dropzone state
  const [licence, setLicence] = useState('CC-BY-4.0 / Public Registry');
  const [provenanceNote, setProvenanceNote] = useState('');
  const [csvText, setCsvText] = useState(
    '大和ファウンドリー株式会社,https://yamato-foundry.co.jp,manufacturing,Osaka (関西),info@yamato-foundry.co.jp'
  );
  const [csvError, setCsvError] = useState('');

  const effectiveSourceId =
    countrySources.some((s) => s.id === selectedSource)
      ? selectedSource
      : (countrySources[0]?.id ?? '');

  const countryRuns = useMemo(
    () => state.runs.filter((r) => r.country === state.activeCountry),
    [state.runs, state.activeCountry]
  );

  const discoveredProspects = useMemo(
    () =>
      state.prospects.filter(
        (p) => p.country === state.activeCountry && (p.status === 'discovered' || p.status === 'in_review')
      ),
    [state.prospects, state.activeCountry]
  );

  const handleQueueRun = (e: React.FormEvent) => {
    e.preventDefault();
    if (!effectiveSourceId) return;
    triggerSourceRun(effectiveSourceId, region, segment);
  };

  const handleCsvImport = (e: React.FormEvent) => {
    e.preventDefault();
    const lines = csvText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    const parsed = lines.map((line) => {
      const [businessName = '', websiteUrl = '', seg = 'manufacturing', reg = 'Tokyo (関東)', email = ''] =
        line.split(',').map((p) => p.trim());
      return { businessName, websiteUrl, segment: seg, region: reg, email };
    }).filter((r) => r.businessName.length > 0);

    void (async () => {
      const res = await importCsvProspects(parsed, licence, provenanceNote);
      if (!res.ok) {
        setCsvError(res.error ?? 'Import failed');
        return;
      }
      setCsvError('');
      setProvenanceNote('');
    })();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={`${locale === 'ja' ? LEADBOT_COPY.discoveryTitle.ja : LEADBOT_COPY.discoveryTitle.en} · ${state.activeCountry}`}
        description={locale === 'ja' ? LEADBOT_COPY.discoveryDesc.ja : LEADBOT_COPY.discoveryDesc.en}
        actions={
          <Link
            href="/leadbot/sources"
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg border border-[#C9D8F5] bg-white text-xs font-semibold text-[#0A1530] hover:bg-[#F5F8FD]"
          >
            <Radar className="w-3.5 h-3.5 text-[#2A6BFF]" aria-hidden="true" />
            <span>{locale === 'ja' ? 'ソース詳細管理' : 'Source health'}</span>
          </Link>
        }
      />

      {!editable && (
        <Banner tone="info">
          {locale === 'ja' ? LEADBOT_COPY.readOnlyWarning.ja : LEADBOT_COPY.readOnlyWarning.en}
        </Banner>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* StartRunForm */}
        <form
          onSubmit={handleQueueRun}
          className="lg:col-span-5 rounded-2xl border border-[#D4E0F5] bg-white p-5 space-y-4 shadow-[0_1px_2px_rgba(10,21,48,0.03)]"
        >
          <SectionHeader
            title={locale === 'ja' ? '探索ジョブ投入 (lb.discover)' : 'Start discovery run'}
            description={locale === 'ja' ? '地域 × セグメント × 承認済ソース' : 'Region × Segment × Source'}
          />

          <FormField label={locale === 'ja' ? 'ソース' : 'Source'} htmlFor="disc-source" required>
            <Select
              id="disc-source"
              value={effectiveSourceId}
              disabled={!editable}
              onChange={(e) => setSelectedSource(e.target.value)}
            >
              {countrySources.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.enabled ? 'enabled' : 'disabled'})
                </option>
              ))}
            </Select>
          </FormField>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormField label={locale === 'ja' ? '地域' : 'Region'} htmlFor="disc-region" required>
              <Input
                id="disc-region"
                value={region}
                disabled={!editable}
                onChange={(e) => setRegion(e.target.value)}
              />
            </FormField>
            <FormField label={locale === 'ja' ? '業種セグメント' : 'Segment'} htmlFor="disc-segment" required>
              <Select
                id="disc-segment"
                value={segment}
                disabled={!editable}
                onChange={(e) => setSegment(e.target.value)}
              >
                <option value="manufacturing">manufacturing</option>
                <option value="professional_office">professional_office</option>
                <option value="logistics">logistics</option>
                <option value="healthcare">healthcare</option>
                <option value="saas_b2b">saas_b2b</option>
              </Select>
            </FormField>
          </div>

          <Button type="submit" variant="primary" disabled={!editable || !effectiveSourceId} className="w-full">
            <PlusCircle className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{locale === 'ja' ? 'lb.discover ジョブを実行' : 'Queue lb.discover run'}</span>
          </Button>
        </form>

        {/* CsvImportDropzone */}
        <form
          onSubmit={handleCsvImport}
          className="lg:col-span-7 rounded-2xl border border-dashed border-[#9DB8ED] bg-white p-5 space-y-4 shadow-[0_1px_2px_rgba(10,21,48,0.03)]"
        >
          <SectionHeader
            title={locale === 'ja' ? '手動CSVインポート (ライセンス・出典記録必須)' : 'CSV import dropzone'}
            description={
              locale === 'ja'
                ? '1行あたり「社名,URL,セグメント,地域,窓口メール」形式で取り込みます。'
                : 'Manual CSV ingestion requiring licence and provenance note before queue creation.'
            }
          />
          {csvError && <Banner tone="danger">{csvError}</Banner>}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormField label="Licence" htmlFor="csv-licence" required>
              <Input
                id="csv-licence"
                value={licence}
                disabled={!editable}
                onChange={(e) => setLicence(e.target.value)}
                placeholder="CC-BY-4.0 / Open Directory"
              />
            </FormField>
            <FormField label="Provenance note" htmlFor="csv-prov" required>
              <Input
                id="csv-prov"
                value={provenanceNote}
                disabled={!editable}
                onChange={(e) => setProvenanceNote(e.target.value)}
                placeholder="e.g. Verified Osaka Chamber member export 2026-12"
              />
            </FormField>
          </div>

          <FormField
            label="CSV rows (company,url,segment,region,role_email)"
            htmlFor="csv-rows"
            required
          >
            <Textarea
              id="csv-rows"
              rows={3}
              disabled={!editable}
              value={csvText}
              onChange={(e) => setCsvText(e.target.value)}
              className="font-mono-code text-xs"
            />
          </FormField>

          <div className="flex items-center justify-between gap-3">
            <span className="inline-flex items-center gap-1.5 text-xs text-[#5B6B86]">
              <FileSpreadsheet className="w-3.5 h-3.5 text-[#2A6BFF]" aria-hidden="true" />
              <span>Personal-name emails are filtered automatically</span>
            </span>
            <Button type="submit" variant="secondary" disabled={!editable}>
              <Upload className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{locale === 'ja' ? 'CSV取り込み実行' : 'Import CSV rows'}</span>
            </Button>
          </div>
        </form>
      </div>

      {/* SourceRunTable */}
      <section className="space-y-3">
        <SectionHeader title={locale === 'ja' ? 'ソース実行履歴' : 'Source runs'} />
        {countryRuns.length === 0 ? (
          <EmptyState
            title="No source runs yet"
            description="Start a discovery run above or via Source health."
          />
        ) : (
          <div className="ui-table-viewport rounded-2xl border border-[#D4E0F5] bg-white overflow-hidden">
            <table className="ui-table w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-[#D4E0F5] bg-[#F5F8FD] text-[11px] font-semibold uppercase tracking-wider text-[#4C5E7D]">
                  <th className="px-4 py-3">Source</th>
                  <th className="px-4 py-3">Scope</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Circuit</th>
                  <th className="px-4 py-3">Created / Updated</th>
                  <th className="px-4 py-3">Errors</th>
                  <th className="px-4 py-3 text-right">Controls</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF3FB]">
                {countryRuns.map((run) => (
                  <tr key={run.id} className="hover:bg-[#F7FAFF]">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-[#0A1530]">{run.sourceName}</p>
                      <p className="font-mono-code text-[11px] text-[#7A8BA8]">{run.startedAt}</p>
                    </td>
                    <td className="px-4 py-3 text-xs text-[#3B4E6E]">
                      {run.region} × {run.segment}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={run.status} />
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={run.circuitState} />
                    </td>
                    <td className="px-4 py-3 font-mono-code text-xs tabular-nums">
                      +{run.createdCount} / ~{run.updatedCount}
                    </td>
                    <td className="px-4 py-3 font-mono-code text-xs tabular-nums">
                      {run.errorCount > 0 ? (
                        <span className="text-rose-600 font-semibold">{run.errorCount}</span>
                      ) : (
                        '0'
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <PauseResumeControls run={run} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Newly discovered prospects */}
      <section className="space-y-3">
        <SectionHeader
          title={locale === 'ja' ? '検出済み企業一覧' : 'Discovered & queued prospects'}
          description={locale === 'ja' ? 'クリックして詳細画面を開きます。' : 'Click any card to open full prospect detail.'}
        />
        {discoveredProspects.length === 0 ? (
          <EmptyState
            title="No newly discovered prospects"
            description="Run a source sync or import CSV rows to populate discovery."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {discoveredProspects.map((p) => (
              <ProspectCard key={p.id} prospect={p} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
