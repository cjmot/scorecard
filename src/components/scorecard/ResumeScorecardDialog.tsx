import { useEffect, useId, useRef, useState } from 'react'
import Button from '../ui/Button.tsx'
import Dialog from '../ui/Dialog.tsx'

interface Props {
	minimumTarget: number
	initialTarget: number
	onResume: (target: number | null) => boolean
	onCancel: () => void
}

export default function ResumeScorecardDialog({
	minimumTarget,
	initialTarget,
	onResume,
	onCancel,
}: Props) {
	const [target, setTarget] = useState(String(initialTarget))
	const [failed, setFailed] = useState(false)
	const heading = useRef<HTMLHeadingElement>(null)
	const hintId = useId()
	const points = Number(target)
	const targetIsValid = Number.isSafeInteger(points) && points >= minimumTarget

	useEffect(() => {
		const trigger = document.activeElement
		heading.current?.focus()
		return () => {
			if (trigger instanceof HTMLElement && trigger.isConnected) trigger.focus()
		}
	}, [])

	const resume = (newTarget: number | null) => {
		if (!onResume(newTarget)) setFailed(true)
	}

	return (
		<Dialog opened ariaLabel="Resume Scorecard" onClose={onCancel}>
			<form
				onSubmit={(event) => {
					event.preventDefault()
					if (targetIsValid) resume(points)
				}}
			>
				<h2 className="dialog-title" ref={heading} tabIndex={-1}>
					Resume Scorecard
				</h2>
				<label className="flex flex-col gap-2">
					<span className="font-semibold">New winning target</span>
					<input
						className="app-input"
						type="number"
						inputMode="numeric"
						min={minimumTarget}
						max={Number.MAX_SAFE_INTEGER}
						step={1}
						required
						aria-describedby={hintId}
						value={target}
						onChange={(event) => {
							setTarget(event.target.value)
							setFailed(false)
						}}
					/>
				</label>
				<p className="mt-2 text-sm text-slate-600" id={hintId}>
					Enter at least {minimumTarget} points to set a new target.
				</p>
				{failed && (
					<p className="scorecard-error" role="alert">
						The scorecard couldn't be resumed. Try again.
					</p>
				)}
				<div className="dialog-actions">
					<Button type="submit" fullWidth disabled={!targetIsValid}>
						Resume with Target
					</Button>
					<Button variant="secondary" fullWidth onClick={() => resume(null)}>
						Play Endless
					</Button>
					<Button variant="ghost" fullWidth onClick={onCancel}>
						Cancel
					</Button>
				</div>
			</form>
		</Dialog>
	)
}
