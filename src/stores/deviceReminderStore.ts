import { create } from 'zustand';

interface DeviceReminderState {
  revision: number;
  refresh: () => void;
}

export const useDeviceReminderStore = create<DeviceReminderState>((set) => ({
  revision: 0,
  refresh: () => set((state) => ({ revision: state.revision + 1 })),
}));
