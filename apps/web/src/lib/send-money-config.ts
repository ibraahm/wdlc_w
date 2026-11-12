import { getCmsSetting } from './cms';
import { settingFlag } from './settings';

// Admin-controlled copy for the Send Money widget. No fees, rates, or receive
// amounts are ever shown (the platform is non-transactional and agent-settled),
// so the "fee" line is a call to action, not a dollar figure - set in admin.
export type SendMoneyConfig = {
  enabled: boolean;
  transferTime: string; // e.g. "Typically within minutes"
  feeNote: string; // e.g. "Confirmed at your agent"
};

export const SEND_MONEY_DEFAULTS: Omit<SendMoneyConfig, 'enabled'> = {
  transferTime: 'Typically within minutes',
  feeNote: 'Confirmed at your agent',
};

export async function getSendMoneyConfig(): Promise<SendMoneyConfig> {
  const [enabled, transferTime, feeNote] = await Promise.all([
    getCmsSetting<unknown>('sendMoney.enabled', true),
    getCmsSetting<string>('sendMoney.transferTime', SEND_MONEY_DEFAULTS.transferTime),
    getCmsSetting<string>('sendMoney.feeNote', SEND_MONEY_DEFAULTS.feeNote),
  ]);
  return {
    enabled: settingFlag(enabled, true),
    transferTime: (transferTime || SEND_MONEY_DEFAULTS.transferTime).toString().slice(0, 60),
    feeNote: (feeNote || SEND_MONEY_DEFAULTS.feeNote).toString().slice(0, 80),
  };
}
