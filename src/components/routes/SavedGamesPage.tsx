import { Link } from 'react-router-dom'
import { games } from '../../games'
import { useEffect, useId, useState } from 'react'
import {
	gameScorecardPath,
	gameScorecardStorage,
	listGameScorecards,
} from '../../services/gameScorecards.ts'
import { createScorecardStorage, type ScorecardState } from '../../services/scorecardStorage.ts'
import {
	deleteQuickScorecard,
	listQuickScorecards,
	quickScorecardPath,
} from '../../services/quickScorecards.ts'
import { getStandings } from '../../services/scorecardStandings.ts'
import ConfirmDialog from '../ui/ConfirmDialog.tsx'

interface Session {
	href: string
	title: string
	state: ScorecardState
	scoringDirection: 'lowest' | 'highest'
	deleteCard?: () => boolean
}

function loadSessions(): Session[] {
	const sessions: Session[] = listQuickScorecards().map(({ id, state }) => ({
		href: quickScorecardPath(id),
		title: state.settings?.title.trim() || 'Quick Scorecard',
		state,
		scoringDirection: state.settings?.scoringDirection ?? 'highest',
		deleteCard: () => deleteQuickScorecard(id),
	}))
	for (const game of games) {
		for (const { id, state } of listGameScorecards(game.id)) {
			sessions.push({
				title: game.name,
				href: gameScorecardPath(game.id, id),
				state,
				scoringDirection: game.scoringDirection,
				deleteCard: () => gameScorecardStorage(game.id, id).clear(),
			})
		}

		if (!game.legacyStorageKey) continue
		const saved = createScorecardStorage(game.legacyStorageKey).load()
		if (saved?.players.length) {
			sessions.push({
				title: game.name,
				href: `/games/${game.id}?view=scorecard`,
				state: saved,
				scoringDirection: game.scoringDirection,
			})
		}
	}
	return sessions.sort((a, b) => (b.state.createdAt ?? 0) - (a.state.createdAt ?? 0))
}

function describeResult(session: Session) {
	const winners = getStandings(session.state, session.scoringDirection).filter(
		({ rank }) => rank === 1
	)
	if (winners.length === 0) return 'Game complete'

	const points = `${winners[0].total} ${winners[0].total === 1 ? 'point' : 'points'}`
	if (winners.length === 1) return `${winners[0].player.name} won with ${points}`
	if (winners.length === 2)
		return `${winners[0].player.name} and ${winners[1].player.name} tied at ${points}`
	return `${winners.length} players tied at ${points}`
}

function SessionCard({ session, onDelete }: { session: Session; onDelete: () => void }) {
	const id = useId()
	const { title, href, state, deleteCard } = session
	const { players, rounds, finished } = state
	const roundCount = rounds.length
	const status = finished ? 'complete' : players.length > 0 ? 'playing' : 'setup'
	const action = finished ? 'View results' : status === 'setup' ? 'Continue set up' : 'Resume'
	const names = players
		.slice(0, 2)
		.map(({ name }) => name)
		.join(', ')
	const morePlayers = players.length - 2

	return (
		<li className="session-card" data-status={status}>
			<Link
				className="session-card__link"
				to={href}
				aria-labelledby={`${id}-action ${id}-title`}
				aria-describedby={
					players.length ? `${id}-progress ${id}-players` : `${id}-progress`
				}
			>
				<div className="session-card__body">
					<h2 id={`${id}-title`}>{title}</h2>
					{players.length > 0 && (
						<p className="session-card__players" id={`${id}-players`}>
							{names}
							{morePlayers > 0 && ` +${morePlayers} more`}
						</p>
					)}
					<div className="session-card__progress" id={`${id}-progress`}>
						<span>
							{finished
								? describeResult(session)
								: `${roundCount} ${roundCount === 1 ? 'round' : 'rounds'}`}
						</span>
					</div>
				</div>
				<div className="session-card__footer">
					<span id={`${id}-action`}>{action}</span>
					<span aria-hidden="true">→</span>
				</div>
			</Link>
			{deleteCard && (
				<button
					type="button"
					className="session-card__delete"
					aria-label={`Delete ${title}`}
					onClick={onDelete}
				>
					Delete
				</button>
			)}
		</li>
	)
}

export default function SavedGamesPage({ completed }: { completed: boolean }) {
	const [sessions, setSessions] = useState(loadSessions)
	const [toDelete, setToDelete] = useState<Session | null>(null)
	const [error, setError] = useState('')
	const visibleSessions = sessions.filter(({ state }) => Boolean(state.finished) === completed)

	useEffect(() => {
		const refresh = () => setSessions(loadSessions())
		window.addEventListener('storage', refresh)
		return () => window.removeEventListener('storage', refresh)
	}, [])

	const confirmDelete = () => {
		if (!toDelete?.deleteCard) return
		if (toDelete.deleteCard()) {
			setSessions(loadSessions())
			setError('')
		} else {
			setError("The scorecard couldn't be deleted on this device.")
		}
		setToDelete(null)
	}

	return (
		<main className="home-page">
			<Link className="section-home-link" to="/">
				<span aria-hidden="true">←</span> Home
			</Link>
			<h1 className="page-title">{completed ? 'Completed Games' : 'Continue Playing'}</h1>
			{error && (
				<p className="scorecard-error" role="alert">
					{error}
				</p>
			)}
			{visibleSessions.length > 0 ? (
				<ul className="session-list home-section">
					{visibleSessions.map((session) => (
						<SessionCard
							key={session.href}
							session={session}
							onDelete={() => setToDelete(session)}
						/>
					))}
				</ul>
			) : (
				<div className="scorecard-empty">
					<strong>{completed ? 'No completed games yet' : 'No games in progress'}</strong>
					{!completed && <Link to="/new-game">Start a new game</Link>}
				</div>
			)}
			<ConfirmDialog
				opened={toDelete !== null}
				title={`Delete ${toDelete?.title ?? 'scorecard'}?`}
				message="This permanently deletes the scorecard, its players, and its scores from this device."
				confirmLabel="Delete Scorecard"
				onCancel={() => setToDelete(null)}
				onConfirm={confirmDelete}
			/>
		</main>
	)
}
