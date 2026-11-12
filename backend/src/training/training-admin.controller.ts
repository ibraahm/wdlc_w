import { Body, Controller, Delete, Get, Param, Patch, Post, Query, Res } from '@nestjs/common';
import type { Response } from 'express';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser, AdminAuthUser } from '../auth/decorators/current-user.decorator';
import { CourseAdminService } from './course-admin.service';
import { AssignmentsService } from './assignments.service';
import { TrainingReportsService, type EvidenceFilter } from './training-reports.service';
import { CertificateService, type CertificateConfigInput, type CourseCertificateInput } from './certificate.service';
import { UpsertCourseDto, UpsertResourceDto, UpsertSectionDto, UpsertLessonDto, CreateAssignmentDto, UpdateAssignmentDto, CreateExceptionDto, DecideExceptionDto } from './dto/training.dto';
import { AdminAccess } from '../auth/decorators/access.decorator';
import { ANY_ADMIN, COMPLIANCE, CONTENT, FIELD, FIELD_AND_AUDIT, OPERATIONS } from '../auth/admin-roles';
import { CSV, PDF, sendFile } from '../common/download.util';
import { displayName } from '../common/text.util';

const isFlagSet = (value?: string) => value === 'true' || value === '1';

@AdminAccess()
@Controller('admin/training')
export class TrainingAdminController {
  constructor(
    private courses: CourseAdminService,
    private assignments: AssignmentsService,
    private reports: TrainingReportsService,
    private certificate: CertificateService,
  ) {}

  @Roles(ANY_ADMIN)
  @Get('courses')
  listCourses() {
    return this.courses.adminListCourses();
  }

  @Roles(CONTENT)
  @Get('courses/:id')
  getCourse(@Param('id') id: string) {
    return this.courses.adminGetCourse(id);
  }

  @Roles(OPERATIONS)
  @Post('courses')
  createCourse(@Body() dto: UpsertCourseDto, @CurrentUser('id') adminId: string) {
    return this.courses.adminCreateCourse(dto, adminId);
  }

  @Roles(OPERATIONS)
  @Patch('courses/:id')
  updateCourse(@Param('id') id: string, @Body() dto: UpsertCourseDto, @CurrentUser('id') adminId: string) {
    return this.courses.adminUpdateCourse(id, dto, adminId);
  }

  @Roles(COMPLIANCE)
  @Delete('courses/:id')
  deleteCourse(@Param('id') id: string, @CurrentUser('id') adminId: string) {
    return this.courses.adminDeleteCourse(id, adminId);
  }

  @Roles(OPERATIONS)
  @Post('courses/:courseId/sections')
  createSection(@Param('courseId') courseId: string, @Body() dto: UpsertSectionDto, @CurrentUser('id') adminId: string) {
    return this.courses.adminCreateSection(courseId, dto, adminId);
  }

  @Roles(OPERATIONS)
  @Patch('sections/:id')
  updateSection(@Param('id') id: string, @Body() dto: UpsertSectionDto, @CurrentUser('id') adminId: string) {
    return this.courses.adminUpdateSection(id, dto, adminId);
  }

  @Roles(OPERATIONS)
  @Delete('sections/:id')
  deleteSection(@Param('id') id: string, @CurrentUser('id') adminId: string) {
    return this.courses.adminDeleteSection(id, adminId);
  }

  @Roles(OPERATIONS)
  @Post('sections/:sectionId/lessons')
  createLesson(@Param('sectionId') sectionId: string, @Body() dto: UpsertLessonDto, @CurrentUser('id') adminId: string) {
    return this.courses.adminCreateLesson(sectionId, dto, adminId);
  }

  @Roles(OPERATIONS)
  @Patch('lessons/:id')
  updateLesson(@Param('id') id: string, @Body() dto: UpsertLessonDto, @CurrentUser('id') adminId: string) {
    return this.courses.adminUpdateLesson(id, dto, adminId);
  }

  @Roles(OPERATIONS)
  @Delete('lessons/:id')
  deleteLesson(@Param('id') id: string, @CurrentUser('id') adminId: string) {
    return this.courses.adminDeleteLesson(id, adminId);
  }

  @Roles(OPERATIONS)
  @Get('assignments')
  listAssignments(
    @Query('courseId') courseId?: string,
    @Query('agentId') agentId?: string,
    @Query('branchCode') branchCode?: string,
    @Query('activeOnly') activeOnly?: string,
  ) {
    return this.assignments.adminListAssignments({
      courseId,
      agentId,
      branchCode,
      activeOnly: isFlagSet(activeOnly),
    });
  }

  @Roles(OPERATIONS)
  @Post('assignments')
  createAssignment(@Body() dto: CreateAssignmentDto, @CurrentUser('id') adminId: string) {
    return this.assignments.adminCreateAssignment(dto, adminId);
  }

  @Roles(OPERATIONS)
  @Patch('assignments/:id')
  updateAssignment(@Param('id') id: string, @Body() dto: UpdateAssignmentDto, @CurrentUser('id') adminId: string) {
    return this.assignments.adminUpdateAssignment(id, dto, adminId);
  }

  @Roles(COMPLIANCE)
  @Get('certificate')
  certificateConfig() {
    return this.certificate.getCertificateConfig();
  }

  @Roles(COMPLIANCE)
  @Patch('certificate')
  saveCertificate(@Body() dto: CertificateConfigInput, @CurrentUser('id') adminId: string) {
    return this.certificate.saveCertificateConfig(dto, adminId);
  }

  @Roles(COMPLIANCE)
  @Post('certificate/preview')
  async certificatePreview(@Body() dto: CertificateConfigInput, @Res() res: Response) {
    const pdf = await this.certificate.certificatePreviewPdf(dto);
    sendFile(res, { body: pdf, filename: 'certificate-preview.pdf', contentType: PDF, inline: true });
  }

  @Roles(COMPLIANCE)
  @Get('certificate/course/:id/config')
  courseCertConfig(@Param('id') id: string) {
    return this.certificate.getCourseCertConfig(id);
  }

  @Roles(COMPLIANCE)
  @Patch('certificate/course/:id/config')
  saveCourseCertConfig(@Param('id') id: string, @Body() dto: CourseCertificateInput, @CurrentUser('id') adminId: string) {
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
    sendFile(res, { body: pdf, filename: 'certificate-preview.pdf', contentType: PDF, inline: true });
  }

  @Roles(CONTENT)
  @Get('resources')
  listResources() {
    return this.courses.adminListResources();
  }

  @Roles(OPERATIONS)
  @Post('resources')
  createResource(@Body() dto: UpsertResourceDto, @CurrentUser('id') adminId: string) {
    return this.courses.adminCreateResource(dto, adminId);
  }

  @Roles(OPERATIONS)
  @Patch('resources/:id')
  updateResource(@Param('id') id: string, @Body() dto: UpsertResourceDto, @CurrentUser('id') adminId: string) {
    return this.courses.adminUpdateResource(id, dto, adminId);
  }

  @Roles(COMPLIANCE)
  @Delete('resources/:id')
  deleteResource(@Param('id') id: string, @CurrentUser('id') adminId: string) {
    return this.courses.adminDeleteResource(id, adminId);
  }

  @Roles(FIELD_AND_AUDIT)
  @Get('completions')
  completions(
    @CurrentUser() user: AdminAuthUser,
    @Query('state') state?: string,
    @Query('branchCode') branchCode?: string,
    @Query('courseId') courseId?: string,
    @Query('passedOnly') passedOnly?: string,
  ) {
    return this.reports.adminCompletions({
      state,
      branchCode,
      courseId,
      passedOnly: isFlagSet(passedOnly),
    }, user);
  }

  @Roles(FIELD_AND_AUDIT)
  @Get('report')
  report(@CurrentUser() user: AdminAuthUser) {
    return this.reports.adminReportSummary(user);
  }

  @Roles(FIELD_AND_AUDIT)
  @Get('exceptions')
  listExceptions(
    @Query('courseId') courseId?: string,
    @Query('agentId') agentId?: string,
    @Query('status') status?: string,
  ) {
    return this.assignments.adminListExceptions({ courseId, agentId, status });
  }

  @Roles(FIELD)
  @Post('exceptions')
  createException(@Body() dto: CreateExceptionDto, @CurrentUser('id') userId: string) {
    return this.assignments.adminCreateException(dto, userId);
  }

  @Roles(COMPLIANCE)
  @Patch('exceptions/:id/decision')
  decideException(@Param('id') id: string, @Body() dto: DecideExceptionDto, @CurrentUser('id') userId: string) {
    return this.assignments.adminDecideException(id, dto, userId);
  }

  @Roles(FIELD_AND_AUDIT)
  @Get('compliance')
  compliance(@CurrentUser() user: AdminAuthUser) {
    return this.reports.adminComplianceSummary(user);
  }

  @Roles(FIELD_AND_AUDIT)
  @Get('evidence.csv')
  async evidenceCsv(@CurrentUser() user: AdminAuthUser, @Query() q: Record<string, string | undefined>, @Res() res: Response) {
    const { csv, filename } = await this.reports.adminEvidenceCsv(this.evidenceFilter(q), user);
    sendFile(res, { body: csv, filename, contentType: CSV });
  }

  @Roles(FIELD_AND_AUDIT)
  @Get('evidence.pdf')
  async evidencePdf(@CurrentUser() user: AdminAuthUser, @Query() q: Record<string, string | undefined>, @Res() res: Response) {
    const by = displayName(user) || user.id;
    const { pdf, filename } = await this.reports.adminEvidencePdf(this.evidenceFilter(q), by, user);
    sendFile(res, { body: pdf, filename, contentType: PDF });
  }

  private evidenceFilter(q: Record<string, string | undefined>): EvidenceFilter {
    return {
      courseId: q.courseId || undefined,
      branchCode: q.branchCode || undefined,
      state: q.state || undefined,
      from: q.from || undefined,
      to: q.to || undefined,
      passedOnly: isFlagSet(q.passedOnly),
    };
  }
}
