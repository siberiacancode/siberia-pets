import { createStore } from '@siberiacancode/reactuse';

import type { Settings } from '../shared/preferences';

import { defaults } from '../shared/preferences';

export const settingsStore = createStore<Settings>(() => defaults);
