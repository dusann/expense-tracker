// Every message in every language, merged from one file per area of the app.
import type { Message } from '../types';

import { categories } from './categories';
import { common } from './common';
import { entries } from './entries';
import { expense } from './expense';
import { exporting } from './exporting';
import { history } from './history';
import { overview } from './overview';
import { receipts } from './receipts';
import { recurring } from './recurring';
import { settings } from './settings';
import { shell } from './shell';
import { support } from './support';
import { trips } from './trips';

const areas = [
  common,
  shell,
  expense,
  overview,
  entries,
  history,
  recurring,
  categories,
  trips,
  settings,
  exporting,
  receipts,
  support,
] as const;

type Union<T> = T extends unknown ? keyof T : never;
export type MessageKey = Union<(typeof areas)[number]['en']>;

export const messages: Record<'en' | 'sr', Record<MessageKey, Message>> = {
  en: Object.assign({}, ...areas.map((a) => a.en)),
  sr: Object.assign({}, ...areas.map((a) => a.sr)),
};
