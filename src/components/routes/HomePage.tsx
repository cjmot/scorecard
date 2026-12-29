import { Link } from 'react-router-dom'

const feedbackEmail = import.meta.env.VITE_PUBLIC_FEEDBACK_EMAIL?.trim()
const sourceUrl = import.meta.env.VITE_PUBLIC_SOURCE_URL?.trim()

export default function HomePage() {
	return (
		<div className="home-landing">
			<main className="home-page">
				<h1 className="page-title">Scorecard</h1>
				<nav aria-label="Game sections" className="home-section">
					<ul className="home-nav">
						<li>
							<Link className="home-nav__link home-nav__link--primary" to="/new-game">
								New Game <span aria-hidden="true">→</span>
							</Link>
						</li>
						<li>
							<Link className="home-nav__link" to="/continue">
								Continue Playing <span aria-hidden="true">→</span>
							</Link>
						</li>
						<li>
							<Link className="home-nav__link" to="/completed">
								Completed Games <span aria-hidden="true">→</span>
							</Link>
						</li>
					</ul>
				</nav>
			</main>
			<footer className="home-footer">
				{feedbackEmail && (
					<span className="w-full">
						Have feedback? Contact us at{' '}
						<a href={`mailto:${feedbackEmail}`}>{feedbackEmail}</a>
					</span>
				)}
				<span>© {new Date().getFullYear()} Scorecard</span>
				{sourceUrl?.startsWith('https://') && (
					<a href={sourceUrl} target="_blank" rel="noopener noreferrer">
						Source
					</a>
				)}
			</footer>
		</div>
	)
}
