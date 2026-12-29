import type { GameDefinition } from '../../games/types.ts'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { gameScorecardStorage } from '../../services/gameScorecards.ts'
import Rules from '../Rules.tsx'
import GameHeader from '../layout/GameHeader.tsx'
import PremadeScorecard from '../scorecard/PremadeScorecard.tsx'

interface Props {
	game: GameDefinition
}

export default function GamePage({ game }: Props) {
	const { sessionId } = useParams()
	const [searchParams, setSearchParams] = useSearchParams()
	const segmentActive = searchParams.get('view') === 'rules' ? 'rules' : 'scorecard'
	const storageKey = sessionId
		? gameScorecardStorage(game.id, sessionId).key
		: game.legacyStorageKey

	const setSegmentActive = (view: 'rules' | 'scorecard') => {
		const nextParams = new URLSearchParams(searchParams)
		if (view === 'rules') nextParams.set('view', view)
		else nextParams.delete('view')
		setSearchParams(nextParams, { replace: true })
	}

	return (
		<div className="game-page">
			<GameHeader title={game.name.toUpperCase()}>
				<div className="segmented-control" role="tablist" aria-label={`${game.name} view`}>
					<button
						className="segmented-control__button"
						aria-selected={segmentActive === 'scorecard'}
						role="tab"
						onClick={() => setSegmentActive('scorecard')}
					>
						Scorecard
					</button>
					<button
						className="segmented-control__button"
						aria-selected={segmentActive === 'rules'}
						role="tab"
						onClick={() => setSegmentActive('rules')}
					>
						Rules
					</button>
				</div>
			</GameHeader>

			<main className="game-content">
				{segmentActive === 'rules' ? (
					<Rules rules={game.rules} rulesUrl={game.rulesUrl} />
				) : storageKey ? (
					<PremadeScorecard
						key={storageKey}
						game={game}
						storageKey={storageKey}
						existingOnly={Boolean(sessionId)}
					/>
				) : (
					<Link className="app-button app-button--primary" to="/new-game">
						Choose a New Game
					</Link>
				)}
			</main>
		</div>
	)
}
