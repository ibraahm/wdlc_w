import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { PageService } from './page.service';
import { BuiltInPageDto, CreatePageDto, PublishPageDto, UpdatePageDto } from './dto/page.dto';
import { Public } from '../auth/decorators/public.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser, AdminAuthUser } from '../auth/decorators/current-user.decorator';
import { AdminAccess } from '../auth/decorators/access.decorator';
import { STAFF } from '../auth/admin-roles';

@AdminAccess()
@Controller('cms/pages')
export class PageController {
  constructor(private pages: PageService) {}

  // ── The website ────────────────────────────────────────────────────────────

  @Public()
  @Get()
  index() {
    return this.pages.index();
  }

  @Public()
  @Get('content')
  content(@Query('path') path: string) {
    return this.pages.content(path);
  }

  /** Open to whoever holds a preview token; the token is the permission. */
  @Public()
  @Get('preview')
  preview(@Query('token') token: string) {
    return this.pages.preview(token);
  }

  // ── The console ────────────────────────────────────────────────────────────

  @Roles(STAFF)
  @Get('admin/all')
  list() {
    return this.pages.list();
  }

  @Roles(STAFF)
  @Get('admin/:id')
  get(@Param('id') id: string) {
    return this.pages.get(id);
  }

  @Roles(STAFF)
  @Post()
  create(@Body() dto: CreatePageDto, @CurrentUser() user: AdminAuthUser) {
    return this.pages.create(dto, user);
  }

  @Roles(STAFF)
  @Post('built-in')
  ensureBuiltIn(@Body() dto: BuiltInPageDto, @CurrentUser() user: AdminAuthUser) {
    return this.pages.ensureBuiltIn(dto, user);
  }

  @Roles(STAFF)
  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdatePageDto, @CurrentUser() user: AdminAuthUser) {
    return this.pages.update(id, dto, user);
  }

  @Roles(STAFF)
  @Post(':id/publish')
  publish(@Param('id') id: string, @Body() dto: PublishPageDto, @CurrentUser() user: AdminAuthUser) {
    return this.pages.publish(id, dto, user);
  }

  @Roles(STAFF)
  @Post(':id/unpublish')
  unpublish(@Param('id') id: string, @CurrentUser() user: AdminAuthUser) {
    return this.pages.unpublish(id, user);
  }

  @Roles(STAFF)
  @Post(':id/discard-draft')
  discardDraft(@Param('id') id: string, @CurrentUser() user: AdminAuthUser) {
    return this.pages.discardDraft(id, user);
  }

  @Roles(STAFF)
  @Post(':id/trash')
  trash(@Param('id') id: string, @CurrentUser() user: AdminAuthUser) {
    return this.pages.trash(id, user);
  }

  @Roles(STAFF)
  @Post(':id/restore')
  restore(@Param('id') id: string, @CurrentUser() user: AdminAuthUser) {
    return this.pages.restore(id, user);
  }

  @Roles(STAFF)
  @Post(':id/reset')
  reset(@Param('id') id: string, @CurrentUser() user: AdminAuthUser) {
    return this.pages.reset(id, user);
  }

  @Roles(STAFF)
  @Delete(':id')
  remove(@Param('id') id: string, @CurrentUser() user: AdminAuthUser) {
    return this.pages.remove(id, user);
  }

  @Roles(STAFF)
  @Get(':id/revisions')
  revisions(@Param('id') id: string) {
    return this.pages.revisions(id);
  }

  @Roles(STAFF)
  @Get(':id/revisions/:revisionId')
  revision(@Param('id') id: string, @Param('revisionId') revisionId: string) {
    return this.pages.revision(id, revisionId);
  }

  @Roles(STAFF)
  @Post(':id/preview-token')
  previewToken(@Param('id') id: string) {
    return this.pages.previewToken(id);
  }
}
