import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import type { Player } from '../../games/types.ts'
import type { UpdateScorecard } from '../../hooks/scorecard/usePersistentScorecard.ts'
import {
	getDefaultWinningScore,
	getStandings,
	getTargetResult,
	getWinningScore,
	isRoundComplete,
} from '../../services/scorecardStandings.ts'
import { EMPTY_SCORECARD, type ScorecardState } from '../../services/scorecardStorage.ts'
import AddPlayersDialog from '../AddPlayersDialog.tsx'
import ChangePlayerDialog from '../ChangePlayerDialog'
import ScoreDialog from '../ScoreDialog.tsx'
import Button from '../ui/Button.tsx'
import ConfirmDialog from '../ui/ConfirmDialog.tsx'
import Dialog from '../ui/Dialog.tsx'
import RepeatButton from '../ui/RepeatButton.tsx'
import ResumeScorecardDialog from './ResumeScorecardDialog.tsx'

interface ScoreSelection {
	playerId: string
	round: number
	prevScore: number | null
}

interface Confirmation {
	title: string
	message: string
	confirmLabel: string
	onConfirm: () => void
}

const totalScore = (player: Player) =>
	player.scores.reduce<number>((total, score) => total + (score ?? 0), 0)

function minimumResumeTarget(standings: ReturnType<typeof getStandings>) {
	const highestTotal = standings.reduce((highest, { total }) => Math.max(highest, total), 0)
	return Math.floor(highestTotal) + 1
}

interface ScorecardProps {
	state: ScorecardState
	setState: UpdateScorecard
	saveFailed: boolean
	onRematch?: () => void
	scoringDirection?: 'lowest' | 'highest'
	winningScore?: number
	quickScores?: number[]
}

export default function Scorecard({
	state,
	setState: updateScorecard,
	saveFailed,
	onRematch,
	scoringDirection = 'lowest',
	winningScore: defaultWinningScore,
	quickScores = [-2, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
}: ScorecardProps) {
	const hasWinningTarget = getDefaultWinningScore(state, defaultWinningScore) !== undefined
	const setState: UpdateScorecard = (update) =>
		updateScorecard((previous) => (previous.finished ? previous : update(previous)))
	const [scoreToChange, setScoreToChange] = useState<ScoreSelection | null>(null)
	const [playerToChange, setPlayerToChange] = useState<Player | null>(null)
	const [playersModalOpen, setPlayersModalOpen] = useState(false)
	const [activeRound, setActiveRound] = useState(() => state.rounds.at(-1) ?? 1)
	const [activeView, setActiveView] = useState<'round' | 'scores'>('round')
	const [roundSummaryOpen, setRoundSummaryOpen] = useState(false)
	const [resumeDialogOpen, setResumeDialogOpen] = useState(false)
	const [confirmation, setConfirmation] = useState<Confirmation | null>(null)
	const [undoState, setUndoState] = useState<ScorecardState | null>(null)
	const [toast, setToast] = useState<string | null>(null)
	const toastTimer = useRef<number | null>(null)
	const resultsHeading = useRef<HTMLHeadingElement>(null)

	useEffect(() => {
		if (state.finished && hasWinningTarget) resultsHeading.current?.focus()
	}, [state.finished, hasWinningTarget])

	useEffect(
		() => () => {
			if (toastTimer.current !== null) window.clearTimeout(toastTimer.current)
		},
		[]
	)

	const showToast = (message: string, keepUndo = false) => {
		if (toastTimer.current !== null) window.clearTimeout(toastTimer.current)
		if (!keepUndo) setUndoState(null)
		setToast(message)
		toastTimer.current = window.setTimeout(() => {
			setToast(null)
			setUndoState(null)
		}, 3000)
	}

	const players = state.players
	const currentRound = state.rounds.includes(activeRound)
		? activeRound
		: (state.rounds.at(-1) ?? 1)
	const latestRound = state.rounds.at(-1) ?? 1
	const scoresRemaining = players.filter(
		(player) => player.scores[currentRound - 1] === null
	).length
	const currentRoundComplete = players.length > 0 && scoresRemaining === 0
	const latestRoundComplete = isRoundComplete(state, latestRound)

	const totals = useMemo(
		() => new Map(players.map((player) => [player.id, totalScore(player)])),
		[players]
	)
	const standings = getStandings(state, scoringDirection)
	const leaders = standings.filter((entry) => entry.rank === 1)
	const winningScore = getWinningScore(state, defaultWinningScore)
	const targetResult = getTargetResult(standings, latestRoundComplete, winningScore)
	const winner = targetResult?.winner
	const canEndGame = winningScore === undefined ? leaders.length > 0 : Boolean(winner)
	const targetMessage = winner
		? `${winner.player.name} wins with ${winner.total} points.`
		: targetResult
			? `Tied at ${targetResult.tiedAt} points. Play another round.`
			: null

	const setPlayerScore = (id: string, round: number, score: number) => {
		let finished = false
		const saved = setState((previous) => {
			if (
				!previous.rounds.includes(round) ||
				!previous.players.some((player) => player.id === id)
			) {
				return previous
			}
			const next = {
				...previous,
				players: previous.players.map((player) => {
					if (player.id !== id) return player
					const scores = [...player.scores]
					while (scores.length < previous.rounds.length) scores.push(null)
					scores[round - 1] = score
					return { ...player, scores }
				}),
			}
			const target = getWinningScore(previous, defaultWinningScore)
			if (target === undefined || !isRoundComplete(next, next.rounds.at(-1) ?? 1)) {
				return next
			}

			finished = Boolean(
				getTargetResult(
					getStandings(next, next.settings?.scoringDirection ?? scoringDirection),
					true,
					target
				)?.winner
			)
			return finished ? { ...next, finished: true } : next
		})
		if (!saved) return null
		if (!finished) return 'saved'

		setScoreToChange(null)
		setRoundSummaryOpen(false)
		setUndoState(null)
		setToast(null)
		return 'finished'
	}

	const addRound = () => {
		const nextRound = state.rounds.length + 1
		const added = setState((previous) => {
			if (previous.rounds.length !== latestRound || !isRoundComplete(previous, latestRound))
				return previous
			const target = getWinningScore(previous, defaultWinningScore)
			if (
				target !== undefined &&
				getTargetResult(
					getStandings(previous, previous.settings?.scoringDirection ?? scoringDirection),
					true,
					target
				)?.winner
			) {
				return previous
			}
			return {
				...previous,
				rounds: [...previous.rounds, nextRound],
				players: previous.players.map((player) => ({
					...player,
					scores: [...player.scores, null],
				})),
			}
		})
		if (!added) return
		setActiveRound(nextRound)
		setActiveView('round')
		showToast(`Round ${nextRound} started`)
	}

	const removeRound = () => {
		if (state.rounds.length === 1) return
		const removedRound = latestRound
		let snapshot = state
		const removed = setState((previous) => {
			if (previous.rounds.at(-1) !== removedRound) return previous
			snapshot = previous
			return {
				...previous,
				rounds: previous.rounds.slice(0, -1),
				players: previous.players.map((player) => ({
					...player,
					scores: player.scores.slice(0, -1),
				})),
			}
		})
		if (!removed) return
		setUndoState({ rounds: snapshot.rounds, players: snapshot.players })
		setActiveRound(Math.max(1, latestRound - 1))
		showToast(`Round ${removedRound} removed`, true)
	}

	const undoRemoveRound = () => {
		if (!undoState) return
		const restored = setState((previous) => {
			if (previous.rounds.length !== undoState.rounds.length - 1) return previous
			const scores = new Map(
				undoState.players.map((player) => [player.id, player.scores.at(-1)])
			)
			return {
				...previous,
				rounds: undoState.rounds,
				players: previous.players.map((player) => ({
					...player,
					scores: [...player.scores, scores.get(player.id) ?? null],
				})),
			}
		})
		if (!restored) return
		setActiveRound(undoState.rounds.at(-1) ?? 1)
		setUndoState(null)
		showToast('Round restored')
	}

	const addPlayer = (name: string) => {
		const added = setState((previous) => {
			if (
				previous.players.some((player) => player.name.toLowerCase() === name.toLowerCase())
			) {
				return previous
			}
			return {
				...previous,
				players: [
					...previous.players,
					{
						id: crypto.randomUUID(),
						name,
						scores: Array<number | null>(previous.rounds.length).fill(null),
					},
				],
			}
		})
		if (added) {
			setUndoState(null)
			setToast(null)
		}
		return added
	}

	const changePlayerName = (id: string, rawName: string) => {
		const name = rawName.trim()
		if (!name) return
		if (
			players.some(
				(player) => player.id !== id && player.name.toLowerCase() === name.toLowerCase()
			)
		) {
			showToast('That player name is already in use')
			return
		}
		setState((previous) => ({
			...previous,
			players: previous.players.map((player) =>
				player.id === id ? { ...player, name } : player
			),
		}))
		showToast('Player updated')
	}

	const movePlayer = (id: string, direction: -1 | 1) => {
		setState((previous) => {
			const index = previous.players.findIndex((player) => player.id === id)
			const target = index + direction
			if (index < 0 || target < 0 || target >= previous.players.length) return previous
			const reordered = [...previous.players]
			const [player] = reordered.splice(index, 1)
			if (!player) return previous
			reordered.splice(target, 0, player)
			return { ...previous, players: reordered }
		})
		showToast('Player order updated')
	}

	const removePlayer = (id: string) => {
		setState((previous) => ({
			...previous,
			players: previous.players.filter((player) => player.id !== id),
		}))
		showToast('Player deleted')
	}

	const clearScores = () => {
		const cleared = setState((previous) => ({
			...previous,
			players: previous.players.map((player) => ({ ...player, scores: [null] })),
			rounds: [1],
		}))
		if (!cleared) return
		setActiveRound(1)
		setUndoState(null)
		showToast('Scores reset')
	}

	const resetScorecard = () => {
		if (!setState((previous) => ({ ...previous, ...EMPTY_SCORECARD }))) return
		setActiveRound(1)
		setUndoState(null)
		showToast('Scorecard reset')
	}

	const scoreSelectionPlayer = scoreToChange
		? players.find((player) => player.id === scoreToChange.playerId)
		: undefined
	const scoreSelectionIndex = scoreSelectionPlayer
		? players.findIndex((player) => player.id === scoreSelectionPlayer.id)
		: -1
	const nextScorePlayer =
		scoreSelectionIndex >= 0 && scoreSelectionIndex < players.length - 1
			? players[scoreSelectionIndex + 1]
			: undefined

	const askToResetScores = () =>
		setConfirmation({
			title: 'Reset all scores?',
			message: 'This clears every round but keeps your players.',
			confirmLabel: 'Reset Scores',
			onConfirm: clearScores,
		})

	const askToResetScorecard = () =>
		setConfirmation({
			title: 'Reset the scorecard?',
			message: 'This permanently removes every player and score.',
			confirmLabel: 'Reset Scorecard',
			onConfirm: resetScorecard,
		})

	const endGame = () => {
		if (!canEndGame) return
		setRoundSummaryOpen(false)
		const finish = () => {
			setState((previous) => {
				const latestStandings = getStandings(
					previous,
					previous.settings?.scoringDirection ?? scoringDirection
				)
				const roundComplete = isRoundComplete(previous, previous.rounds.at(-1) ?? 1)
				const target = getWinningScore(previous, defaultWinningScore)
				const result = getTargetResult(latestStandings, roundComplete, target)
				if (target === undefined ? latestStandings[0]?.rank !== 1 : !result?.winner)
					return previous
				return { ...previous, finished: true }
			})
			setUndoState(null)
			setToast(null)
		}
		if (standings.some(({ missingScores }) => missingScores > 0)) {
			setConfirmation({
				title: 'End game?',
				message: 'Only completed rounds count toward the final standings.',
				confirmLabel: 'End Game',
				onConfirm: finish,
			})
		} else {
			finish()
		}
	}

	const resumeScorecard = (target?: number | null) => {
		let resumedRound = latestRound
		const resumed = updateScorecard((previous) => {
			if (!previous.finished) return previous
			if (
				typeof target === 'number' &&
				(!Number.isSafeInteger(target) ||
					target <
						minimumResumeTarget(
							getStandings(
								previous,
								previous.settings?.scoringDirection ?? scoringDirection
							)
						))
			)
				return previous

			resumedRound = previous.rounds.at(-1) ?? 1
			return { ...previous, finished: false, winningScoreOverride: target }
		})
		if (resumed) {
			setActiveRound(resumedRound)
			setActiveView('round')
			setResumeDialogOpen(false)
		}
		return resumed
	}

	const startRematch = () => {
		if (onRematch) {
			onRematch()
			return
		}
		setConfirmation({
			title: 'Play again?',
			message: 'This starts a new game with the same players and clears these results.',
			confirmLabel: 'Play Again',
			onConfirm: () => {
				const started = updateScorecard((previous) => {
					if (!previous.finished) return previous
					return {
						...previous,
						finished: false,
						rounds: [1],
						players: previous.players.map((player) => ({ ...player, scores: [null] })),
					}
				})
				if (started) {
					setActiveRound(1)
					setActiveView('round')
				}
			},
		})
	}

	const confirmDialog = (
		<ConfirmDialog
			opened={confirmation !== null}
			title={confirmation?.title ?? ''}
			message={confirmation?.message ?? ''}
			confirmLabel={confirmation?.confirmLabel ?? 'Confirm'}
			onCancel={() => setConfirmation(null)}
			onConfirm={() => {
				const action = confirmation?.onConfirm
				setConfirmation(null)
				action?.()
			}}
		/>
	)
	const saveError = saveFailed && (
		<p className="scorecard-error" role="alert">
			Changes couldn't be saved on this device.
		</p>
	)

	if (state.finished) {
		const winner = leaders.length === 1 ? leaders[0] : undefined
		const minimumTarget = minimumResumeTarget(standings)
		return (
			<section className="game-results" aria-labelledby="game-results-title">
				<h2
					id="game-results-title"
					className={winner ? 'game-results-winner' : undefined}
					ref={resultsHeading}
					tabIndex={-1}
				>
					{winner ? `${winner.player.name} wins!` : 'Game complete'}
				</h2>
				{winner && (
					<p className="game-results-score">
						{winner.total} {winner.total === 1 ? 'point' : 'points'}
					</p>
				)}
				{leaders.length > 1 && (
					<p className="game-results-tie">
						{leaders.map(({ player }) => player.name).join(' & ')} tied for first
					</p>
				)}
				<div className="round-summary-list" aria-label="Final totals">
					{standings.map(({ player, rank, total }) => (
						<div key={player.id}>
							<span>{player.name}</span>
							<strong>{total}</strong>
							<small>Rank {rank}</small>
						</div>
					))}
				</div>
				{standings.some(({ missingScores }) => missingScores > 0) && (
					<p className="scorecard-hint">Final totals include completed rounds only.</p>
				)}
				<Button
					onClick={() => {
						if (!hasWinningTarget) resumeScorecard()
						else setResumeDialogOpen(true)
					}}
				>
					Resume Scorecard
				</Button>
				<Button variant="secondary" onClick={startRematch}>
					Play Again
				</Button>
				<Link
					to="/"
					className="app-button app-button--outline flex items-center justify-center"
				>
					Back to Home
				</Link>
				{!resumeDialogOpen && saveError}
				{confirmDialog}
				{resumeDialogOpen && (
					<ResumeScorecardDialog
						minimumTarget={minimumTarget}
						initialTarget={Math.max(
							winningScore ?? defaultWinningScore ?? 1,
							minimumTarget
						)}
						onResume={resumeScorecard}
						onCancel={() => setResumeDialogOpen(false)}
					/>
				)}
			</section>
		)
	}

	return (
		<div className="scorecard">
			{saveError}
			{hasWinningTarget && (
				<p className="game-target-status" role="status">
					{targetMessage ??
						(winningScore === undefined
							? 'Endless play'
							: `Winning target: ${winningScore} points`)}
				</p>
			)}
			<div className="scorecard-view-switch" role="tablist" aria-label="Scorecard view">
				<button
					role="tab"
					aria-selected={activeView === 'round'}
					onClick={() => setActiveView('round')}
				>
					Current Round
				</button>
				<button
					role="tab"
					aria-selected={activeView === 'scores'}
					onClick={() => setActiveView('scores')}
				>
					Scores
				</button>
			</div>

			{!saveFailed && (
				<div className="save-status" role="status">
					<span aria-hidden="true">✓</span> Saved on this device
				</div>
			)}

			{activeView === 'round' ? (
				<>
					<div className="round-picker" aria-label="Choose a round">
						<button
							type="button"
							aria-label="Previous round"
							disabled={currentRound === state.rounds[0]}
							onClick={() => setActiveRound(Math.max(1, currentRound - 1))}
						>
							‹
						</button>
						<div aria-live="polite">
							<span>Round</span>
							<strong>{currentRound}</strong>
							<small>of {state.rounds.length}</small>
						</div>
						<button
							type="button"
							aria-label="Next round"
							disabled={currentRound === latestRound}
							onClick={() =>
								setActiveRound(Math.min(state.rounds.length, currentRound + 1))
							}
						>
							›
						</button>
					</div>

					{players.length === 0 ? (
						<div className="scorecard-empty">
							<strong>No players yet</strong>
						</div>
					) : (
						<div className="scorecard-player-list">
							{players.map((player) => {
								const score = player.scores[currentRound - 1] ?? null
								const isLeader = leaders.some(
									(entry) => entry.player.id === player.id
								)
								return (
									<div
										className={`scorecard-player-row ${score === null ? 'scorecard-player-row--missing' : ''}`}
										key={player.id}
									>
										<button
											type="button"
											className="scorecard-player-info"
											aria-label={`Edit ${player.name}`}
											onClick={() => setPlayerToChange(player)}
										>
											<strong>
												{player.name}
												{isLeader && (
													<span className="leader-badge">Leader</span>
												)}
											</strong>
											<span
												className="scorecard-player-total"
												key={totals.get(player.id) ?? 0}
											>
												Total {totals.get(player.id) ?? 0}
											</span>
										</button>
										<div className="player-score-control">
											<RepeatButton
												aria-label={`Decrease ${player.name}'s score`}
												onPress={() =>
													setPlayerScore(
														player.id,
														currentRound,
														(score ?? 0) - 1
													)
												}
											>
												−
											</RepeatButton>
											<button
												type="button"
												className={`player-score-value ${score === null ? 'player-score-value--missing' : ''}`}
												aria-label={
													score === null
														? `Add score for ${player.name}, round ${currentRound}`
														: `Edit ${player.name}, round ${currentRound}, score ${score}`
												}
												onClick={() =>
													setScoreToChange({
														playerId: player.id,
														round: currentRound,
														prevScore: score,
													})
												}
											>
												{score ?? 'Add score'}
											</button>
											<RepeatButton
												aria-label={`Increase ${player.name}'s score`}
												onPress={() =>
													setPlayerScore(
														player.id,
														currentRound,
														(score ?? 0) + 1
													)
												}
											>
												+
											</RepeatButton>
										</div>
									</div>
								)
							})}
						</div>
					)}

					<Button
						className="scorecard-add-player"
						variant="ghost"
						fullWidth
						onClick={() => setPlayersModalOpen(true)}
					>
						+ Add Player
					</Button>

					<details className="scorecard-options">
						<summary>Options</summary>
						<div>
							{canEndGame && (
								<Button variant="outline" fullWidth onClick={endGame}>
									End Game
								</Button>
							)}
							<Button
								variant="outline"
								fullWidth
								onClick={removeRound}
								disabled={state.rounds.length === 1}
							>
								Remove Last Round
							</Button>
							<Button
								variant="outline"
								fullWidth
								onClick={askToResetScores}
								disabled={
									!players.some((player) =>
										player.scores.some((score) => score !== null)
									)
								}
							>
								Reset Scores
							</Button>
							<Button variant="danger" fullWidth onClick={askToResetScorecard}>
								Reset Scorecard
							</Button>
						</div>
					</details>

					{currentRound < latestRound ? (
						<Button
							className="scorecard-next-round"
							fullWidth
							onClick={() => setActiveRound(latestRound)}
						>
							Go to Current Round
						</Button>
					) : (
						players.length > 0 && (
							<Button
								className="scorecard-next-round"
								fullWidth
								disabled={!currentRoundComplete}
								onClick={() => setRoundSummaryOpen(true)}
							>
								{scoresRemaining > 0
									? `${scoresRemaining} ${scoresRemaining === 1 ? 'score' : 'scores'} left`
									: 'Finish Round'}
							</Button>
						)
					)}
				</>
			) : (
				<div className="scorecard-scores-view">
					{players.length === 0 ? (
						<div className="scorecard-empty">
							<strong>No scores yet</strong>
							<span>Add players and complete a round to see standings.</span>
						</div>
					) : (
						<>
							{leaders.length > 0 && (
								<div className="leader-card">
									<span>
										{leaders.length > 1 ? 'Tied for first' : 'Current leader'}
									</span>
									<strong>
										{leaders.map(({ player }) => player.name).join(' & ')}
									</strong>
									<small>{leaders[0].total} points</small>
								</div>
							)}
							<p className="standings-note">
								{leaders.length === 0
									? "Enter every player's score for a round to see standings."
									: ''}
							</p>
							<div className="standings-list">
								{standings.map(({ player, rank, total, missingScores }) => (
									<details key={player.id}>
										<summary>
											<span className="standings-rank">
												<span className="sr-only">
													{rank === null ? 'Unranked' : 'Rank '}
												</span>
												{rank ?? <span aria-hidden="true">—</span>}
											</span>
											<span className="standings-player">
												<strong>{player.name}</strong>
												{missingScores > 0 && (
													<small>
														{missingScores}{' '}
														{missingScores === 1 ? 'score' : 'scores'}{' '}
														missing
													</small>
												)}
											</span>
											{rank !== null && <b>{total}</b>}
										</summary>
										<div className="round-history">
											{state.rounds.map((round) => (
												<button
													type="button"
													key={round}
													onClick={() => {
														setActiveRound(round)
														setActiveView('round')
													}}
												>
													<span>R{round}</span>
													<strong>
														{player.scores[round - 1] ?? '—'}
													</strong>
												</button>
											))}
										</div>
									</details>
								))}
							</div>
						</>
					)}
				</div>
			)}

			<AddPlayersDialog
				sheetOpened={playersModalOpen}
				players={players}
				onAdd={addPlayer}
				onClose={() => setPlayersModalOpen(false)}
			/>

			{scoreToChange && scoreSelectionPlayer && (
				<ScoreDialog
					key={`${scoreToChange.playerId}-${scoreToChange.round}-${scoreToChange.prevScore}`}
					sheetOpened
					prevScore={scoreToChange.prevScore}
					playerName={scoreSelectionPlayer.name}
					round={scoreToChange.round}
					quickScores={quickScores}
					onSaveAndNext={
						nextScorePlayer
							? (score) => {
									const result = setPlayerScore(
										scoreToChange.playerId,
										scoreToChange.round,
										score
									)
									if (result !== 'saved') return
									setScoreToChange({
										playerId: nextScorePlayer.id,
										round: scoreToChange.round,
										prevScore:
											nextScorePlayer.scores[scoreToChange.round - 1] ?? null,
									})
								}
							: undefined
					}
					onClose={(score) => {
						const selection = scoreToChange
						setScoreToChange(null)
						if (
							score !== undefined &&
							setPlayerScore(selection.playerId, selection.round, score) === 'saved'
						) {
							showToast('Score updated')
						}
					}}
				/>
			)}

			{playerToChange && (
				<ChangePlayerDialog
					key={`${playerToChange.id}-${playerToChange.name}`}
					sheetOpened
					prevPlayerName={playerToChange.name}
					canMoveEarlier={
						players.findIndex((player) => player.id === playerToChange.id) > 0
					}
					canMoveLater={
						players.findIndex((player) => player.id === playerToChange.id) <
						players.length - 1
					}
					onMoveEarlier={() => movePlayer(playerToChange.id, -1)}
					onMoveLater={() => movePlayer(playerToChange.id, 1)}
					onClose={(name) => {
						const player = playerToChange
						setPlayerToChange(null)
						if (name !== undefined && name !== player.name)
							changePlayerName(player.id, name)
					}}
					onDelete={() => {
						const player = playerToChange
						setPlayerToChange(null)
						setConfirmation({
							title: `Delete ${player.name}?`,
							message: 'Their scores will be permanently removed.',
							confirmLabel: 'Delete Player',
							onConfirm: () => removePlayer(player.id),
						})
					}}
				/>
			)}

			<Dialog
				opened={roundSummaryOpen}
				ariaLabel={`Round ${currentRound} complete`}
				onClose={() => setRoundSummaryOpen(false)}
			>
				<h2 className="dialog-title">Round {currentRound} Complete</h2>
				{targetMessage && <p className="dialog-context">{targetMessage}</p>}
				<div className="round-summary-list">
					{players.map((player) => (
						<div key={player.id}>
							<span>{player.name}</span>
							<strong>{player.scores[currentRound - 1]}</strong>
							<small>Total {totals.get(player.id) ?? 0}</small>
						</div>
					))}
				</div>
				<div className="dialog-actions">
					{!winner && (
						<Button
							fullWidth
							onClick={() => {
								setRoundSummaryOpen(false)
								addRound()
							}}
						>
							Start Round {state.rounds.length + 1}
						</Button>
					)}
					{canEndGame && (
						<Button
							variant={winner ? 'primary' : 'secondary'}
							fullWidth
							onClick={endGame}
						>
							End Game
						</Button>
					)}
					<Button variant="ghost" fullWidth onClick={() => setRoundSummaryOpen(false)}>
						Stay on This Round
					</Button>
				</div>
			</Dialog>

			{confirmDialog}

			{toast && (
				<div className="app-toast" role="status">
					<span>{toast}</span>
					{undoState && (
						<button type="button" onClick={undoRemoveRound}>
							Undo
						</button>
					)}
				</div>
			)}
		</div>
	)
}
