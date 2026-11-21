import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { PUBLISH_STATUS } from '../common/publish-status';
import { SUBMISSION_STATUS } from '../cms/dto/form.dto';

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

/** The counts on the admin home screen, in one round-trip. */
@Injectable()
export class DashboardService {
  constructor(private prisma: PrismaService) {}

  async summary() {
    const [open, drafts, published, active, inactive, last7Days] = await Promise.all([
      // What the inbox shows as still needing someone: archived ones are out of it.
      this.prisma.formSubmission.count({
        where: { status: { in: [SUBMISSION_STATUS.NEW, SUBMISSION_STATUS.IN_PROGRESS] }, archivedAt: null },
      }),
      this.prisma.newsPost.count({ where: { status: PUBLISH_STATUS.DRAFT } }),
      this.prisma.newsPost.count({ where: { status: PUBLISH_STATUS.PUBLISHED } }),
      this.prisma.agentLocation.count({ where: { active: true } }),
      this.prisma.agentLocation.count({ where: { active: false } }),
      this.prisma.visitEvent.count({ where: { createdAt: { gte: new Date(Date.now() - WEEK_MS) } } }),
    ]);

    return {
      submissions: { open },
      news: { drafts, published },
      locations: { active, inactive },
      visits: { last7Days },
    };
  }
}
