'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Check,
  Download,
  Edit3,
  Eye,
  MailCheck,
  PackageCheck,
  Play,
  X,
} from 'lucide-react';
import {
  Badge,
  Banner,
  Button,
  FormField,
  Input,
  Modal,
  PageHeader,
  Textarea,
} from '@/components/admin/ui';
import { useAdminStore } from '@/components/admin/AdminStoreProvider';
import { useLocale } from '@/components/providers/LocaleProvider';
import {
  canEditLeadBot,
  isAdminLeadBot,
  useLeadBotStore,
} from '@/components/leadbot/LeadBotStoreProvider';
import {
  Drawer,
  EmptyState,
  RoleGuard,
  StatusBadge,
} from '@/components/leadbot/kit';
import { LEADBOT_COPY } from '@/lib/leadbot/i18n';
import type { OutboundMessage } from '@/lib/leadbot/types';

type SendTab = 'review' | 'scheduled' | 'sent' | 'suppressed';

export default function SendsPage() {
  const { locale } = useLocale();
  const { user, pushToast } = useAdminStore();
  const {
    state,
    approveMessage,
    editMessageBody,
    rejectMessage,
    markMessagePosted,
    runDryRunSend,
  } = useLeadBotStore();

  const editable = canEditLeadBot(user?.role);
  const admin = isAdminLeadBot(user?.role);

  const [tab, setTab] = useState<SendTab>('review');
  const [drawerMsgId, setDrawerMsgId] = useState<string | null>(null);
  const [editMsg, setEditMsg] = useState<OutboundMessage | null>(null);
  const [editSubject, setEditSubject] = useState('');
  const [editBody, setEditBody] = useState('');
  const [rejectMsg, setRejectMsg] = useState<OutboundMessage | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  const countryMessages = useMemo(
    () => state.messages.filter((m) => m.country === state.activeCountry),
    [state.messages, state.activeCountry]
  );

  const filtered = useMemo(() => {
    return countryMessages.filter((m) => {
      if (tab === 'review') return m.status === 'pending_review';
      if (tab === 'scheduled') return m.status === 'scheduled' || m.status === 'approved';
      if (tab === 'sent') return m.status === 'sent';
      return m.status === 'suppressed' || m.status === 'failed' || m.status === 'rejected';
    });
  }, [countryMessages, tab]);

  const counts = useMemo(
    () => ({
      review: countryMessages.filter((m) => m.status === 'pending_review').length,
      scheduled: countryMessages.filter((m) => m.status === 'scheduled' || m.status === 'approved').length,
      sent: countryMessages.filter((m) => m.status === 'sent').length,
      suppressed: countryMessages.filter(
        (m) => m.status === 'suppressed' || m.status === 'failed' || m.status === 'rejected'
      ).length,
    }),
    [countryMessages]
  );

  const drawerMessage = countryMessages.find((m) => m.id === drawerMsgId) ?? null;

  const handleExportBundle = () => {
    const bundle = {
      exportedAt: new Date().toISOString(),
      country: state.activeCountry,
      messages: countryMessages.map((m) => ({
        id: m.id,
        prospect: m.prospectName,
        recipient: m.recipientEmail,
        channel: m.channel,
        status: m.status,
        approvalMode: m.approvalMode,
        approvedBy: m.approvedBy,
        gateDecisionJson: m.gateDecisionJson,
        consentRecord: m.consentRecord,
        rawEml: m.rawEml,
      })),
    };
    const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `leadbot-sends-evidence-${state.activeCountry}.zip.json`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast('success', 'Exported send evidence bundle');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={`${locale === 'ja' ? LEADBOT_COPY.sendsTitle.ja : LEADBOT_COPY.sendsTitle.en} (${state.activeCountry})`}
        description={locale === 'ja' ? LEADBOT_COPY.sendsDesc.ja : LEADBOT_COPY.sendsDesc.en}
        actions={
          <RoleGuard allowed={['admin']} fallback={null}>
            <Button variant="secondary" onClick={handleExportBundle}>
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Export evidence bundle</span>
            </Button>
          </RoleGuard>
        }
      />

      {!editable && (
        <Banner tone="info">
          {locale === 'ja' ? LEADBOT_COPY.readOnlyWarning.ja : LEADBOT_COPY.readOnlyWarning.en}
        </Banner>
      )}

      {/* Tabs */}
      <div role="tablist" aria-label="Send log status tabs" className="flex flex-wrap gap-2 border-b border-[#D7E3F7] pb-2">
        {(
          [
            ['review', `Review (${counts.review})`],
            ['scheduled', `Scheduled (${counts.scheduled})`],
            ['sent', `Sent (${counts.sent})`],
            ['suppressed', `Suppressed / Failed (${counts.suppressed})`],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            role="tab"
            type="button"
            aria-selected={tab === key}
            onClick={() => setTab(key)}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
              tab === key
                ? 'bg-[#0A1530] text-white'
                : 'text-[#4C5E7D] hover:text-[#0A1530] hover:bg-[#EEF3FB]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* MessageTable */}
      {filtered.length === 0 ? (
        <EmptyState
          title="No messages in this tab"
          description="Messages move across tabs as they are approved, dry-run dispatched, or suppressed."
        />
      ) : (
        <div className="ui-table-viewport rounded-2xl border border-[#D4E0F5] bg-white overflow-hidden">
          <table className="ui-table w-full text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-[#D4E0F5] bg-[#F5F8FD] text-[11px] font-semibold uppercase tracking-wider text-[#4C5E7D]">
                <th className="px-4 py-3">Prospect & Subject</th>
                <th className="px-4 py-3">Channel</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Scheduled / Sent</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF3FB]">
              {filtered.map((msg) => (
                <tr key={msg.id} className="hover:bg-[#F7FAFF]">
                  <td className="px-4 py-3">
                    <Link
                      href={`/leadbot/prospects/${msg.prospectId}`}
                      className="font-semibold text-[#0A1530] hover:text-[#1F55D6]"
                    >
                      {msg.prospectName}
                    </Link>
                    <p className="text-xs text-[#334666] truncate max-w-md">{msg.subject}</p>
                    <p className="font-mono-code text-[11px] text-[#7A8BA8]">{msg.recipientEmail}</p>
                  </td>
                  <td className="px-4 py-3">
                    <Badge tone="neutral">{msg.channel}</Badge>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-col gap-1 items-start">
                      <StatusBadge status={msg.status} />
                      <span className="font-mono-code text-[10px] text-[#7A8BA8]">
                        mode: {msg.approvalMode}
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-3 font-mono-code text-xs text-[#5B6B86] whitespace-nowrap">
                    {msg.sentAt ?? msg.scheduledFor}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setDrawerMsgId(msg.id)}
                      >
                        <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Inspect</span>
                      </Button>
                      {editable && msg.status === 'pending_review' && (
                        <>
                          <Button
                            size="sm"
                            variant="primary"
                            onClick={() => approveMessage(msg.id)}
                          >
                            <Check className="w-3 h-3" aria-hidden="true" />
                            <span>Approve</span>
                          </Button>
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => {
                              setEditMsg(msg);
                              setEditSubject(msg.subject);
                              setEditBody(msg.renderedBody);
                            }}
                          >
                            <Edit3 className="w-3 h-3" aria-hidden="true" />
                            <span>Edit</span>
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => {
                              setRejectMsg(msg);
                              setRejectReason('');
                            }}
                          >
                            <X className="w-3 h-3" aria-hidden="true" />
                            <span>Reject</span>
                          </Button>
                        </>
                      )}
                      {editable && msg.channel === 'letter' && msg.status === 'scheduled' && (
                        <Button
                          size="sm"
                          variant="primary"
                          onClick={() => markMessagePosted(msg.id)}
                        >
                          <PackageCheck className="w-3 h-3" aria-hidden="true" />
                          <span>Mark posted</span>
                        </Button>
                      )}
                      {admin &&
                        msg.channel === 'email' &&
                        (msg.status === 'scheduled' || msg.status === 'pending_review') && (
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => runDryRunSend(msg.id)}
                          >
                            <Play className="w-3 h-3" aria-hidden="true" />
                            <span>Dry-run send</span>
                          </Button>
                        )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* MessageDetailDrawer */}
      <Drawer
        open={Boolean(drawerMessage)}
        onClose={() => setDrawerMsgId(null)}
        title={drawerMessage ? `${drawerMessage.prospectName} · ${drawerMessage.channel}` : ''}
        description={drawerMessage?.subject}
        footer={
          drawerMessage && editable ? (
            <>
              <Button variant="secondary" onClick={() => setDrawerMsgId(null)}>
                Close
              </Button>
              {drawerMessage.status === 'pending_review' && (
                <Button
                  variant="primary"
                  onClick={() => {
                    approveMessage(drawerMessage.id);
                    setDrawerMsgId(null);
                  }}
                >
                  <MailCheck className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Approve</span>
                </Button>
              )}
            </>
          ) : undefined
        }
      >
        {drawerMessage && (
          <div className="space-y-5 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={drawerMessage.status} />
              <Badge tone="neutral">approval_mode: {drawerMessage.approvalMode}</Badge>
              {drawerMessage.approvedBy && (
                <Badge tone="success">by {drawerMessage.approvedBy}</Badge>
              )}
            </div>

            <div className="space-y-1.5">
              <p className="font-semibold text-[#0A1530]">Rendered message body</p>
              <pre className="whitespace-pre-wrap rounded-xl border border-[#DCE6F8] bg-[#F7FAFF] p-3.5 font-sans text-xs text-[#1B2B4B] leading-relaxed">
                {drawerMessage.renderedBody}
              </pre>
            </div>

            <div className="space-y-1.5">
              <p className="font-semibold text-[#0A1530]">Raw .eml / SMTP payload</p>
              <pre className="whitespace-pre-wrap rounded-xl bg-[#040C1E] text-[#DCE7FA] p-3.5 font-mono-code text-[11px] overflow-x-auto">
                {drawerMessage.rawEml}
              </pre>
            </div>

            <div className="space-y-1.5">
              <p className="font-semibold text-[#0A1530]">Gate decision JSON</p>
              <pre className="whitespace-pre-wrap rounded-xl border border-[#DCE6F8] bg-[#F8FAFE] p-3 font-mono-code text-[11px] text-[#334666]">
                {JSON.stringify(drawerMessage.gateDecisionJson, null, 2)}
              </pre>
            </div>

            <div className="space-y-1.5">
              <p className="font-semibold text-[#0A1530]">Consent record</p>
              <div className="rounded-xl border border-[#DCE6F8] p-3 text-[#334666]">
                Basis: <strong>{drawerMessage.consentRecord.basis}</strong> · Source:{' '}
                {drawerMessage.consentRecord.sourceUrl} · Verified: {drawerMessage.consentRecord.verifiedAt}
              </div>
            </div>

            <div className="space-y-1.5">
              <p className="font-semibold text-[#0A1530]">Events timeline</p>
              <ul className="divide-y divide-[#EEF3FB] rounded-xl border border-[#DCE6F8]">
                {drawerMessage.events.map((ev) => (
                  <li key={ev.id} className="px-3 py-2 flex items-center justify-between gap-2">
                    <span>
                      <strong className="uppercase font-mono-code mr-1.5">{ev.type}</strong>
                      {ev.note}
                    </span>
                    <span className="font-mono-code text-[10px] text-[#7A8BA8]">{ev.at}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </Drawer>

      {/* EditAction Modal */}
      <Modal
        open={Boolean(editMsg)}
        onClose={() => setEditMsg(null)}
        title="Edit message body"
        description="Saving resets approval_mode to pending_review."
        maxWidth="max-w-xl"
        footer={
          <>
            <Button variant="secondary" onClick={() => setEditMsg(null)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              onClick={() => {
                if (editMsg) {
                  editMessageBody(editMsg.id, editSubject, editBody);
                  setEditMsg(null);
                }
              }}
            >
              Save changes
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <FormField label="Subject" htmlFor="ed-msg-subj" required>
            <Input
              id="ed-msg-subj"
              value={editSubject}
              onChange={(e) => setEditSubject(e.target.value)}
            />
          </FormField>
          <FormField label="Body" htmlFor="ed-msg-body" required>
            <Textarea
              id="ed-msg-body"
              rows={8}
              value={editBody}
              onChange={(e) => setEditBody(e.target.value)}
              className="font-mono-code text-xs"
            />
          </FormField>
        </div>
      </Modal>

      {/* RejectAction Modal */}
      <Modal
        open={Boolean(rejectMsg)}
        onClose={() => setRejectMsg(null)}
        title="Reject queued message"
        footer={
          <>
            <Button variant="secondary" onClick={() => setRejectMsg(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              disabled={!rejectReason.trim()}
              onClick={() => {
                if (rejectMsg && rejectReason.trim()) {
                  rejectMessage(rejectMsg.id, rejectReason.trim());
                  setRejectMsg(null);
                }
              }}
            >
              Reject message
            </Button>
          </>
        }
      >
        <FormField label="Rejection reason" htmlFor="rj-msg-reason" required>
          <Input
            id="rj-msg-reason"
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            placeholder="Tone adjustment required / duplicate campaign"
          />
        </FormField>
      </Modal>
    </div>
  );
}
