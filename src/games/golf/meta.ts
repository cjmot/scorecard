import { GOLF_SCORECARD_KEY } from '../../services/scorecardStorage.ts'
import type { GameDefinition } from '../types.ts'
import { golfRules } from './storage.ts'

export const GOLF: GameDefinition = {
	id: 'golf',
	name: 'Golf',
	minPlayers: 3,
	maxPlayers: 6,
	description: 'Card game with a standard deck. Lowest score wins.',
	rules: golfRules,
	scoringDirection: 'lowest',
	quickScores: [-2, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
	legacyStorageKey: GOLF_SCORECARD_KEY,
}
