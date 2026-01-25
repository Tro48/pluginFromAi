import { create } from 'zustand';

interface Store {
    progress: number;
    isGenerating: boolean;
    setProgress: (value: number) => void;
    setGenerating: (bool: boolean) => void;
}

export const useProgressStore = create<Store>((set) => ({
    progress: 0,
    isGenerating: false,
    setProgress: (value) => set({ progress: value }),
    setGenerating: (bool) => set({ isGenerating: bool }),
}));
