export interface GenericScorecardSettings {
	title: string
	scoringDirection: 'lowest' | 'highest'
	winningScore?: number
}

export const LEGACY_GENERIC_SETTINGS_KEY = 'familyGames.scorecard.generic.settings.v1'

export const DEFAULT_GENERIC_SETTINGS: GenericScorecardSettings = {
	title: 'Quick Scorecard',
	scoringDirection: 'highest',
}

export function isGenericScorecardSettings(value: unknown): value is GenericScorecardSettings {
	return (
		typeof value === 'object' &&
		value !== null &&
		'title' in value &&
		typeof value.title === 'string' &&
		'scoringDirection' in value &&
		(value.scoringDirection === 'highest' || value.scoringDirection === 'lowest')
	)
}

export function loadLegacyGenericScorecardSettings(): GenericScorecardSettings {
	try {
		const raw = localStorage.getItem(LEGACY_GENERIC_SETTINGS_KEY)
		const parsed = JSON.parse(raw ?? '{}') as Partial<GenericScorecardSettings> | null
		return {
			title:
				typeof parsed?.title === 'string' ? parsed.title : DEFAULT_GENERIC_SETTINGS.title,
			scoringDirection: parsed?.scoringDirection === 'lowest' ? 'lowest' : 'highest',
		}
	} catch {
		return DEFAULT_GENERIC_SETTINGS
	}
}
