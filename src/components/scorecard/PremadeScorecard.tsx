import { Link } from 'react-router-dom'
import Scorecard from './Scorecard.tsx'
import { usePersistentScorecard } from '../../hooks/scorecard/usePersistentScorecard.ts'
import type { GameDefinition } from '../../games/types.ts'

interface Props {
	game: GameDefinition
	storageKey: string
	existingOnly: boolean
}

export default function PremadeScorecard({ game, storageKey, existingOnly }: Props) {
	const { state, setState, saveFailed } = usePersistentScorecard(storageKey, existingOnly)
	if (!state) {
		return (
			<div className="scorecard-empty">
				<strong>Scorecard unavailable</strong>
				<Link to="/">Back to Home</Link>
			</div>
		)
	}

	return (
		<Scorecard
			state={state}
			setState={setState}
			saveFailed={saveFailed}
			scoringDirection={game.scoringDirection}
			winningScore={game.winningScore}
			quickScores={game.quickScores}
		/>
	)
}
