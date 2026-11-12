export type Setting = {
  key: string;
  value: string;
};

export type SystemStatusItem = {
  label: string;
  state: 'ok' | 'warn' | 'off' | 'info';
  value: string;
  hint?: string;
};

export type SystemStatusGroup = { title: string; items: SystemStatusItem[] };

export type SystemStatus = {
  generatedAt: string;
  environment: string;
  groups: SystemStatusGroup[];
};
