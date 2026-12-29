import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'

export default function GameHeader({ title, children }: { title: string; children?: ReactNode }) {
	return (
		<header className="game-header">
			<div className="game-header__bar">
				<Link className="game-home-link" to="/" aria-label="Back to Home">
					<span aria-hidden="true">‹</span> Home
				</Link>
				<h1 className="page-title">{title}</h1>
			</div>
			{children}
		</header>
	)
}
