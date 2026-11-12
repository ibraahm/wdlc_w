import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';
import { BRAND_ADDRESS_KEY, BRAND_LOGO_KEY, BrandAssets, dataUrlToBuffer } from '../common/brand-assets.service';
import { SiteSettingsStore } from '../common/site-settings.store';
import { buildCertificatePdf, DEFAULT_CERT_LAYOUT, type CertificateData, type CertLayout } from './certificate';

const TEMPLATE_KEY = 'cert.templateImage';
const LAYOUT_KEY = 'cert.layout';
const courseOverrideKey = (courseId: string) => `cert.course.${courseId}`;

/** A background image (PNG/JPEG data URL) and where the fields sit on it. */
export interface CertTemplate {
  templateImage: string | null;
  layout: CertLayout;
}

/** What the certificate editor sends; an absent field is left unchanged. */
export interface CertificateConfigInput {
  templateImage?: string | null;
  layout?: CertLayout;
  brandLogo?: string | null;
  brandAddress?: string | null;
}

export type CourseCertificateInput = Pick<CertificateConfigInput, 'templateImage' | 'layout'>;

type CertificateSubject = Omit<CertificateData, 'address'>;

const SAMPLE_LEARNER = {
  learnerName: 'Jordan A. Sample',
  score: 95,
  branchCode: 'USWDLC',
  certificateId: 'SAMPLE1234',
};

// The completion-certificate template: the global design, per-course overrides,
// and rendering. The company logo and address it prints are shared with the
// other PDFs (BrandAssets) but edited from the certificate designer.
@Injectable()
export class CertificateService {
  constructor(
    private prisma: PrismaService,
    private audit: AuditService,
    private settings: SiteSettingsStore,
    private brand: BrandAssets,
  ) {}

  private async globalTemplate(): Promise<CertTemplate> {
    const [templateImage, layout] = await Promise.all([
      this.settings.get<string>(TEMPLATE_KEY),
      this.settings.get<Partial<CertLayout>>(LAYOUT_KEY),
    ]);
    return { templateImage, layout: { ...DEFAULT_CERT_LAYOUT, ...(layout ?? {}) } };
  }

  private async courseOverride(courseId: string): Promise<CertTemplate | null> {
    const o = await this.settings.get<{ templateImage?: string | null; layout?: Partial<CertLayout> }>(courseOverrideKey(courseId));
    return o ? { templateImage: o.templateImage ?? null, layout: { ...DEFAULT_CERT_LAYOUT, ...(o.layout ?? {}) } } : null;
  }

  async getCertificateConfig(): Promise<CertTemplate & { brandLogo: string | null; brandAddress: string | null }> {
    const [template, brandLogo, brandAddress] = await Promise.all([
      this.globalTemplate(),
      this.brand.logoDataUrl(),
      this.brand.address(),
    ]);
    return { ...template, brandLogo, brandAddress };
  }

  async saveCertificateConfig(dto: CertificateConfigInput, adminId: string) {
    if (dto.brandAddress !== undefined) {
      await this.settings.set(BRAND_ADDRESS_KEY, (dto.brandAddress ?? '').toString().slice(0, 200) || null);
    }
    if (dto.templateImage !== undefined) {
      this.validateTemplateImage(dto.templateImage);
      await this.settings.set(TEMPLATE_KEY, dto.templateImage);
    }
    if (dto.brandLogo !== undefined) {
      this.validateTemplateImage(dto.brandLogo);
      await this.settings.set(BRAND_LOGO_KEY, dto.brandLogo);
    }
    if (dto.layout !== undefined) {
      await this.settings.set(LAYOUT_KEY, dto.layout);
    }
    await this.audit.log({
      action: 'training.certificate.config', adminId, entity: 'SiteSetting', entityId: 'cert',
      after: { hasTemplate: dto.templateImage !== undefined ? !!dto.templateImage : undefined, hasLogo: dto.brandLogo !== undefined ? !!dto.brandLogo : undefined, layoutUpdated: dto.layout !== undefined },
    });
    return this.getCertificateConfig();
  }

  private validateTemplateImage(img: string | null | undefined) {
    if (img && !/^data:image\/(png|jpe?g);base64,/.test(img)) {
      throw new BadRequestException('Template must be a PNG or JPEG image');
    }
    if (img && img.length > 4_000_000) {
      throw new BadRequestException('Template image is too large (max ~3 MB)');
    }
  }

  // For the admin editor: the override if present, else seeded from the global
  // default so admins start from the current look.
  async getCourseCertConfig(courseId: string): Promise<CertTemplate & { hasOverride: boolean }> {
    const override = await this.courseOverride(courseId);
    return override ? { hasOverride: true, ...override } : { hasOverride: false, ...(await this.globalTemplate()) };
  }

  async saveCourseCertConfig(courseId: string, dto: CourseCertificateInput, adminId: string) {
    const course = await this.prisma.course.findUnique({ where: { id: courseId }, select: { id: true } });
    if (!course) throw new NotFoundException('Course not found');
    this.validateTemplateImage(dto.templateImage);
    await this.settings.set(courseOverrideKey(courseId), {
      templateImage: dto.templateImage ?? null,
      layout: dto.layout ?? DEFAULT_CERT_LAYOUT,
    });
    await this.audit.log({
      action: 'training.certificate.course.config', adminId, entity: 'Course', entityId: courseId,
      after: { hasTemplate: !!dto.templateImage },
    });
    return this.getCourseCertConfig(courseId);
  }

  async deleteCourseCertConfig(courseId: string, adminId: string) {
    await this.settings.unset(courseOverrideKey(courseId));
    await this.audit.log({ action: 'training.certificate.course.reset', adminId, entity: 'Course', entityId: courseId });
    return this.getCourseCertConfig(courseId);
  }

  private render(subject: CertificateSubject, template: CertTemplate, brand: { logo?: Buffer; address: string | null }): Promise<Buffer> {
    return buildCertificatePdf(
      { ...subject, address: brand.address },
      template.templateImage ? { image: dataUrlToBuffer(template.templateImage), layout: template.layout } : undefined,
      { logo: brand.logo },
    );
  }

  /** A certificate with the course's saved design (its override, else the global one) and the saved branding. */
  async renderForCourse(courseId: string, subject: CertificateSubject): Promise<Buffer> {
    const [override, brand] = await Promise.all([this.courseOverride(courseId), this.brand.load()]);
    return this.render(subject, override ?? (await this.globalTemplate()), brand);
  }

  // Render a sample certificate from the supplied (possibly unsaved) config so
  // admins can preview placement before saving. Anything the editor did not
  // send falls back to what is saved.
  async certificatePreviewPdf(dto: CertificateConfigInput): Promise<Buffer> {
    const address = dto.brandAddress !== undefined ? (dto.brandAddress || null) : await this.brand.address();
    const logo = dto.brandLogo !== undefined
      ? (dto.brandLogo ? dataUrlToBuffer(dto.brandLogo) : undefined)
      : await this.brand.logo();
    return this.render(
      {
        ...SAMPLE_LEARNER,
        courseTitle: 'Anti-Money-Laundering Essentials',
        category: 'Compliance',
        description: 'Core BSA/AML obligations for money services agents, including red flags and reporting.',
        completedAt: new Date(),
      },
      { templateImage: dto.templateImage ?? null, layout: { ...DEFAULT_CERT_LAYOUT, ...(dto.layout ?? {}) } },
      { logo, address },
    );
  }

  // Sample certificate for a specific course (real title/category, saved
  // template/layout) so admins can preview the learner-facing output.
  async adminCourseCertificatePreview(courseId: string): Promise<Buffer> {
    const course = await this.prisma.course.findUnique({ where: { id: courseId }, select: { title: true, category: true, description: true } });
    if (!course) throw new NotFoundException('Course not found');
    return this.renderForCourse(courseId, {
      ...SAMPLE_LEARNER,
      courseTitle: course.title,
      category: course.category,
      description: course.description,
      completedAt: new Date(),
    });
  }
}
