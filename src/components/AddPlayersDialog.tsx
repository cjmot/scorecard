import { useEffect, useRef, useState } from 'react'
import type { Player } from '../games/types.ts'
import Button from './ui/Button'
import Dialog from './ui/Dialog'

interface Props {
	sheetOpened: boolean
	players: Player[]
	onAdd: (name: string) => boolean
	onClose: () => void
}

export default function AddPlayersDialog({ sheetOpened, players, onAdd, onClose }: Props) {
	const [name, setName] = useState('')
	const [error, setError] = useState('')
	const inputRef = useRef<HTMLInputElement>(null)
	const closeDialog = () => {
		setName('')
		setError('')
		onClose()
	}

	useEffect(() => {
		if (!sheetOpened) return
		const trigger = document.activeElement
		const timer = window.setTimeout(() => {
			inputRef.current?.focus()
		}, 0)
		return () => {
			window.clearTimeout(timer)
			if (trigger instanceof HTMLElement && trigger.isConnected) trigger.focus()
		}
	}, [sheetOpened])

	return (
		<Dialog opened={sheetOpened} ariaLabel="Add players" onClose={closeDialog}>
			<form
				onSubmit={(event) => {
					event.preventDefault()
					const trimmedName = name.trim()
					if (!trimmedName) return
					if (
						players.some(
							(player) => player.name.toLowerCase() === trimmedName.toLowerCase()
						)
					) {
						setError('That player name is already in use.')
					} else if (onAdd(trimmedName)) {
						setName('')
						setError('')
					} else {
						setError("The player couldn't be added. Try again.")
					}
					inputRef.current?.focus()
				}}
			>
				<h2 className="dialog-title">Add Players</h2>
				{players.length > 0 && (
					<ul className="dialog-player-list" aria-label="Players on this scorecard">
						{players.map((player) => (
							<li key={player.id}>{player.name}</li>
						))}
					</ul>
				)}
				<input
					ref={inputRef}
					id="new-player-input"
					className="app-input"
					type="text"
					required
					placeholder="Name"
					aria-label="Player name"
					aria-invalid={Boolean(error)}
					aria-describedby={error ? 'add-player-error' : undefined}
					autoComplete="off"
					value={name}
					onChange={(e) => {
						setName(e.target.value)
						setError('')
					}}
				/>
				{error && (
					<p className="scorecard-error" id="add-player-error" role="alert">
						{error}
					</p>
				)}
				<div className="dialog-actions">
					<Button type="submit" fullWidth disabled={!name.trim()}>
						Add Player
					</Button>
					<Button variant="ghost" fullWidth onClick={closeDialog}>
						{players.length > 0 ? 'Done' : 'Cancel'}
					</Button>
				</div>
			</form>
		</Dialog>
	)
}
