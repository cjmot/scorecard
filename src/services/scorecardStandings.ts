import type { ScorecardState } from './scorecardStorage.ts'

export function isRoundComplete({ players }: ScorecardState, round: number) {
	return (
		players.length > 0 &&
		players.every((player) => typeof player.scores[round - 1] === 'number')
	)
}

export function getDefaultWinningScore(state: ScorecardState, premadeScore?: number) {
	return state.settings?.scoringDirection === 'lowest'
		? undefined
		: (premadeScore ?? state.settings?.winningScore)
}

export function getWinningScore(state: ScorecardState, premadeScore?: number) {
	const defaultScore = getDefaultWinningScore(state, premadeScore)
	if (defaultScore === undefined || state.winningScoreOverride === null) return undefined
	return state.winningScoreOverride ?? defaultScore
}

export function getStandings(
	{ players, rounds }: ScorecardState,
	scoringDirection: 'lowest' | 'highest'
) {
	const completedRounds = rounds.filter((round) =>
		players.every((player) => typeof player.scores[round - 1] === 'number')
	)
	const scoreOrder = scoringDirection === 'lowest' ? 1 : -1
	const standingsByTotal = players
		.map((player) => ({
			player,
			total: completedRounds.reduce(
				(total, round) => total + (player.scores[round - 1] ?? 0),
				0
			),
			missingScores: player.scores.filter((score) => score === null).length,
		}))
		.sort((a, b) => scoreOrder * (a.total - b.total))
	let rank = 0
	return standingsByTotal.map((entry, index) => {
		if (completedRounds.length === 0) return { ...entry, rank: null }
		if (entry.total !== standingsByTotal[index - 1]?.total) rank = index + 1
		return { ...entry, rank }
	})
}

export function getTargetResult(
	standings: ReturnType<typeof getStandings>,
	roundComplete: boolean,
	winningScore: number | undefined
) {
	const [leader, runnerUp] = standings
	if (
		winningScore === undefined ||
		!roundComplete ||
		leader?.rank !== 1 ||
		leader.total < winningScore
	) {
		return null
	}
	return runnerUp?.rank === 1 ? { tiedAt: leader.total } : { winner: leader }
}
