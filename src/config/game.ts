export const PET_STATS = ['strength', 'speed', 'stamina', 'defense', 'agility', 'health'] as const;
export type PetStat = (typeof PET_STATS)[number];

export const GAME = {
  statMin: 0,
  statMax: 100,
  sessionXpCap: 2000,
  dailyFullXpCap: 1000,
  overflowXpMultiplier: 0.5,
  demoXpMultiplier: 10,
  xp: {
    intensityBase: 1,
    intensitySlope: 0.5,
    intensityMin: 0.6,
    intensityMax: 1.5,
    durationBonusPerHour: 0.2,
    durationBonusMax: 0.3,
    streakBonusPerDay: 0.05,
    streakBonusMax: 0.5,
    statGainPerXp: 0.1,
  },
  stages: [
    { name: 'Egg', threshold: 0, multiplier: 0.5, scale: 0.5 },
    { name: 'Baby', threshold: 1, multiplier: 0.7, scale: 0.6 },
    { name: 'Teen', threshold: 500, multiplier: 0.85, scale: 0.8 },
    { name: 'Adult', threshold: 2000, multiplier: 1, scale: 1 },
    { name: 'Legend', threshold: 8000, multiplier: 1.2, scale: 1.2 },
  ],
  speciesBonus: {
    fox: { speed: 15, agility: 10 },
    bear: { strength: 10, defense: 15 },
    bird: { agility: 15, stamina: 10 },
  },
  abilities: [
    { name: 'Power Strike', stat: 'strength', base: 20, cooldown: 0 },
    { name: 'Swift Dash', stat: 'speed', base: 14, cooldown: 3 },
    { name: 'Iron Guard', stat: 'defense', base: 0, shieldFactor: 0.8, cooldown: 3 },
    { name: 'Second Wind', stat: 'stamina', base: 0, healFactor: 0.4, cooldown: 4 },
  ],
  battle: { baseHp: 100, healthHpFactor: 2, staminaHpFactor: 1.5, evadeCap: 0.25, maxTurns: 30, eloK: 32 },
  battleDamage: { attackFactor: 0.5, defenseFactor: 0.25, randomMin: 0.85, randomMax: 1.15, minimum: 1 },
  abilityFactors: { damagePerStat: 0.01, stagePowerBase: 1 },
  coins: { perGrowthXp: 10, dailyChallenge: 25, battleWin: 30, battleLoss: 8, opponentStageBonus: 5 },
  petCare: { hungerLossPerHour: 4, sadAfterDays: 1, weakAfterDays: 3, weakStatMultiplier: 0.8, criticalAfterDays: 5, criticalCountdownHours: 48, restTokensPerMonth: 2, streakFreezesPerWeek: 1, streakXpPerDay: 100 },
  safetyCopy: 'Stop if you feel pain or dizziness. Not medical advice.',
} as const;
