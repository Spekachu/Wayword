/**
 * Wayword localStorage keys + one-time backwards-compatible migration from
 * legacy `wordWanderer_*` keys (safe to remove once all returning browsers
 * have visited Wayword at least once).
 */
export const ASSOCIATIONS_KEY = 'wayword_associations_v2';
export const QUIZ_STATS_KEY = 'wayword_quizStats_v1';
export const PREFS_KEY = 'wayword_preferences';
export const ONBOARDING_TIPS_KEY = 'wayword_onboardingTips';

const LEGACY_MIGRATIONS = [
  {
    target: ASSOCIATIONS_KEY,
    sources: ['wordWanderer_associations_v2', 'wordWanderer_associations'],
  },
  {
    target: QUIZ_STATS_KEY,
    sources: ['wordWanderer_quizStats_v1'],
  },
  {
    target: PREFS_KEY,
    sources: ['wordWanderer_preferences'],
  },
  {
    target: ONBOARDING_TIPS_KEY,
    sources: ['wordWanderer_onboardingTips'],
  },
];

let hasMigrated = false;

export function migrateLegacyStorage() {
  if (hasMigrated || typeof window === 'undefined' || !window.localStorage) return;
  hasMigrated = true;

  try {
    for (const { target, sources } of LEGACY_MIGRATIONS) {
      if (localStorage.getItem(target) === null) {
        for (const legacyKey of sources) {
          const val = localStorage.getItem(legacyKey);
          if (val !== null) {
            localStorage.setItem(target, val);
            break;
          }
        }
      }
      // Clean up legacy keys once migrated so they don't linger
      for (const legacyKey of sources) {
        if (localStorage.getItem(target) !== null && localStorage.getItem(legacyKey) !== null) {
          localStorage.removeItem(legacyKey);
        }
      }
    }
  } catch {
    // Ignore storage quota or privacy-mode errors
  }
}
