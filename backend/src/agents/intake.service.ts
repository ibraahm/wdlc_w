import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { FormService, IntakeForm } from '../cms/form.service';
import { MailService } from '../common/mail.service';
import { RequestMeta } from '../common/request-meta.decorator';
import { HumanVerifiedDto } from '../common/dto/human-verified.dto';
import { CreateApplicationDto } from './dto/application.dto';

const AGENT_APPLICATION_FORM: IntakeForm = {
  slug: 'agent-application',
  name: 'Agent Application',
  description: 'Public "Become an Agent" lead form.',
};

type Answers = Record<string, string>;

const yesNo = (value: boolean | undefined): string => (value ? 'Yes' : 'No');

/** A choice with its free-text detail: "Other: Somali radio" when the applicant picked "Other". */
const withDetail = (choice?: string, detail?: string): string | undefined =>
  choice && detail?.trim() ? `${choice}: ${detail.trim()}` : choice;

const oneLineAddress = (street?: string, city?: string, state?: string, zip?: string, country?: string): string =>
  [street, [city, state, zip].filter(Boolean).join(', '), country].filter(Boolean).join(' · ');

/** Keeps the answers that were given, trimmed, in the order they are listed. */
function answered(fields: Record<string, string | undefined>): Answers {
  const out: Answers = {};
  for (const [key, value] of Object.entries(fields)) {
    const text = value?.trim();
    if (text) out[key] = text;
  }
  return out;
}

/**
 * The website's "Become an Agent" application. It is filed in the Submissions
 * inbox under its own form; nothing else is done with it.
 *
 * The stored keys are what the inbox shows (it turns `businessType` into
 * "Business Type") and `name` / `email` are the keys it reads to title a
 * submission and to reply. The signer's IP and browser go to the submission's
 * own columns, which the inbox does not display.
 */
@Injectable()
export class IntakeService {
  private readonly logger = new Logger(IntakeService.name);

  constructor(private forms: FormService, private mail: MailService) {}

  async submitAgentApplication(dto: Omit<CreateApplicationDto, keyof HumanVerifiedDto>, meta: RequestMeta) {
    if (dto.currentlyProvides && !dto.currentProvider?.trim()) {
      throw new BadRequestException('Current money transfer company name is required.');
    }
    if (dto.providedPast && !dto.pastProvider?.trim()) {
      throw new BadRequestException('Previous money transfer company name is required.');
    }
    if (!dto.signatureConsent || !dto.signatureName?.trim()) {
      throw new BadRequestException('Electronic signature is required.');
    }

    const data = answered({
      name: `${dto.firstName} ${dto.lastName}`,
      email: dto.email,
      phone: dto.businessPhone,
      applicantType: dto.applicantType === 'INDIVIDUAL' ? 'Individual' : 'Business',
      company: dto.company,
      businessType: withDetail(dto.businessType, dto.businessTypeOther),
      address: oneLineAddress(dto.businessStreet, dto.businessCity, dto.businessState, dto.businessZip, dto.businessCountry),
      productsOffered: dto.productsOffered,
      anticipatedDollarVolume: dto.anticipatedDollarVolume,
      monthlyVolume: dto.monthlyVolume,
      totalLocations: dto.totalLocations,
      currentlyProvidesMoneyTransfer: yesNo(dto.currentlyProvides),
      currentProvider: dto.currentlyProvides ? withDetail(dto.currentProvider, dto.currentProviderOther) : undefined,
      providedMoneyTransferBefore: yesNo(dto.providedPast),
      pastProvider: dto.providedPast ? withDetail(dto.pastProvider, dto.pastProviderOther) : undefined,
      declinedOrCancelledBefore: yesNo(dto.declinedBefore),
      declinedExplanation: dto.declinedBefore ? dto.declinedExplain : undefined,
      preferredLanguage: withDetail(dto.preferredLanguage, dto.preferredLanguageOther),
      howFound: withDetail(dto.howFound, dto.howFoundOther),
      comments: dto.comments,
      signedBy: dto.signatureName,
      signerTitle: dto.signatureTitle,
      signatureConsent: dto.signatureConsentText,
    });

    // The browser-reported user agent is preferred: the one on the request is
    // the website's server-to-server hop ("node").
    const result = await this.forms.submitIntake(AGENT_APPLICATION_FORM, data, {
      ip: meta.ip,
      userAgent: dto.signatureUserAgent?.trim() || meta.userAgent,
    });

    if (!result.duplicate) {
      try {
        await this.mail.sendAgentApplicationNotification({
          submissionId: result.id,
          applicantName: data.name,
          businessName: data.company ?? null,
          email: data.email,
          phone: data.phone,
          address: data.address,
          businessType: data.businessType ?? null,
          anticipatedVolume: data.anticipatedDollarVolume ?? data.monthlyVolume ?? null,
        });
      } catch (err) {
        this.logger.error(
          `agent application notification failed: id=${result.id} message=${err instanceof Error ? err.message : String(err)}`,
        );
      }
    }

    return { ok: true, id: result.id };
  }
}
