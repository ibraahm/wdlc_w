import { Matches } from 'class-validator';

/** A branch code is 6 lowercase letters/digits, e.g. `uswdlc` - the agent's permanent ID. */
export const IsBranchCode = (message: string) => Matches(/^[a-z0-9]{6}$/, { message });
