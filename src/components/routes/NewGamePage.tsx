import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { games } from '../../games'
import { createGameScorecard, gameScorecardPath } from '../../services/gameScorecards.ts'
import { createQuickScorecard, quickScorecardPath } from '../../services/quickScorecards.ts'

export default function NewGamePage() {
	const navigate = useNavigate()
	const [saveFailed, setSaveFailed] = useState(false)

	const startPremade = (gameId: string) => {
		const id = createGameScorecard(gameId)
		if (id) navigate(gameScorecardPath(gameId, id))
		else setSaveFailed(true)
	}

	const startCustom = () => {
		const id = createQuickScorecard()
		if (id) navigate(quickScorecardPath(id))
		else setSaveFailed(true)
	}

	return (
		<main className="home-page home-screen">
			<div className="home-screen__content">
				<Link className="section-home-link" to="/">
					<span aria-hidden="true">←</span> Home
				</Link>
				<h1 className="page-title">New Game</h1>
				<section className="home-section">
					<h2>Premade Scorecards</h2>
					<ul className="game-list">
						{games.map((game) => (
							<li key={game.id}>
								<button
									className="game-list__link"
									type="button"
									onClick={() => startPremade(game.id)}
								>
									<span className="game-list__details">
										<strong className="game-list__name">{game.name}</strong>
										{game.description && <small>{game.description}</small>}
									</span>
									<span className="game-list__meta">
										{game.maxPlayers
											? `${game.minPlayers}–${game.maxPlayers}`
											: `${game.minPlayers}+`}{' '}
										players
										<span aria-hidden="true" className="game-list__chevron">
											›
										</span>
									</span>
								</button>
							</li>
						))}
					</ul>
				</section>
			</div>
			<div className="home-screen__actions">
				{saveFailed && (
					<p className="scorecard-error" role="alert">
						The scorecard couldn't be saved on this device.
					</p>
				)}
				<button type="button" className="quick-scorecard-card" onClick={startCustom}>
					<span className="quick-scorecard-card__icon" aria-hidden="true">
						＋
					</span>
					<span>
						<strong>New Custom Scorecard</strong>
						<small>For any game</small>
					</span>
					<b aria-hidden="true">›</b>
				</button>
			</div>
		</main>
	)
}
