import { BadRequestException, UnauthorizedException } from '@nestjs/common';
import { OAuth2Client } from 'google-auth-library';

/**
 * Checks a Google ID token (signature, audience, issuer, expiry) and returns
 * its verified email, lower-cased. Google is only ever an identity proof for
 * an account that already exists; it never creates one.
 */
export async function verifiedGoogleEmail(clientId: string, credential: string): Promise<string> {
  if (!clientId) throw new BadRequestException('Google sign-in is not enabled');
  if (!credential) throw new BadRequestException('Missing Google credential');

  let email: string | undefined;
  let emailVerified = false;
  try {
    const ticket = await new OAuth2Client(clientId).verifyIdToken({ idToken: credential, audience: clientId });
    const payload = ticket.getPayload();
    email = payload?.email?.toLowerCase();
    emailVerified = payload?.email_verified === true;
  } catch {
    throw new UnauthorizedException('Could not verify Google sign-in');
  }
  if (!email || !emailVerified) throw new UnauthorizedException('Your Google email is not verified');
  return email;
}
