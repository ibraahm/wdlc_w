import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { NewsService } from './news.service';
import { CreateNewsPostDto, UpdateNewsPostDto } from './dto/news.dto';
import { Public } from '../auth/decorators/public.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser, AdminAuthUser } from '../auth/decorators/current-user.decorator';
import { AdminAccess } from '../auth/decorators/access.decorator';
import { CONTENT, SUPER_ADMIN_AND_MANAGER } from '../auth/admin-roles';

@AdminAccess()
@Controller('cms/news')
export class NewsController {
  constructor(private news: NewsService) {}

  @Public()
  @Get()
  listPublished(@Query('category') category?: string) {
    return this.news.listPublished(category);
  }

  @Public()
  @Get(':slug')
  getPublished(@Param('slug') slug: string) {
    return this.news.getPublished(slug);
  }

  @Roles(CONTENT)
  @Get('admin/all')
  listAll(@Query('category') category?: string) {
    return this.news.listAll(category);
  }

  @Roles(CONTENT)
  @Post()
  create(@Body() dto: CreateNewsPostDto, @CurrentUser() user: AdminAuthUser) {
    return this.news.create(dto, user.id);
  }

  @Roles(CONTENT)
  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateNewsPostDto, @CurrentUser() user: AdminAuthUser) {
    return this.news.update(id, dto, user.id);
  }

  @Roles(SUPER_ADMIN_AND_MANAGER)
  @Delete(':id')
  remove(@Param('id') id: string, @CurrentUser() user: AdminAuthUser) {
    return this.news.remove(id, user.id);
  }
}
