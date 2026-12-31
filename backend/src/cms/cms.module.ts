import { Module } from '@nestjs/common';
import { NavService } from './nav.service';
import { NavController } from './nav.controller';
import { SettingService } from './setting.service';
import { SettingController } from './setting.controller';
import { FormService } from './form.service';
import { FormController } from './form.controller';
import { NewsService } from './news.service';
import { NewsController } from './news.controller';
import { PageService } from './page.service';
import { PageController } from './page.controller';

@Module({
  controllers: [NavController, SettingController, FormController, NewsController, PageController],
  providers: [NavService, SettingService, FormService, NewsService, PageService],
  exports: [FormService],
})
export class CmsModule {}
