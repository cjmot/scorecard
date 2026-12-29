import { Outlet } from 'react-router-dom'

export default function Shell() {
	return (
		<div className="app-page">
			<Outlet />
		</div>
	)
}
