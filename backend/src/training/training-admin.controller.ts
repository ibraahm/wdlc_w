import { Body, Controller, Delete, Get, Param, Patch, Post, Query, Res } from '@nestjs/common';
import type { Response } from 'express';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser, AdminAuthUser } from '../auth/decorators/current-user.decorator';
import { TrainingService } from './training.service';
import { CertificateService } from './certificate.service';
import { UpsertCourseDto, UpsertResourceDto, UpsertSectionDto, UpsertLessonDto, CreateAssignmentDto, UpdateAssignmentDto, CreateExceptionDto, DecideExceptionDto } from './dto/training.dto';
import { AdminAccess } from '../auth/decorators/access.decorator';
import { ANY_ADMIN, COMPLIANCE, CONTENT, FIELD, FIELD_AND_AUDIT, OPERATIONS } from '../auth/admin-roles';

@AdminAccess()
@Controller('admin/training')
export class TrainingAdminController {
  constructor(private training: TrainingService, private certificate: CertificateService) {}

  // ── Courses ───────────────────────────────────────────────────────────────
  @Roles(ANY_ADMIN)
  @Get('courses')
  listCourses() {
    return this.training.adminListCourses();
  }

  @Roles(CONTENT)
  @Get('courses/:id')
  getCourse(@Param('id') id: string) {
    return this.training.adminGetCourse(id);
  }

  @Roles(OPERATIONS)
  @Post('courses')
  createCourse(@Body() dto: UpsertCourseDto, @CurrentUser('id') adminId: string) {
    return this.training.adminCreateCourse(dto, adminId);
  }

  @Roles(OPERATIONS)
  @Patch('courses/:id')
  updateCourse(@Param('id') id: string, @Body() dto: UpsertCourseDto, @CurrentUser('id') adminId: string) {
    return this.training.adminUpdateCourse(id, dto, adminId);
  }

  @Roles(COMPLIANCE)
  @Delete('courses/:id')
  deleteCourse(@Param('id') id: string, @CurrentUser('id') adminId: string) {
    return this.training.adminDeleteCourse(id, adminId);
  }

  // ── Curriculum: sections ────────────────────────────────────────────────────
  @Roles(OPERATIONS)
  @Post('courses/:courseId/sections')
  createSection(@Param('courseId') courseId: string, @Body() dto: UpsertSectionDto, @CurrentUser('id') adminId: string) {
    return this.training.adminCreateSection(courseId, dto, adminId);
  }

  @Roles(OPERATIONS)
  @Patch('sections/:id')
  updateSection(@Param('id') id: string, @Body() dto: UpsertSectionDto, @CurrentUser('id') adminId: string) {
    return this.training.adminUpdateSection(id, dto, adminId);
  }

  @Roles(OPERATIONS)
  @Delete('sections/:id')
  deleteSection(@Param('id') id: string, @CurrentUser('id') adminId: string) {
    return this.training.adminDeleteSection(id, adminId);
  }

  // ── Curriculum: lessons ─────────────────────────────────────────────────────
  @Roles(OPERATIONS)
  @Post('sections/:sectionId/lessons')
  createLesson(@Param('sectionId') sectionId: string, @Body() dto: UpsertLessonDto, @CurrentUser('id') adminId: string) {
    return this.training.adminCreateLesson(sectionId, dto, adminId);
  }

  @Roles(OPERATIONS)
  @Patch('lessons/:id')
  updateLesson(@Param('id') id: string, @Body() dto: UpsertLessonDto, @CurrentUser('id') adminId: string) {
    return this.training.adminUpdateLesson(id, dto, adminId);
  }

  @Roles(OPERATIONS)
  @Delete('lessons/:id')
  deleteLesson(@Param('id') id: string, @CurrentUser('id') adminId: string) {
    return this.training.adminDeleteLesson(id, adminId);
  }

  // ── Assignments (Phase 3) ───────────────────────────────────────────────────
  @Roles(OPERATIONS)
  @Get('assignments')
  listAssignments(
    @Query('courseId') courseId?: string,
    @Query('agentId') agentId?: string,
    @Query('branchCode') branchCode?: string,
    @Query('activeOnly') activeOnly?: string,
  ) {
    return this.training.adminListAssignments({
      courseId,
      agentId,
      branchCode,
      activeOnly: activeOnly === 'true' || activeOnly === '1',
    });
  }

  @Roles(OPERATIONS)
  @Post('assignments')
  createAssignment(@Body() dto: CreateAssignmentDto, @CurrentUser('id') adminId: string) {
    return this.training.adminCreateAssignment(dto, adminId);
  }

  @Roles(OPERATIONS)
  @Patch('assignments/:id')
  updateAssignment(@Param('id') id: string, @Body() dto: UpdateAssignmentDto, @CurrentUser('id') adminId: string) {
    return this.training.adminUpdateAssignment(id, dto, adminId);
  }

  // ── Certificate template + field placement (Phase: branding) ────────────────
  @Roles(COMPLIANCE)
  @Get('certificate')
  certificateConfig() {
    return this.certificate.getCertificateConfig();
  }

  @Roles(COMPLIANCE)
  @Patch('certificate')
  saveCertificate(@Body() dto: any, @CurrentUser('id') adminId: string) {
    return this.certificate.saveCertificateConfig(dto, adminId);
  }

  @Roles(COMPLIANCE)
  @Post('certificate/preview')
  async certificatePreview(@Body() dto: any, @Res() res: Response) {
    const pdf = await this.certificate.certificatePreviewPdf(dto);
    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': 'inline; filename="certificate-preview.pdf"',
      'Content-Length': pdf.length,
    });
    res.end(pdf);
  }

  @Roles(COMPLIANCE)
  @Get('certificate/course/:id/config')
  courseCertConfig(@Param('id') id: string) {
    return this.certificate.getCourseCertConfig(id);
  }

  @Roles(COMPLIANCE)
  @Patch('certificate/course/:id/config')
  saveCourseCertConfig(@Param('id') id: string, @Body() dto: any, @CurrentUser('id') adminId: string) {
    return this.certificate.saveCourseCertConfig(id, dto, adminId);
  }

  @Roles(COMPLIANCE)
  @Delete('certificate/course/:id/config')
  resetCourseCertConfig(@Param('id') id: string, @CurrentUser('id') adminId: string) {
    return this.certificate.deleteCourseCertConfig(id, adminId);
  }

  @Roles(ANY_ADMIN)
  @Get('certificate/course/:id/preview')
  async courseCertificatePreview(@Param('id') id: string, @Res() res: Response) {
    const pdf = await this.certificate.adminCourseCertificatePreview(id);
    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': 'inline; filename="certificate-preview.pdf"',
      'Content-Length': pdf.length,
    });
    res.end(pdf);
  }

  // ── Resources ──────────────────────────────────────────────────────────────
  @Roles(CONTENT)
  @Get('resources')
  listResources() {
    return this.training.adminListResources();
  }

  @Roles(OPERATIONS)
  @Post('resources')
  createResource(@Body() dto: UpsertResourceDto, @CurrentUser('id') adminId: string) {
    return this.training.adminCreateResource(dto, adminId);
  }

  @Roles(OPERATIONS)
  @Patch('resources/:id')
  updateResource(@Param('id') id: string, @Body() dto: UpsertResourceDto, @CurrentUser('id') adminId: string) {
    return this.training.adminUpdateResource(id, dto, adminId);
  }

  @Roles(COMPLIANCE)
  @Delete('resources/:id')
  deleteResource(@Param('id') id: string, @CurrentUser('id') adminId: string) {
    return this.training.adminDeleteResource(id, adminId);
  }

  // ── Reporting / score tracking ─────────────────────────────────────────────
  @Roles(FIELD_AND_AUDIT)
  @Get('completions')
  completions(
    @CurrentUser() user: AdminAuthUser,
    @Query('state') state?: string,
    @Query('branchCode') branchCode?: string,
    @Query('courseId') courseId?: string,
    @Query('passedOnly') passedOnly?: string,
  ) {
    return this.training.adminCompletions({
      state,
      branchCode,
      courseId,
      passedOnly: passedOnly === 'true' || passedOnly === '1',
    }, user.id, user.role);
  }

  @Roles(FIELD_AND_AUDIT)
  @Get('report')
  report(@CurrentUser() user: AdminAuthUser) {
    return this.training.adminReportSummary(user.id, user.role);
  }

  // ── Exceptions workflow (Phase 5) ───────────────────────────────────────────
  @Roles(FIELD_AND_AUDIT)
  @Get('exceptions')
  listExceptions(
    @Query('courseId') courseId?: string,
    @Query('agentId') agentId?: string,
    @Query('status') status?: string,
  ) {
    return this.training.adminListExceptions({ courseId, agentId, status });
  }

  @Roles(FIELD)
  @Post('exceptions')
  createException(@Body() dto: CreateExceptionDto, @CurrentUser('id') userId: string) {
    return this.training.adminCreateException(dto, userId);
  }

  @Roles(COMPLIANCE)
  @Patch('exceptions/:id/decision')
  decideException(@Param('id') id: string, @Body() dto: DecideExceptionDto, @CurrentUser('id') userId: string) {
    return this.training.adminDecideException(id, dto, userId);
  }

  // ── Compliance dashboard + evidence export (Phase 4) ────────────────────────
  @Roles(FIELD_AND_AUDIT)
  @Get('compliance')
  compliance(@CurrentUser() user: AdminAuthUser) {
    return this.training.adminComplianceSummary(user.id, user.role);
  }

  @Roles(FIELD_AND_AUDIT)
  @Get('evidence.csv')
  async evidenceCsv(@CurrentUser() user: AdminAuthUser, @Query() q: any, @Res() res: Response) {
    const { csv, filename } = await this.training.adminEvidenceCsv(this.evidenceFilter(q), user.id, user.role);
    res.set({
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="${filename}"`,
    });
    res.end(csv);
  }

  @Roles(FIELD_AND_AUDIT)
  @Get('evidence.pdf')
  async evidencePdf(@CurrentUser() user: AdminAuthUser, @Query() q: any, @Res() res: Response) {
    const by = (user as any).name || (user as any).email || user.id;
    const { pdf, filename } = await this.training.adminEvidencePdf(this.evidenceFilter(q), by, user.id, user.role);
    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${filename}"`,
      'Content-Length': pdf.length,
    });
    res.end(pdf);
  }

  private evidenceFilter(q: any) {
    return {
      courseId: q.courseId || undefined,
      branchCode: q.branchCode || undefined,
      state: q.state || undefined,
      from: q.from || undefined,
      to: q.to || undefined,
      passedOnly: q.passedOnly === 'true' || q.passedOnly === '1',
    };
  }
}
