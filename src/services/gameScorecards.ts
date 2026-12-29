import { createScorecardStorage, EMPTY_SCORECARD, listScorecardsByPrefix } from './scorecardStorage'

const gameScorecardPrefix = (gameId: string) => `familyGames.scorecard.game.v1.${gameId}.`

export function gameScorecardStorage(gameId: string, id: string) {
	return createScorecardStorage(`${gameScorecardPrefix(gameId)}${id}`)
}

export function gameScorecardPath(gameId: string, id: string) {
	return `/games/${gameId}/${encodeURIComponent(id)}`
}

export function createGameScorecard(gameId: string) {
	const id = crypto.randomUUID()
	const saved = gameScorecardStorage(gameId, id).save({
		...EMPTY_SCORECARD,
		createdAt: Date.now(),
	})
	return saved ? id : null
}

export function listGameScorecards(gameId: string) {
	return listScorecardsByPrefix(gameScorecardPrefix(gameId))
}
