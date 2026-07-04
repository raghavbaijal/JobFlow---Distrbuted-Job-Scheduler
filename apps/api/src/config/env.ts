import { config as sharedConfig } from 'config';

export const env = sharedConfig;
export type Env = typeof env;
