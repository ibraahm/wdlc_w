import { getCmsSetting } from './cms';

// Admin-controlled copy for the Send Money widget. No fees, rates, or receive
// amounts are ever shown (the platform is non-transactional and agent-settled),
// so the "fee" line is a call to action, not a dollar figure - set in admin.
export type SendMoneyConfig = {
  enabled: boolean;
  transferTime: string; // e.g. "Within minutes"
  feeNote: string; // e.g. "Confirmed at your agent"
  appComingSoon: boolean; // show the "Get the app - coming soon" button (off unless enabled in admin)
};

export const SEND_MONEY_DEFAULTS: Omit<SendMoneyConfig, 'enabled'> = {
  transferTime: 'Within minutes',
  feeNote: 'Confirmed at your agent',
  appComingSoon: false,
};

export async function getSendMoneyConfig(): Promise<SendMoneyConfig> {
  const [enabled, transferTime, feeNote, appComingSoon] = await Promise.all([
    getCmsSetting<boolean>('sendMoney.enabled', true),
    getCmsSetting<string>('sendMoney.transferTime', SEND_MONEY_DEFAULTS.transferTime),
    getCmsSetting<string>('sendMoney.feeNote', SEND_MONEY_DEFAULTS.feeNote),
    getCmsSetting<boolean>('sendMoney.appComingSoon', SEND_MONEY_DEFAULTS.appComingSoon),
  ]);
  return {
    enabled: enabled !== false,
    transferTime: (transferTime || SEND_MONEY_DEFAULTS.transferTime).toString().slice(0, 60),
    feeNote: (feeNote || SEND_MONEY_DEFAULTS.feeNote).toString().slice(0, 80),
    appComingSoon: appComingSoon === true,
  };
}
