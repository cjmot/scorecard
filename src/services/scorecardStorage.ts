import type { Player } from '../games/types'
import {
	isGenericScorecardSettings,
	loadLegacyGenericScorecardSettings,
	type GenericScorecardSettings,
} from './genericScorecardSettings'

export type ScorecardState = {
	players: Player[]
	rounds: number[] // e.g. [1,2,3]
	finished?: boolean
	winningScoreOverride?: number | null
	settings?: GenericScorecardSettings
	createdAt?: number
}

export const EMPTY_SCORECARD: ScorecardState = { players: [], rounds: [1] }
export const GOLF_SCORECARD_KEY = 'golfScorecard.state.v1'
export const GENERIC_SCORECARD_KEY = 'familyGames.scorecard.generic.v1'

function isWinningScore(value: unknown): value is number {
	return typeof value === 'number' && Number.isSafeInteger(value) && value > 0
}

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null
}

function isNumberArray(value: unknown): value is number[] {
	return Array.isArray(value) && value.every((number) => typeof number === 'number')
}

function isScoreArray(value: unknown): value is Array<number | null> {
	return (
		Array.isArray(value) &&
		value.every(
			(score) => score === null || (typeof score === 'number' && Number.isFinite(score))
		)
	)
}

function isPlayer(value: unknown): value is Player {
	if (!isRecord(value)) return false
	return (
		typeof value.id === 'string' && typeof value.name === 'string' && isScoreArray(value.scores)
	)
}

function isScorecardState(value: unknown): value is ScorecardState {
	if (!isRecord(value)) return false
	return (
		isNumberArray(value.rounds) && Array.isArray(value.players) && value.players.every(isPlayer)
	)
}

/**
 * Normalize players so scores length matches rounds length.
 * This prevents mismatches if data changes over time.
 */
function normalize(state: ScorecardState): ScorecardState {
	const roundsLen = state.rounds.length

	const players = state.players.map((p) => {
		const id = p.id.length > 0 ? p.id : crypto.randomUUID()
		const scores = [...p.scores]

		if (scores.length < roundsLen) {
			while (scores.length < roundsLen) scores.push(null)
		} else if (scores.length > roundsLen) {
			scores.splice(roundsLen)
		}

		return { ...p, id, scores }
	})

	return { ...state, players }
}

export function createScorecardStorage(key: string) {
	return {
		key,

		load(): ScorecardState | null {
			try {
				const raw = localStorage.getItem(key)
				if (!raw) return null

				const parsed: unknown = JSON.parse(raw)
				if (!isScorecardState(parsed)) return null

				// Also sanity-check rounds (must be 1..n increasing)
				const rounds = parsed.rounds.length > 0 ? parsed.rounds.map((_, i) => i + 1) : [1]
				const winningScore = parsed.winningScoreOverride

				return normalize({
					players: parsed.players,
					rounds,
					finished: parsed.finished === true,
					winningScoreOverride:
						winningScore === null || isWinningScore(winningScore)
							? winningScore
							: undefined,
					settings: isGenericScorecardSettings(parsed.settings)
						? {
								title: parsed.settings.title,
								scoringDirection: parsed.settings.scoringDirection,
								winningScore: isWinningScore(parsed.settings.winningScore)
									? parsed.settings.winningScore
									: undefined,
							}
						: key === GENERIC_SCORECARD_KEY
							? loadLegacyGenericScorecardSettings()
							: undefined,
					createdAt: Number.isFinite(parsed.createdAt) ? parsed.createdAt : undefined,
				})
			} catch {
				return null
			}
		},

		save(state: ScorecardState): boolean {
			try {
				localStorage.setItem(key, JSON.stringify(state))
				return true
			} catch {
				return false
			}
		},

		clear(): boolean {
			try {
				localStorage.removeItem(key)
				return true
			} catch {
				return false
			}
		},
	}
}

export function listScorecardsByPrefix(prefix: string) {
	const cards: { id: string; state: ScorecardState }[] = []
	try {
		for (let index = 0; index < localStorage.length; index++) {
			const key = localStorage.key(index)
			if (!key?.startsWith(prefix) || key.length === prefix.length) continue
			const state = createScorecardStorage(key).load()
			if (state) cards.push({ id: key.slice(prefix.length), state })
		}
	} catch {
		return cards
	}
	return cards
}
