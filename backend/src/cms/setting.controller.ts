import { Body, Controller, Delete, ForbiddenException, Get, Param, Put } from '@nestjs/common';
import { SettingService } from './setting.service';
import { UpsertSettingDto } from './dto/setting.dto';
import { Public } from '../auth/decorators/public.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser, AdminAuthUser } from '../auth/decorators/current-user.decorator';
import { AdminAccess } from '../auth/decorators/access.decorator';
import { CONTENT, OPERATIONS, SUPER_ADMIN_ONLY } from '../auth/admin-roles';

// Keys visible to anonymous requests; all other keys require admin auth
const PUBLIC_SETTING_KEYS = new Set([
  'siteName',
  'siteTagline',
  'nmls',
  'contactEmail',
  'contactPhone',
  'application.draftTimeoutMinutes',
  'maintenanceMode',
  'maintenance.message',
  'maintenance.until',
  'maintenance.formsOpen',
  'announcement',
  'announcements',
  'footerText',
  'sendMoney.enabled',
  'sendMoney.transferTime',
  'sendMoney.feeNote',
  'social.facebook',
  'social.linkedin',
  'social.instagram',
  'social.tiktok',
  'social.youtube',
  'social.x',
  'social.whatsapp',
  'feature.proofBar',
  'feature.proofBarHome',
  'feature.recipientNeeds',
  'feature.requirementFaqs',
  'feature.trustPage',
  'feature.socialLinks',
  'feature.remittanceFacts',
]);

@AdminAccess()
@Controller('cms/settings')
export class SettingController {
  constructor(private settings: SettingService) {}

  // Admin-only: full settings list (used by the admin settings page)
  @Roles(CONTENT)
  @Get()
  getAll() {
    return this.settings.getAll();
  }

  // Public: anonymous list of only the allowlisted keys (for the public site)
  @Public()
  @Get('public')
  async getPublic() {
    const all = await this.settings.getAll() as { key: string; value: string }[];
    return all.filter((s) => PUBLIC_SETTING_KEYS.has(s.key));
  }

  // Public single-key read - restricted to allowlisted keys
  @Public()
  @Get(':key')
  async get(@Param('key') key: string) {
    if (!PUBLIC_SETTING_KEYS.has(key)) {
      throw new ForbiddenException('Not a public setting');
    }
    return this.settings.get(key);
  }

  @Roles(OPERATIONS)
  @Put(':key')
  set(@Param('key') key: string, @Body() dto: UpsertSettingDto, @CurrentUser() user: AdminAuthUser) {
    return this.settings.set(key, dto.value, user.id);
  }

  @Roles(SUPER_ADMIN_ONLY)
  @Delete(':key')
  delete(@Param('key') key: string, @CurrentUser() user: AdminAuthUser) {
    return this.settings.delete(key, user.id);
  }
}
