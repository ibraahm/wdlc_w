import { BadRequestException } from '@nestjs/common';
import { csvList, isoDate } from '../common/text.util';
import { parseJsonColumnLenient } from '../common/json-column';
import { enumOf } from '../common/enum-of';

/** The language a course is in, and a learner reads, unless they say otherwise. */
export const DEFAULT_LANGUAGE = 'en';

export const AUDIENCES = ['ALL', 'STATE', 'AGENT'] as const;
export const AUDIENCE = enumOf(AUDIENCES);

export const ASSIGN_REASONS = ['NEW_HIRE', 'ANNUAL', 'HAZARD', 'ROLE', 'REMEDIATION', 'OTHER'] as const;

export const EXCEPTION_TYPES = ['WAIVER', 'EXTENSION', 'EQUIVALENCY'] as const;
export const EXCEPTION_TYPE = enumOf(EXCEPTION_TYPES);
/** WAIVER and EQUIVALENCY take the learner out of the requirement; EXTENSION only moves the deadline to `expiresAt`. */
export const excuses = (exception: { type: string }): boolean =>
  exception.type === EXCEPTION_TYPE.WAIVER || exception.type === EXCEPTION_TYPE.EQUIVALENCY;

export const EXCEPTION_DECISIONS = ['APPROVED', 'REJECTED'] as const;
export const EXCEPTION_STATUS = enumOf(['PENDING', ...EXCEPTION_DECISIONS]);

export interface Question {
  q: string;
  options: string[];
  answer: number;
}

export const parseQuestions = (json: string): Question[] => {
  const parsed = parseJsonColumnLenient<unknown>(json, []);
  return Array.isArray(parsed) ? parsed : [];
};

/**
 * The form a branch code takes wherever training targets a branch (course and
 * resource `targetBranches`, assignment and exception `branchCode`): upper-case,
 * unlike the lower-case codes on agents and DD files.
 */
export const branchTarget = (branchCode: string): string => branchCode.toUpperCase();

export function matchesAudience(
  item: { audience: string; targetStates: string | null; targetBranches: string | null },
  branchCode: string | null,
  states: string[],
): boolean {
  if (item.audience === AUDIENCE.ALL) return true;
  if (item.audience === AUDIENCE.STATE) return csvList(item.targetStates).some((s) => states.includes(s));
  if (item.audience === AUDIENCE.AGENT) return !!branchCode && csvList(item.targetBranches).includes(branchTarget(branchCode));
  return false;
}

/** Assignments and exceptions target either one agent or a whole branch. */
export function targeting(agentId: string, branchCode: string | null) {
  return { OR: [{ agentId }, ...(branchCode ? [{ branchCode: branchTarget(branchCode) }] : [])] };
}

/** Translations of one course share a group; a course without one is its own group. */
export const translationGroupKey = (c: { translationGroup: string | null; id: string }): string => c.translationGroup || c.id;

/** What a learner attests to when acknowledging a course version: the course's own statement, else the standard one. */
export function ackStatement(
  course: { title: string; policyStatement: string | null },
  version: { version: number; effectiveAt: Date },
): string {
  return (
    course.policyStatement?.trim() ||
    `I have reviewed and understood the training and policy content of "${course.title}" (version ${version.version}, effective ${isoDate(version.effectiveAt)}).`
  );
}

export function isExceptionActive(e: { status: string; expiresAt: Date | null }, now: Date): boolean {
  return e.status === EXCEPTION_STATUS.APPROVED && (!e.expiresAt || e.expiresAt > now);
}

/** `undefined` = not supplied, `null` = cleared. */
export function parseDueAt(v: unknown): Date | null | undefined {
  if (v === undefined) return undefined;
  if (v === null || v === '') return null;
  const d = new Date(v as string);
  if (isNaN(d.getTime())) throw new BadRequestException('Invalid due date');
  return d;
}
