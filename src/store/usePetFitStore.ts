import { create } from 'zustand';

type AppTab = 'home'|'train'|'map'|'battle'|'shop'|'profile';
type State = { tab: AppTab; setTab: (tab: AppTab) => void };
export const usePetFitStore = create<State>((set) => ({ tab: 'home', setTab: (tab) => set({ tab }) }));
