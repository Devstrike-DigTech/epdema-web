'use client';

import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, MailCheck, Send, X } from 'lucide-react';

import { api, ApiError } from '@/lib/api-client';
import { useSession } from '@/lib/auth-client';
import { useRealtime } from '@/lib/use-realtime';
import type {
  CreatedInvitationDto,
  EventDto,
  EventInvitationDto,
  PlanningMemberDto,
  PlanningRole,
} from '@/lib/api-types';
import { formatDate } from '@/lib/format';
import { Eyebrow } from '@/components/brand';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Segmented } from '@/components/ui/segmented';
import { useDialog } from '@/components/dialog-provider';
import { InviteForm } from '@/components/members/invite-form';
import { RolePill } from '@/components/members/role-pill';
import { ShareLinkPanel } from '@/components/members/share-link-panel';

export default function MembersPage() {
  const params = useParams<{ id: string }>();
  const { data: session } = useSession();
  const [event, setEvent] = useState<EventDto | null>(null);
  const [members, setMembers] = useState<PlanningMemberDto[] | null>(null);
  const [invitations, setInvitations] = useState<EventInvitationDto[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { confirm } = useDialog();

  const [resendingId, setResendingId] = useState<string | null>(null);
  const [recentlyResent, setRecentlyResent] = useState<string | null>(null);

  const me = members?.find((m) => m.userId === session?.user.id);
  const isAdmin = me?.role === 'admin';

  const fetchAll = useCallback(async () => {
    if (!params.id) return;
    try {
      const [e, m] = await Promise.all([
        api<EventDto>(`/events/${params.id}`),
        api<PlanningMemberDto[]>(`/events/${params.id}/members`),
      ]);
      setEvent(e);
      setMembers(m);
      // Invitations are admin-only; swallow 403/404 silently for non-admins.
      try {
        const i = await api<EventInvitationDto[]>(`/events/${params.id}/members/invitations`);
        setInvitations(i);
      } catch {
        setInvitations([]);
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load members');
    }
  }, [params.id]);

  useEffect(() => {
    void fetchAll();
  }, [fetchAll]);

  // Realtime: refetch when any member-level change happens in this event
  // (acceptance, role change, removal, new invitation, revoke). Server
  // broadcasts `event.changed` after every MembersService mutation.
  useRealtime({
    eventId: params.id,
    onEventChanged: () => void fetchAll(),
  });

  async function handleRoleChange(memberId: string, role: PlanningRole) {
    try {
      const updated = await api<PlanningMemberDto>(
        `/events/${params.id}/members/${memberId}/role`,
        { method: 'PATCH', body: { role } },
      );
      setMembers((prev) =>
        prev?.map((m) => (m.id === memberId ? updated : m)) ?? null,
      );
    } catch (err) {
      await confirm({
        kind: 'error',
        title: "Couldn't change role",
        description: err instanceof ApiError ? err.message : 'Unknown error',
        hideCancel: true,
        confirmLabel: 'OK',
      } as never);
    }
  }

  async function handleRemove(member: PlanningMemberDto) {
    const ok = await confirm({
      kind: 'destructive',
      title: `Remove ${member.user.name || member.user.email}?`,
      description:
        "They'll lose access to this planning room immediately. " +
        "Their past proposals and objections stay in place for the audit log.",
      confirmLabel: 'Remove',
      cancelLabel: 'Keep them',
    });
    if (!ok) return;
    try {
      await api(`/events/${params.id}/members/${member.id}`, { method: 'DELETE' });
      setMembers((prev) => prev?.filter((m) => m.id !== member.id) ?? null);
    } catch (err) {
      await confirm({
        kind: 'error',
        title: "Couldn't remove",
        description: err instanceof ApiError ? err.message : 'Unknown error',
        hideCancel: true,
        confirmLabel: 'OK',
      } as never);
    }
  }

  async function handleRevoke(inv: EventInvitationDto) {
    const ok = await confirm({
      kind: 'destructive',
      title: `Revoke invitation to ${inv.email}?`,
      description: "The link in their email will stop working immediately.",
      confirmLabel: 'Revoke',
    });
    if (!ok) return;
    try {
      await api(`/events/${params.id}/members/invitations/${inv.id}`, { method: 'DELETE' });
      setInvitations((prev) => prev?.filter((i) => i.id !== inv.id) ?? null);
    } catch (err) {
      await confirm({
        kind: 'error',
        title: "Couldn't revoke",
        description: err instanceof ApiError ? err.message : 'Unknown error',
        hideCancel: true,
        confirmLabel: 'OK',
      } as never);
    }
  }

  /**
   * Resend re-issues the invitation with a fresh token + reset expiry.
   * Backend upsert handles the dedup — same email, same event, but the email
   * link in their inbox just changes. We surface the new acceptUrl + email
   * status the same way the initial invite flow does.
   */
  async function handleResend(inv: EventInvitationDto) {
    setResendingId(inv.id);
    try {
      const reissued = await api<CreatedInvitationDto>(
        `/events/${params.id}/members/invitations`,
        { method: 'POST', body: { email: inv.email, role: inv.role } },
      );

      // Replace the old row with the new one (same id since it's an upsert).
      setInvitations((prev) =>
        prev?.map((i) => (i.id === reissued.id ? reissued : i)) ?? null,
      );

      if (reissued.emailSent) {
        // Brief visual confirmation on the tile, then revert.
        setRecentlyResent(reissued.id);
        setTimeout(() => setRecentlyResent((curr) => (curr === reissued.id ? null : curr)), 2400);
      } else {
        // Same fallback UX as the initial invite — show the link in a modal.
        await confirm({
          kind: 'warning',
          title: "Email didn't send — share the link",
          description: (
            <ShareLinkPanel
              url={reissued.acceptUrl}
              note={
                <span>
                  Resend couldn't deliver to <strong>{reissued.email}</strong>
                  {reissued.emailError ? ` (${reissued.emailError})` : ''}. Copy the link below and
                  share it via WhatsApp / Slack / SMS / etc.
                </span>
              }
            />
          ),
          hideCancel: true,
          confirmLabel: 'Done',
        } as never);
      }
    } catch (err) {
      await confirm({
        kind: 'error',
        title: "Couldn't resend",
        description: err instanceof ApiError ? err.message : 'Unknown error',
        hideCancel: true,
        confirmLabel: 'OK',
      } as never);
    } finally {
      setResendingId(null);
    }
  }

  if (error) {
    return (
      <div className="space-y-6">
        <Link href={`/events/${params.id}`} className="link inline-flex items-center gap-1 font-sans text-sm">
          <ArrowLeft className="h-4 w-4" /> Back to event
        </Link>
        <div className="rounded border border-danger/30 bg-danger/5 px-4 py-3 font-sans text-sm text-danger">
          {error}
        </div>
      </div>
    );
  }

  if (!event || !members) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-6 w-40" />
        <Skeleton className="h-12 w-2/3" />
        <Skeleton className="h-40" />
      </div>
    );
  }

  // Even-count rule advisory (only contributors + admins count; observers don't).
  const votingCount = members.filter((m) => m.role !== 'observer').length;
  const evenWarning = votingCount > 0 && votingCount % 2 !== 0;

  return (
    <div className="mx-auto max-w-3xl space-y-10">
      <Link href={`/events/${params.id}`} className="link inline-flex items-center gap-1 font-sans text-sm">
        <ArrowLeft className="h-4 w-4" /> Back to event
      </Link>

      <header>
        <Eyebrow>Planning members · {event.title}</Eyebrow>
        <h1 className="font-sans text-4xl font-bold tracking-tight">Who's deciding</h1>
        <p className="mt-3 max-w-xl font-serif text-md text-ink-soft">
          Planning members propose, object, and lock segments together. Event invitees
          (who get the final RSVP after publish) are managed separately.
        </p>
      </header>

      {evenWarning && (
        <div className="rounded-md border border-warning/30 bg-warning/5 p-4 font-sans text-sm text-warning-ink">
          <strong>Heads up.</strong> You have {votingCount} voting members. The decision
          protocol works best with an even count to avoid lopsided objection dynamics.
          Add one more — or set someone to Observer so they don't count toward voting.
        </div>
      )}

      {isAdmin && (
        <section>
          <InviteForm
            eventId={params.id}
            onInvited={(inv) => setInvitations((prev) => [inv, ...(prev ?? [])])}
          />
        </section>
      )}

      <section>
        <h2 className="mb-4 font-sans text-xl font-bold text-ink">
          Members <span className="font-normal text-ink-muted">({members.length})</span>
        </h2>
        <ul className="divide-y divide-rule rounded-md border border-rule bg-bg">
          {members.map((m) => (
            <li key={m.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
              <div className="min-w-0">
                <p className="font-sans text-md font-medium text-ink">
                  {m.user.name || m.user.email}
                  {m.userId === session?.user.id && (
                    <span className="ml-2 font-normal text-accent-ink">(you)</span>
                  )}
                </p>
                {m.user.name && (
                  <p className="font-sans text-sm text-ink-muted">{m.user.email}</p>
                )}
                <p className="mt-1 font-sans text-xs text-ink-muted">
                  Joined {formatDate(m.joinedAt)}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {isAdmin && m.userId !== session?.user.id ? (
                  <Segmented
                    ariaLabel="Change role"
                    value={m.role}
                    onChange={(role) => void handleRoleChange(m.id, role)}
                    options={[
                      { value: 'admin', label: 'Admin' },
                      { value: 'contributor', label: 'Contributor' },
                      { value: 'observer', label: 'Observer' },
                    ]}
                  />
                ) : (
                  <RolePill role={m.role} />
                )}
                {isAdmin && m.userId !== session?.user.id && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => void handleRemove(m)}
                    aria-label={`Remove ${m.user.name || m.user.email}`}
                    title="Remove"
                  >
                    <X className="h-4 w-4" />
                  </Button>
                )}
              </div>
            </li>
          ))}
        </ul>
      </section>

      {isAdmin && invitations !== null && invitations.length > 0 && (
        <section>
          <h2 className="mb-4 font-sans text-xl font-bold text-ink">
            Pending invitations <span className="font-normal text-ink-muted">({invitations.length})</span>
          </h2>
          <ul className="divide-y divide-rule rounded-md border border-rule bg-bg">
            <AnimatePresence initial={false}>
              {invitations.map((inv) => (
                <motion.li
                  key={inv.id}
                  layout
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0, x: 4 }}
                  className="flex flex-wrap items-center justify-between gap-3 p-4"
                >
                  <div className="min-w-0">
                    <p className="inline-flex items-center gap-2 font-sans text-md text-ink">
                      <MailCheck className="h-4 w-4 text-ink-muted" /> {inv.email}
                    </p>
                    <p className="mt-1 font-sans text-xs text-ink-muted">
                      Invited as {inv.role} · expires {formatDate(inv.expiresAt)}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <AnimatePresence mode="wait" initial={false}>
                      {recentlyResent === inv.id ? (
                        <motion.span
                          key="ok"
                          initial={{ opacity: 0, scale: 0.92 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0, scale: 0.92 }}
                          className="rounded-full bg-success/10 px-2 py-0.5 font-sans text-xs font-medium text-success-ink"
                        >
                          ✓ Resent
                        </motion.span>
                      ) : (
                        <motion.div
                          key="btn"
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          exit={{ opacity: 0 }}
                        >
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => void handleResend(inv)}
                            loading={resendingId === inv.id}
                            aria-label={`Resend invitation to ${inv.email}`}
                          >
                            <Send className="h-3.5 w-3.5" /> Resend
                          </Button>
                        </motion.div>
                      )}
                    </AnimatePresence>
                    <Button variant="ghost" size="sm" onClick={() => void handleRevoke(inv)}>
                      <X className="h-3.5 w-3.5" /> Revoke
                    </Button>
                  </div>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        </section>
      )}
    </div>
  );
}
