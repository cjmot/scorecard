export interface GameDefinition {
	id: string
	name: string
	minPlayers: number
	maxPlayers?: number
	description?: string
	rules: string
	rulesUrl?: string
	scoringDirection: 'lowest' | 'highest'
	winningScore?: number
	quickScores: number[]
	legacyStorageKey?: string
}

export interface Player {
	id: string
	name: string
	scores: Array<number | null>
}
