import { useEffect, useMemo, useState } from 'react'
import {
	createScorecardStorage,
	EMPTY_SCORECARD,
	type ScorecardState,
} from '../../services/scorecardStorage.ts'

export type UpdateScorecard = (update: (previous: ScorecardState) => ScorecardState) => boolean

export function usePersistentScorecard(storageKey: string, existingOnly = false) {
	const storage = useMemo(() => createScorecardStorage(storageKey), [storageKey])
	const fallback = existingOnly ? null : EMPTY_SCORECARD
	const [state, setLocalState] = useState(() => storage.load() ?? fallback)
	const [saveFailed, setSaveFailed] = useState(false)

	const setState: UpdateScorecard = (update) => {
		const stored = saveFailed && !existingOnly ? state : storage.load()
		const previous = stored ?? fallback
		if (!previous) {
			setLocalState(null)
			return false
		}

		const next = update(previous)
		if (next === previous) return false
		const saved = storage.save(next)
		if (saved || !existingOnly) setLocalState(next)
		setSaveFailed(!saved)
		return saved || !existingOnly
	}

	useEffect(() => {
		const handleStorage = (event: StorageEvent) => {
			if (event.key === storage.key || event.key === null) {
				setLocalState(storage.load() ?? fallback)
				setSaveFailed(false)
			}
		}
		window.addEventListener('storage', handleStorage)
		return () => window.removeEventListener('storage', handleStorage)
	}, [fallback, storage])

	return { state, setState, saveFailed }
}
