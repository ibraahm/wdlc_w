import { Body, Controller, Delete, Get, Param, Patch, Post, Query, Res } from '@nestjs/common';
import type { Response } from 'express';
import { DdFilesService } from './dd-files.service';
import { DdDocumentsService } from './dd-documents.service';
import { DdSignaturesService } from './dd-signatures.service';
import { DdPortalUsersService } from './dd-portal-users.service';
import {
  CreateDDFileDto,
  UpdateDocumentDto,
  SetStageDto,
  SetRiskDto,
  RecordReviewDto, SetBranchCodeDto,
  AddSignatureDocDto, UpdateSignatureDocDto,
} from './dto/dd.dto';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser, AdminAuthUser } from '../auth/decorators/current-user.decorator';
import { AdminAccess } from '../auth/decorators/access.decorator';
import { COMPLIANCE, FIELD, OPERATIONS } from '../auth/admin-roles';
import { PDF, sendFile } from '../common/download.util';
import { displayName } from '../common/text.util';

@AdminAccess(OPERATIONS)
@Controller('admin/agent-dd')
export class DDAdminController {
  constructor(
    private files: DdFilesService,
    private documents: DdDocumentsService,
    private signatures: DdSignaturesService,
    private portalUsers: DdPortalUsersService,
  ) {}

  @Roles(FIELD)
  @Get()
  list(@CurrentUser() user: AdminAuthUser, @Query('stage') stage?: string) {
    return this.files.list(stage, user);
  }

  @Get('dashboard')
  dashboard() {
    return this.files.attentionDashboard();
  }

  @Get('branches')
  branches() {
    return this.files.listActiveBranches();
  }

  @Roles(FIELD)
  @Get(':id')
  get(@Param('id') id: string, @CurrentUser() user: AdminAuthUser) {
    return this.files.get(id, user);
  }

  @Roles(FIELD)
  @Get(':id/pdf')
  async exportPdf(@Param('id') id: string, @CurrentUser() user: AdminAuthUser, @Res() res: Response) {
    const by = displayName(user) || user.id;
    const { pdf, filename } = await this.files.exportFilePdf(id, by, user);
    sendFile(res, { body: pdf, filename, contentType: PDF });
  }

  @Roles(FIELD)
  @Get(':id/application.pdf')
  async exportApplicationPdf(@Param('id') id: string, @CurrentUser() user: AdminAuthUser, @Res() res: Response) {
    const { pdf, filename } = await this.files.exportApplicationPdf(id, user);
    sendFile(res, { body: pdf, filename, contentType: PDF });
  }

  @Post('users/:userId/resend-setup')
  resendSetup(@Param('userId') userId: string, @CurrentUser('id') adminId: string) {
    return this.portalUsers.resendPortalSetup(userId, adminId);
  }

  @Post('users/:userId/verify')
  verifyUser(@Param('userId') userId: string, @CurrentUser('id') adminId: string) {
    return this.portalUsers.verifyPortalUser(userId, adminId);
  }

  @Post('users/:userId/generate-password')
  generatePassword(@Param('userId') userId: string, @CurrentUser('id') adminId: string) {
    return this.portalUsers.generatePortalPassword(userId, adminId);
  }

  @Post()
  create(@Body() dto: CreateDDFileDto, @CurrentUser('id') adminId: string) {
    return this.files.createFile(dto, adminId);
  }

  @Patch(':id/documents/:code')
  updateDocument(
    @Param('id') id: string,
    @Param('code') code: string,
    @Body() dto: UpdateDocumentDto,
    @CurrentUser('id') adminId: string,
  ) {
    return this.documents.updateDocument(id, code, dto, adminId);
  }

  @Roles(COMPLIANCE)
  @Patch(':id/branch-code')
  setBranchCode(@Param('id') id: string, @Body() dto: SetBranchCodeDto, @CurrentUser('id') adminId: string) {
    return this.files.setBranchCode(id, dto.branchCode, adminId);
  }

  @Roles(COMPLIANCE)
  @Patch(':id/stage')
  setStage(@Param('id') id: string, @Body() dto: SetStageDto, @CurrentUser('id') adminId: string) {
    return this.files.setStage(id, dto, adminId);
  }

  @Roles(COMPLIANCE)
  @Patch(':id/risk')
  setRisk(@Param('id') id: string, @Body() dto: SetRiskDto, @CurrentUser('id') adminId: string) {
    return this.documents.setRisk(id, dto, adminId);
  }

  @Roles(COMPLIANCE)
  @Patch(':id/review')
  recordReview(@Param('id') id: string, @Body() dto: RecordReviewDto, @CurrentUser('id') adminId: string) {
    return this.files.recordReview(id, dto, adminId);
  }

  @Post(':id/signatures')
  addSignature(@Param('id') id: string, @Body() dto: AddSignatureDocDto) {
    return this.signatures.addSignatureDoc(id, dto);
  }

  @Patch('signatures/:sigId')
  updateSignature(@Param('sigId') sigId: string, @Body() dto: UpdateSignatureDocDto) {
    return this.signatures.updateSignatureDoc(sigId, dto);
  }

  @Delete('signatures/:sigId')
  deleteSignature(@Param('sigId') sigId: string) {
    return this.signatures.deleteSignatureDoc(sigId);
  }
}
