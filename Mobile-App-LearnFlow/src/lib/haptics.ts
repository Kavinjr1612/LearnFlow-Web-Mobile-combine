export type HapticIntensity = 'light' | 'medium' | 'heavy';

/** Haptics intentionally disabled across the app. */
export async function triggerHaptic(_intensity: HapticIntensity = 'medium') {
  return;
}

/** Haptics intentionally disabled across the app. */
export async function triggerSelectionHaptic() {
  return;
}

/** Haptics intentionally disabled across the app. */
export async function triggerNotificationHaptic(_type: 'success' | 'warning' | 'error' = 'success') {
  return;
}
