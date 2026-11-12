import { getCmsSetting } from './cms';
import { SEND_MONEY_DEFAULTS, SEND_MONEY_KEYS, SEND_MONEY_MAX_LENGTH, settingFlag } from '@wdlc/shared/public-site/settings';

// Admin-controlled copy for the Send Money widget. No fees, rates, or receive
// amounts are ever shown (the platform is non-transactional and agent-settled),
// so the "fee" line is a call to action, not a dollar figure - set in admin.
type SendMoneyConfig = {
  enabled: boolean;
  transferTime: string; // e.g. "Typically within minutes"
  feeNote: string; // e.g. "Confirmed at your agent"
};

export async function getSendMoneyConfig(): Promise<SendMoneyConfig> {
  const [enabled, transferTime, feeNote] = await Promise.all([
    getCmsSetting<unknown>(SEND_MONEY_KEYS.enabled, SEND_MONEY_DEFAULTS.enabled),
    getCmsSetting<string>(SEND_MONEY_KEYS.transferTime, SEND_MONEY_DEFAULTS.transferTime),
    getCmsSetting<string>(SEND_MONEY_KEYS.feeNote, SEND_MONEY_DEFAULTS.feeNote),
  ]);
  return {
    enabled: settingFlag(enabled, SEND_MONEY_DEFAULTS.enabled),
    transferTime: (transferTime || SEND_MONEY_DEFAULTS.transferTime).toString().slice(0, SEND_MONEY_MAX_LENGTH.transferTime),
    feeNote: (feeNote || SEND_MONEY_DEFAULTS.feeNote).toString().slice(0, SEND_MONEY_MAX_LENGTH.feeNote),
  };
}
