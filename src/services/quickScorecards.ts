import { DEFAULT_GENERIC_SETTINGS, LEGACY_GENERIC_SETTINGS_KEY } from './genericScorecardSettings'
import {
	createScorecardStorage,
	EMPTY_SCORECARD,
	GENERIC_SCORECARD_KEY,
	listScorecardsByPrefix,
} from './scorecardStorage'
import type { ScorecardState } from './scorecardStorage'

const QUICK_SCORECARD_PREFIX = 'familyGames.scorecard.quick.v1.'
export const LEGACY_QUICK_SCORECARD_ID = 'legacy'

export function quickScorecardKey(id: string) {
	return id === LEGACY_QUICK_SCORECARD_ID
		? GENERIC_SCORECARD_KEY
		: `${QUICK_SCORECARD_PREFIX}${id}`
}

export function quickScorecardPath(id: string) {
	return `/scorecard/${encodeURIComponent(id)}`
}

export function createQuickScorecard(rematch?: ScorecardState): string | null {
	const id = crypto.randomUUID()
	const saved = createScorecardStorage(quickScorecardKey(id)).save({
		...EMPTY_SCORECARD,
		players: rematch?.players.map((player) => ({ ...player, scores: [null] })) ?? [],
		settings: rematch?.settings ?? DEFAULT_GENERIC_SETTINGS,
		winningScoreOverride: rematch?.winningScoreOverride,
		createdAt: Date.now(),
	})
	return saved ? id : null
}

export function listQuickScorecards() {
	const cards = listScorecardsByPrefix(QUICK_SCORECARD_PREFIX)
	const legacy = createScorecardStorage(GENERIC_SCORECARD_KEY).load()
	if (legacy) cards.push({ id: LEGACY_QUICK_SCORECARD_ID, state: legacy })
	return cards.sort((a, b) => (b.state.createdAt ?? 0) - (a.state.createdAt ?? 0))
}

export function deleteQuickScorecard(id: string) {
	const deleted = createScorecardStorage(quickScorecardKey(id)).clear()
	if (deleted && id === LEGACY_QUICK_SCORECARD_ID)
		createScorecardStorage(LEGACY_GENERIC_SETTINGS_KEY).clear()
	return deleted
}
