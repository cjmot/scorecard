import { Route, Routes as RouterRoutes } from 'react-router-dom'
import Shell from '../layout/Shell'
import HomePage from './HomePage'
import { games } from '../../games'
import GamePage from './GamePage'
import NotFoundPage from './NotFoundPage'
import GenericScorecardPage from './GenericScorecardPage.tsx'
import NewGamePage from './NewGamePage.tsx'
import SavedGamesPage from './SavedGamesPage.tsx'

export default function Routes() {
	return (
		<>
			<RouterRoutes>
				<Route element={<Shell />}>
					<Route index element={<HomePage />} />
					<Route path="/new-game" element={<NewGamePage />} />
					<Route path="/continue" element={<SavedGamesPage completed={false} />} />
					<Route path="/completed" element={<SavedGamesPage completed />} />
					<Route path="/scorecard/:id?" element={<GenericScorecardPage />} />

					{games.map((game) => (
						<Route
							path={`/games/${game.id}/:sessionId?`}
							element={<GamePage game={game} />}
							key={game.id}
						/>
					))}

					{/* 404 inside shell */}
					<Route path="*" element={<NotFoundPage />} />
				</Route>
			</RouterRoutes>
		</>
	)
}
