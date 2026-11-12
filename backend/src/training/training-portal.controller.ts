import { Body, Controller, Get, Param, Post, Res } from '@nestjs/common';
import type { Response } from 'express';
import { ReqMeta, RequestMeta } from '../common/request-meta.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { TrainingService } from './training.service';
import { SubmitQuizDto, SetLanguageDto } from './dto/training.dto';
import { PortalAccess } from '../auth/decorators/access.decorator';

// Agent/teller-facing training portal. All routes require a valid portal JWT.
@PortalAccess()
@Controller('portal/training')
export class TrainingPortalController {
  constructor(private training: TrainingService) {}

  @Get('courses')
  courses(@CurrentUser('id') agentId: string) {
    return this.training.listCoursesForAgent(agentId);
  }

  @Get('courses/:slug')
  course(@CurrentUser('id') agentId: string, @Param('slug') slug: string) {
    return this.training.getCourseForAgent(agentId, slug);
  }

  @Post('lessons/:lessonId/complete')
  completeLesson(
    @CurrentUser('id') agentId: string,
    @Param('lessonId') lessonId: string,
    @ReqMeta() meta: RequestMeta,
  ) {
    return this.training.markLessonComplete(agentId, lessonId, meta);
  }

  @Post('courses/:slug/submit')
  submit(
    @CurrentUser('id') agentId: string,
    @Param('slug') slug: string,
    @Body() dto: SubmitQuizDto,
    @ReqMeta() meta: RequestMeta,
  ) {
    return this.training.submitQuiz(agentId, slug, dto.answers, meta);
  }

  @Get('courses/:slug/certificate')
  async certificate(@CurrentUser('id') agentId: string, @Param('slug') slug: string, @ReqMeta() meta: RequestMeta, @Res() res: Response) {
    const { pdf, filename } = await this.training.getCertificate(agentId, slug, meta);
    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${filename}"`,
      'Content-Length': pdf.length,
    });
    res.end(pdf);
  }

  @Post('courses/:slug/acknowledge')
  acknowledge(@CurrentUser('id') agentId: string, @Param('slug') slug: string, @ReqMeta() meta: RequestMeta) {
    return this.training.acknowledgePolicy(agentId, slug, meta);
  }

  @Post('language')
  setLanguage(@CurrentUser('id') agentId: string, @Body() dto: SetLanguageDto) {
    return this.training.setLanguage(agentId, dto.language);
  }

  @Get('resources')
  resources(@CurrentUser('id') agentId: string) {
    return this.training.listResourcesForAgent(agentId);
  }

  @Get('resources/:id')
  resource(@CurrentUser('id') agentId: string, @Param('id') id: string) {
    return this.training.getResourceForAgent(agentId, id);
  }

  @Post('resources/:id/ack')
  ack(@CurrentUser('id') agentId: string, @Param('id') id: string, @ReqMeta() meta: RequestMeta) {
    return this.training.acknowledgeResource(agentId, id, meta);
  }
}
