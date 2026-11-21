import { Module } from '@nestjs/common';
import { NavService } from './nav.service';
import { NavController } from './nav.controller';
import { SettingService } from './setting.service';
import { SettingController } from './setting.controller';
import { FormService } from './form.service';
import { FormController } from './form.controller';
import { NewsService } from './news.service';
import { NewsController } from './news.controller';

@Module({
  controllers: [NavController, SettingController, FormController, NewsController],
  providers: [NavService, SettingService, FormService, NewsService],
  exports: [FormService],
})
export class CmsModule {}
