/**
 * What part of the agent network an admin may see. Full admins are
 * unrestricted; a regional officer is limited to their office (its DD files,
 * the states it covers, and the branches of its files). An officer with no
 * office sees nothing - which is why "no office" is never represented by a
 * null office id here: null would match office-less records and leak them.
 */
export class RegionScope {
  private branchCodesLoading?: Promise<string[]>;

  private constructor(
    readonly restricted: boolean,
    private readonly officeId: string | null,
    private readonly states: string[],
    private readonly loadBranchCodes: (officeId: string) => Promise<string[]>,
  ) {}

  static unrestricted(): RegionScope {
    return new RegionScope(false, null, [], async () => []);
  }

  /** `officeId` null = an officer who is not assigned to an (existing) office. */
  static forOffice(officeId: string | null, states: string[], loadBranchCodes: (officeId: string) => Promise<string[]>): RegionScope {
    return new RegionScope(true, officeId, states, loadBranchCodes);
  }

  /** Whether a single record owned by `regionalOfficeId` is visible. */
  allows(regionalOfficeId: string | null): boolean {
    return !this.restricted || (this.officeId !== null && regionalOfficeId === this.officeId);
  }

  /** Prisma `where` fragment for a model with a `regionalOfficeId` column. */
  officeWhere(): { regionalOfficeId?: string | { in: string[] } } {
    if (!this.restricted) return {};
    return { regionalOfficeId: this.officeId ?? { in: [] } };
  }

  /** Prisma `where` fragment limiting a state column to the office's states. */
  stateWhere<K extends string>(column: K): Partial<Record<K, { in: string[] }>> {
    if (!this.restricted) return {};
    return { [column]: { in: this.states } } as Record<K, { in: string[] }>;
  }

  /** Branch codes of the office's DD files; null when unrestricted. */
  async branchCodes(): Promise<string[] | null> {
    if (!this.restricted) return null;
    const officeId = this.officeId;
    if (officeId === null) return [];
    return (this.branchCodesLoading ??= this.loadBranchCodes(officeId));
  }

  /** Prisma `where` fragment for a model with a `branchCode` column. */
  async branchWhere(): Promise<{ branchCode?: { in: string[] } }> {
    const codes = await this.branchCodes();
    return codes ? { branchCode: { in: codes } } : {};
  }
}
