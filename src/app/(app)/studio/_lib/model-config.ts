import { IMAGE_MODELS } from './models';
import type { ModelDef, CapabilityConfig, ModelOption } from './types';

const modelMap = new Map(IMAGE_MODELS.map(m => [m.id, m]));

/** Concrete model the 'auto' image option resolves to. */
export const DEFAULT_IMAGE_MODEL = 'nano-banana-2';

/** Resolve the 'auto' image model to the concrete default. */
export function resolveImageModel(model: string): string {
  return model === 'auto' ? DEFAULT_IMAGE_MODEL : model;
}

export function getModel(id: string): ModelDef | undefined {
  return modelMap.get(id);
}

export function getModelsForCapability(capId: string): ModelDef[] {
  return IMAGE_MODELS.filter(m => m.status === 'active' && m.capability_ids.includes(capId));
}

export function getModelConfig(modelId: string, capId: string): CapabilityConfig | undefined {
  return modelMap.get(modelId)?.config[capId];
}

export function getModelDefaults(modelId: string, capId: string): Record<string, string | number | boolean> {
  return modelMap.get(modelId)?.defaults[capId] ?? {};
}

export function getModelOptions(capId: string): ModelOption[] {
  return getModelsForCapability(capId).map(m => ({ id: m.id, name: m.display_name, sub: m.sub }));
}
