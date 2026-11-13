// The quick-check (math challenge) contract between a form in the browser,
// the app's own challenge route, and the backend that issues and checks it.

export type Challenge = {
  question: string;
  token: string;
  expiresAt: string;
};

/** The app route that relays a fresh challenge; mounted at app/api/human-verification/challenge/route.ts. */
export const challengeUrl = (context: string) =>
  `/api/human-verification/challenge?context=${encodeURIComponent(context)}`;

// The names the backend reads the solved challenge from, in a JSON body or as form fields.
export const HV_TOKEN_FIELD = 'humanVerificationToken';
export const HV_ANSWER_FIELD = 'humanVerificationAnswer';

export type HumanVerificationFields = {
  [HV_TOKEN_FIELD]?: string;
  [HV_ANSWER_FIELD]?: string;
};

export const humanVerificationFields = (token: string | undefined, answer: string | undefined): HumanVerificationFields => ({
  [HV_TOKEN_FIELD]: token,
  [HV_ANSWER_FIELD]: answer,
});
