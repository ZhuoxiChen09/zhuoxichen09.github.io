export type Model = 'specimen' | 'character';
export const modelKey = 'portrait-model';
export const modelEvent = 'portrait-model-change';

export function selectedModel(): Model {
  return document.documentElement.dataset.model === 'character' ? 'character' : 'specimen';
}

export function chooseModel(model: Model) {
  document.documentElement.dataset.model = model;
  try { localStorage.setItem(modelKey, model); } catch { /* Keep the in-page choice. */ }
  window.dispatchEvent(new Event(modelEvent));
}

