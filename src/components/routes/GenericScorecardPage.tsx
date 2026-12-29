import { useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { usePersistentScorecard } from '../../hooks/scorecard/usePersistentScorecard.ts'
import { DEFAULT_GENERIC_SETTINGS } from '../../services/genericScorecardSettings.ts'
import {
	createQuickScorecard,
	LEGACY_QUICK_SCORECARD_ID,
	listQuickScorecards,
	quickScorecardKey,
	quickScorecardPath,
} from '../../services/quickScorecards.ts'
import {
	getStandings,
	getTargetResult,
	getWinningScore,
	isRoundComplete,
} from '../../services/scorecardStandings.ts'
import Scorecard from '../scorecard/Scorecard.tsx'
import GameHeader from '../layout/GameHeader.tsx'
import Button from '../ui/Button.tsx'

export default function GenericScorecardPage() {
	const { id } = useParams()
	if (id) return <SavedQuickScorecard key={id} id={id} />

	const cards = listQuickScorecards()
	const card = cards.find((card) => card.id === LEGACY_QUICK_SCORECARD_ID) ?? cards[0]
	return <Navigate to={card ? quickScorecardPath(card.id) : '/'} replace />
}

function SavedQuickScorecard({ id }: { id: string }) {
	const navigate = useNavigate()
	const { state, setState, saveFailed } = usePersistentScorecard(quickScorecardKey(id), true)
	const [rematchFailed, setRematchFailed] = useState(false)

	if (!state) {
		return (
			<main className="home-page">
				<h1 className="page-title">Scorecard unavailable</h1>
				<p>This scorecard may have been deleted or saved on another device.</p>
				<Link to="/">Back to Home</Link>
			</main>
		)
	}

	const settings = state.settings ?? DEFAULT_GENERIC_SETTINGS
	const winningScore = getWinningScore(state)
	const setSettings = (changes: Partial<typeof settings>) =>
		setState((previous) => {
			const changesTarget = 'winningScore' in changes
			if (previous.finished && (changes.scoringDirection || changesTarget)) return previous
			const nextSettings = { ...(previous.settings ?? DEFAULT_GENERIC_SETTINGS), ...changes }
			if (changesTarget && nextSettings.scoringDirection !== 'highest') return previous
			const next = {
				...previous,
				settings: nextSettings,
				winningScoreOverride: changesTarget ? undefined : previous.winningScoreOverride,
			}
			const target = getWinningScore(next)
			if (!(changesTarget || changes.scoringDirection) || target === undefined) return next

			const result = getTargetResult(
				getStandings(next, nextSettings.scoringDirection),
				isRoundComplete(next, next.rounds.at(-1) ?? 1),
				target
			)
			return result?.winner ? { ...next, finished: true } : next
		})
	const startRematch = () => {
		const id = createQuickScorecard(state)
		if (id) navigate(quickScorecardPath(id))
		else setRematchFailed(true)
	}

	return (
		<div className="game-page">
			<GameHeader title={settings.title.trim() || 'Quick Scorecard'} />
			<main className="game-content">
				<details className="generic-scorecard-settings">
					<summary>Settings</summary>
					<div>
						<label>
							<span>Name</span>
							<input
								className="app-input"
								value={settings.title}
								onChange={(event) => setSettings({ title: event.target.value })}
							/>
						</label>
						<label>
							<span>Winner</span>
							<select
								value={settings.scoringDirection}
								disabled={state.finished}
								onChange={(event) =>
									setSettings({
										scoringDirection:
											event.target.value === 'lowest' ? 'lowest' : 'highest',
									})
								}
							>
								<option value="highest">Highest score wins</option>
								<option value="lowest">Lowest score wins</option>
							</select>
						</label>
						{settings.scoringDirection === 'highest' && (
							<details className="target-score-settings">
								<summary>Target score</summary>
								<form
									key={winningScore ?? 'no-target'}
									onSubmit={(event) => {
										event.preventDefault()
										const raw = new FormData(event.currentTarget).get(
											'winningScore'
										)
										if (typeof raw !== 'string') return
										const points = Number(raw)
										if (raw === '') setSettings({ winningScore: undefined })
										else if (Number.isSafeInteger(points) && points > 0)
											setSettings({ winningScore: points })
									}}
								>
									<div className="flex flex-wrap items-end gap-2">
										<label className="min-w-32 flex-1">
											<span>First to (points)</span>
											<input
												className="app-input"
												name="winningScore"
												type="number"
												inputMode="numeric"
												min={1}
												max={Number.MAX_SAFE_INTEGER}
												step={1}
												defaultValue={winningScore ?? ''}
												placeholder="No target"
												aria-describedby="winning-target-help"
												disabled={state.finished}
											/>
										</label>
										<Button
											type="submit"
											variant="outline"
											disabled={state.finished}
										>
											Save Target
										</Button>
									</div>
									<p
										className="mt-2 text-sm text-slate-600"
										id="winning-target-help"
									>
										Add a winning score, or leave blank for no target.
									</p>
								</form>
							</details>
						)}
					</div>
				</details>

				<Scorecard
					state={state}
					setState={setState}
					saveFailed={saveFailed}
					onRematch={startRematch}
					scoringDirection={settings.scoringDirection}
					quickScores={[0, 1, 2, 3, 4, 5, 10, 15, 20, 25, 50, 100]}
				/>
				{rematchFailed && (
					<p className="scorecard-error" role="alert">
						The rematch couldn't be saved on this device.
					</p>
				)}
			</main>
		</div>
	)
}
