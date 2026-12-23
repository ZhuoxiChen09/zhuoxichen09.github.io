import {useSyncExternalStore} from 'react';

export type Model = 'specimen' | 'character';
export const defaultModel: Model = 'character';
export const modelKey = 'portrait-model';
export const modelEvent = 'portrait-model-change';

// Also embedded in the pre-paint script, so keep this independent of module state.
export function storedModel(key: string, fallback: Model): Model {
  try {
    const value = localStorage.getItem(key);
    if (value === 'specimen' || value === 'character') return value;
  } catch { /* Storage is optional. */ }
  return fallback;
}

export function selectedModel(): Model {
  const model = document.documentElement.dataset.model;
  return model === 'specimen' || model === 'character' ? model : defaultModel;
}

function subscribe(listener:()=>void) {
  window.addEventListener(modelEvent,listener);
  return () => window.removeEventListener(modelEvent,listener);
}
export function useModel() {
  return useSyncExternalStore(subscribe,selectedModel,()=>defaultModel);
}

export function chooseModel(model: Model) {
  document.documentElement.dataset.model = model;
  try { localStorage.setItem(modelKey, model); } catch { /* Keep the in-page choice. */ }
  window.dispatchEvent(new Event(modelEvent));
}
