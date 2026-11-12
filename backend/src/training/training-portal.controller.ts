import { Body, Controller, Get, Param, Post, Res } from '@nestjs/common';
import type { Response } from 'express';
import { ReqMeta, RequestMeta } from '../common/request-meta.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { LearningService } from './learning.service';
import { SubmitQuizDto, SetLanguageDto } from './dto/training.dto';
import { PortalAccess } from '../auth/decorators/access.decorator';
import { PDF, sendFile } from '../common/download.util';

// Agent/teller-facing training portal. All routes require a valid portal JWT.
@PortalAccess()
@Controller('portal/training')
export class TrainingPortalController {
  constructor(private learning: LearningService) {}

  @Get('courses')
  courses(@CurrentUser('id') agentId: string) {
    return this.learning.listCoursesForAgent(agentId);
  }

  @Get('courses/:slug')
  course(@CurrentUser('id') agentId: string, @Param('slug') slug: string) {
    return this.learning.getCourseForAgent(agentId, slug);
  }

  @Post('lessons/:lessonId/complete')
  completeLesson(
    @CurrentUser('id') agentId: string,
    @Param('lessonId') lessonId: string,
    @ReqMeta() meta: RequestMeta,
  ) {
    return this.learning.markLessonComplete(agentId, lessonId, meta);
  }

  @Post('courses/:slug/submit')
  submit(
    @CurrentUser('id') agentId: string,
    @Param('slug') slug: string,
    @Body() dto: SubmitQuizDto,
    @ReqMeta() meta: RequestMeta,
  ) {
    return this.learning.submitQuiz(agentId, slug, dto.answers, meta);
  }

  @Get('courses/:slug/certificate')
  async certificate(@CurrentUser('id') agentId: string, @Param('slug') slug: string, @ReqMeta() meta: RequestMeta, @Res() res: Response) {
    const { pdf, filename } = await this.learning.getCertificate(agentId, slug, meta);
    sendFile(res, { body: pdf, filename, contentType: PDF });
  }

  @Post('courses/:slug/acknowledge')
  acknowledge(@CurrentUser('id') agentId: string, @Param('slug') slug: string, @ReqMeta() meta: RequestMeta) {
    return this.learning.acknowledgePolicy(agentId, slug, meta);
  }

  @Post('language')
  setLanguage(@CurrentUser('id') agentId: string, @Body() dto: SetLanguageDto) {
    return this.learning.setLanguage(agentId, dto.language);
  }

  @Get('resources')
  resources(@CurrentUser('id') agentId: string) {
    return this.learning.listResourcesForAgent(agentId);
  }

  @Get('resources/:id')
  resource(@CurrentUser('id') agentId: string, @Param('id') id: string) {
    return this.learning.getResourceForAgent(agentId, id);
  }

  @Post('resources/:id/ack')
  ack(@CurrentUser('id') agentId: string, @Param('id') id: string, @ReqMeta() meta: RequestMeta) {
    return this.learning.acknowledgeResource(agentId, id, meta);
  }
}
