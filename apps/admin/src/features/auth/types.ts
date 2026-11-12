export type HumanVerification = {
  humanVerificationToken?: string;
  humanVerificationAnswer?: string;
};

// A correct password (or Google sign-in) never yields a session directly: 2FA is
// mandatory, so the backend returns a short-lived ticket for the code step, or
// for enrollment if the admin hasn't set up an authenticator yet.
export type MfaStepUp = { mfaRequired: true; ticket: string } | { mfaSetupRequired: true; ticket: string };

export type MfaStage = 'mfa' | 'enroll';
