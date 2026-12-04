import { create } from 'zustand';

import type { Purpose } from '@/data/repositories/partnerRepository';

interface FutureSelfState {
  purposes: Purpose[];
  /** questId -> purposeId. A quest without an entry has no purpose. */
  questPurposes: Record<string, string>;
  portrait: string | null;
  set: (value: Pick<FutureSelfState, 'purposes' | 'questPurposes' | 'portrait'>) => void;
}

export const useFutureSelfStore = create<FutureSelfState>((setState) => ({
  purposes: [],
  questPurposes: {},
  portrait: null,
  set: (value) => setState(value),
}));
