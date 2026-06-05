/*
 * ╔══════════════════════════════════════════════════════════════════════╗
 * ║  Phase 5.5·A3 shim                                                   ║
 * ║  Hand-written types retired — every shape below is a thin re-export  ║
 * ║  of a generated type from `./api-generated.ts` (sourced from         ║
 * ║  `../../../api/openapi.json` via `pnpm codegen`).                    ║
 * ║                                                                      ║
 * ║  Why a shim instead of switching every import to `api-generated.ts`? ║
 * ║  - 35 existing consumer files keep their imports unchanged           ║
 * ║  - Aliasing the verbose `components['schemas']['FooDto']` to `Foo`   ║
 * ║    keeps call sites readable                                         ║
 * ║  - String-literal unions (TierSlug, EventState, RsvpStatus…) stay    ║
 * ║    hand-written — they're more precise than OpenAPI's `enum: string` ║
 * ║    can express in places where the api side declares only            ║
 * ║    `@ApiProperty({ example: '…' })` without an explicit enum list    ║
 * ║                                                                      ║
 * ║  Rule of thumb for new code: import directly from `api-generated`    ║
 * ║  when you want the canonical shape; import from `api-types` when you ║
 * ║  want the precision-tightened version.                               ║
 * ╚══════════════════════════════════════════════════════════════════════╝
 */

import type { components } from './api-generated';

type S = components['schemas'];

// ── Catalog ──────────────────────────────────────────────────────────

export type TierSlug = 'free' | 'gathering' | 'occasion' | 'production' | 'marquee';

export interface TierFeatures {
  planning?: { maxMembers: number | null };
  invitees?: { maxInvitees: number | null; customQuestions: number | null };
  event?: { maxSegments: number | null };
  sharing?: {
    ads?: boolean;
    calendarExport?: boolean;
    emailReminders?: boolean;
    customSlug?: boolean;
    publicInviteLink?: boolean;
    analytics?: boolean;
    highlightReel?: boolean;
  };
  ai?: { perSegmentSuggestions?: boolean; copilot?: boolean };
  places?: { enabled?: boolean; quota?: number | null; vendorContactReveal?: boolean };
  budget?: { realTimeReconciliation?: boolean };
  branding?: { customSharePage?: boolean; whiteLabelSubdomain?: boolean };
  marquee?: {
    livestream?: boolean;
    ndaMode?: boolean;
    csvExport?: boolean;
    webhookApi?: boolean;
  };
  support?: { priority?: boolean };
}

/** Generated TierDto has `featureTemplate: Record<string, unknown>`; we override
 *  with the precise structured type. Same for AddonDto. */
export type Tier = Omit<S['TierDto'], 'featureTemplate' | 'currency' | 'slug'> & {
  slug: TierSlug;
  currency: 'NGN';
  featureTemplate: TierFeatures;
};
export type Addon = Omit<S['AddonDto'], 'currency' | 'featurePatch'> & {
  currency: 'NGN';
  featurePatch: Record<string, unknown>;
};

// ── Events ───────────────────────────────────────────────────────────

export type EventType =
  | 'wedding'
  | 'birthday'
  | 'offsite'
  | 'hangout'
  | 'conference'
  | 'reunion'
  | 'fundraiser'
  | 'other';

export type EventState =
  | 'draft'
  | 'payment_pending'
  | 'provisioned'
  | 'planning'
  | 'locked'
  | 'published'
  | 'past'
  | 'archived'
  | 'refunded';

/** Override eventType/state/tierSlug/features for precision over the generated
 *  `string`/`Record<string, unknown>` defaults. */
export type EventDto = Omit<
  S['EventResponseDto'],
  'eventType' | 'state' | 'tierSlug' | 'features'
> & {
  eventType: EventType;
  state: EventState;
  tierSlug: TierSlug | null;
  features: TierFeatures;
};

export type CreateEventDraftBody = Omit<S['CreateEventDraftDto'], 'eventType'> & {
  eventType: EventType;
};

// ── Payments ─────────────────────────────────────────────────────────

export type PaymentStatus = 'pending' | 'success' | 'failed' | 'reversed';

export type PaymentDto = Omit<S['PaymentDto'], 'purpose' | 'processor' | 'status'> & {
  purpose: 'tier' | 'addon' | 'tier_upgrade' | 'planner_hire';
  processor: 'paystack' | 'internal_free';
  status: PaymentStatus;
};

export type CreatePaymentIntentBody = Omit<S['CreatePaymentIntentDto'], 'tierSlug'> & {
  tierSlug: TierSlug;
  addonSlugs?: string[];
};

export type PaymentIntentResult = Omit<S['PaymentIntentResponseDto'], 'status'> & {
  status: 'success' | 'pending' | 'failed';
};

// ── Segments (planning room) ─────────────────────────────────────────

export type SegmentType =
  | 'date_time'
  | 'venue'
  | 'budget'
  | 'agenda'
  | 'guest_list'
  | 'roles'
  | 'theme'
  | 'travel'
  | (string & {});

export type SegmentState =
  | 'seeded'
  | 'open'
  | 'proposed'
  | 'objected'
  | 'converging'
  | 'single_remaining'
  | 'locked';

export type SegmentDto = Omit<S['SegmentResponseDto'], 'segmentType' | 'state'> & {
  segmentType: SegmentType;
  state: SegmentState;
};

// ── Proposals + objections (Phase 3b) ────────────────────────────────

export type UserRef = S['UserRefDto'];

export type ProposalState = 'live' | 'withdrawn' | 'eliminated' | 'winner';
export type ObjectionState = 'live' | 'withdrawn';

export interface ProposalPayload {
  summary: string;
  notes?: string;
  typed?: Record<string, unknown>;
}

export type ObjectionDto = Omit<S['ObjectionResponseDto'], 'state'> & {
  state: ObjectionState;
};

export type ProposalDto = Omit<S['ProposalResponseDto'], 'state' | 'payload' | 'objections'> & {
  state: ProposalState;
  payload: ProposalPayload;
  objections: ObjectionDto[];
};

export type SegmentDetailDto = SegmentDto & {
  proposals: ProposalDto[];
};

export type CreateProposalBody = S['CreateProposalDto'];
export type CreateObjectionBody = S['CreateObjectionDto'];
export type LockSegmentBody = S['LockSegmentDto'];

export interface UnlockSegmentBody {
  reason?: string;
}

// ── Custom segments (Phase 4b) ────────────────────────────────────────

export type CreateSegmentBody = S['CreateSegmentDto'];
// UpdateSegmentDto + ReorderSegmentsDto aren't in the generated schema by name
// (PartialType-derived); keep them hand-written for now.
export interface UpdateSegmentBody {
  title?: string;
  segmentType?: string;
  description?: string;
}
export interface ReorderSegmentsBody {
  orderedIds: string[];
}

// ── Publish + share (Phase 5a) ────────────────────────────────────────

export type PublishBlockerKind =
  | 'state_not_publishable'
  | 'no_scheduled_date'
  | 'no_segments'
  | 'unlocked_segments'
  | 'odd_voting_count';

export interface PublishBlocker {
  kind: PublishBlockerKind;
  message: string;
  details?: Record<string, unknown>;
}

export interface PublishReadiness {
  ready: boolean;
  blockers: PublishBlocker[];
  totalSegments: number;
  lockedSegments: number;
  votingMembers: number;
}

export type PublicDecisionDto = Omit<S['PublicDecisionDto'], 'value'> & {
  value: { summary?: string; notes?: string } | null;
};

export type PublicShareDto = Omit<S['PublicShareResponseDto'], 'state' | 'decisions' | 'brand'> & {
  state: 'published' | 'past';
  decisions: PublicDecisionDto[];
  brand: BrandDto | null;
};

// ── Planning members + invitations (Phase 4a) ─────────────────────────

export type PlanningRole = 'admin' | 'contributor' | 'observer';
export type InvitationStatus = 'pending' | 'accepted' | 'declined' | 'revoked' | 'expired';

export type PlanningMemberDto = Omit<S['PlanningMemberDto'], 'role'> & {
  role: PlanningRole;
};

export type EventInvitationDto = Omit<S['PlanningInvitationDto'], 'role' | 'status'> & {
  role: PlanningRole;
  status: InvitationStatus;
};

export type CreatedInvitationDto = Omit<
  S['InviteMemberResponseDto'],
  'role' | 'status'
> & {
  role: PlanningRole;
  status: InvitationStatus;
};

export type PublicInvitationDto = Omit<S['PublicInvitationDto'], 'role' | 'status'> & {
  role: PlanningRole;
  status: InvitationStatus;
};

export type InviteMemberBody = Omit<S['InviteMemberDto'], 'role'> & {
  role?: PlanningRole;
};

export interface UpdateMemberRoleBody {
  role: PlanningRole;
}

// ── Event invitees + RSVP (Phase 5b) ─────────────────────────────────

export type RsvpStatus = 'pending' | 'yes' | 'no' | 'maybe';

export type EventInviteeDto = Omit<S['InviteeAdminDto'], 'status'> & {
  status: RsvpStatus;
};

export type InviteeCounts = S['InviteeStatusCountsDto'];

export type AddInviteeOutcome = 'created' | 'updated' | 'skipped_existing' | 'invalid';

export type AddInviteeResult = Omit<S['AddInviteeResultDto'], 'outcome'> & {
  outcome: AddInviteeOutcome;
};

export type AddInviteesResponse = Omit<S['AddInviteesResponseDto'], 'results'> & {
  results: AddInviteeResult[];
};

export type AddInviteeBody = S['AddInviteeDto'];
export type BulkAddInviteesBody = S['BulkAddInviteesDto'];

export type SendInvitationsResult = S['SendInvitationsResponseDto'];

export interface SubmitRsvpBody {
  status: Exclude<RsvpStatus, 'pending'>;
  name?: string;
  customAnswers?: Record<string, string>;
}

export type PublicRsvpDto = Omit<S['PublicRsvpResponseDto'], 'invitee' | 'event'> & {
  invitee: Omit<S['PublicRsvpInviteeDto'], 'status'> & { status: RsvpStatus };
  event: Omit<S['PublicRsvpEventDto'], 'rsvpQuestions' | 'brand'> & {
    rsvpQuestions: RsvpQuestionDto[];
    brand: BrandDto | null;
  };
};

// ── Phase 5c · Custom RSVP questions (Occasion+) ─────────────────────

export type RsvpQuestionType = 'text' | 'select';

export type RsvpQuestionDto = Omit<S['RsvpQuestionDto'], 'type'> & {
  type: RsvpQuestionType;
};

export interface SetRsvpQuestionsBody {
  questions: RsvpQuestionDto[];
}

export type RsvpQuestionsResponse = Omit<S['RsvpQuestionsResponseDto'], 'questions'> & {
  questions: RsvpQuestionDto[];
};

// ── Phase 5c · Scheduled reminders (Gathering+) ──────────────────────

export type ReminderKind = 'rsvp_nudge' | 'event_tomorrow';
export type ReminderStatus =
  | 'scheduled'
  | 'sent'
  | 'cancelled'
  | 'failed'
  | 'skipped';

export type ScheduledReminderDto = S['ScheduledReminderDto'];

export type RemindersResponse = S['RemindersListResponseDto'];
export type CancelRemindersResponse = S['CancelRemindersResponseDto'];

// ── Phase 5c · Custom branding (Production+) ─────────────────────────

/** Generated BrandResponseDto marks every color/url field optional (?) because
 *  the api declares them with @ApiPropertyOptional. In practice the serializer
 *  always returns all 5 keys (just null when unset), so we strip the optional
 *  marker here — consumers want `string | null`, not `string | null | undefined`. */
export type BrandDto = Required<S['BrandResponseDto']>;

export interface UpdateBrandBody {
  color?: string | null;
  accentColor?: string | null;
  textColor?: string | null;
}

// ── Phase 7 · Reviews + ratings ──────────────────────────────────────

/** A single review row. Comment may be `null` when the viewer isn't entitled
 *  to see the raw text (only the reviewee + admins/creators get the full body;
 *  Phase 7·B visibility rule). */
export type EventReviewDto = S['EventReviewDto'];

export type EventReviewWithReviewerDto = S['EventReviewWithReviewerDto'];

/** Response from `GET /events/:id/reviews`. `isPrivileged=true` means the
 *  viewer is admin/creator and got every row; `false` means they got just
 *  their own row (or empty). The UI uses the flag to decide whether to
 *  render the full list or only the "you reviewed" card. */
export type EventReviewsListResponseDto = S['EventReviewsListResponseDto'];

export type ReviewGivenDto = S['ReviewGivenDto'];
export type ReviewReceivedDto = S['ReviewReceivedDto'];

export interface SubmitReviewBody {
  /** Integer 1-5; anything else is a 400 from the api. */
  rating: number;
  /** Optional free-form comment (≤2000 chars). */
  comment?: string;
}
