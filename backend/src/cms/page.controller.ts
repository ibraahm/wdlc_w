import { Controller, Get, Param } from '@nestjs/common';
import { PageService } from './page.service';
import { Public } from '../auth/decorators/public.decorator';

// Read-only: the public website fetches published page content by slug.
@Controller('cms/pages')
export class PageController {
  constructor(private pages: PageService) {}

  @Public()
  @Get('published/:slug(*)')
  getPublished(@Param('slug') slug: string) {
    return this.pages.findPublished(slug);
  }
}
