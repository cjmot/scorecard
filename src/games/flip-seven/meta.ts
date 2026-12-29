import type { GameDefinition } from '../types.ts'

export const FLIP_SEVEN: GameDefinition = {
	id: 'flip-7',
	name: 'Flip 7',
	minPlayers: 3,
	description: 'Press-your-luck card game with a 200-point target.',
	scoringDirection: 'highest',
	winningScore: 200,
	quickScores: [0, 5, 10, 15, 20, 25, 30, 35, 40, 50, 60, 75],
	rulesUrl: 'https://theop.games/pages/flip-7-faqs',
	rules: `
SETUP
Shuffle the Flip 7 deck and choose a dealer. Deal one face-up card to each player, including the dealer. Resolve any action card as it comes up, then resume dealing.

TAKING A TURN
• Hit to reveal one more card. If its number matches one you already have, you bust and score 0 for the round unless you use a Second Chance.
• Stay to bank your points and sit out the rest of the round. You need at least one card in front of you to stay.
• Play continues in order among the players still in the round.

ACTION CARDS
For Freeze or Flip Three, the player who draws it chooses any active player, including themselves. If you’re the only active player, choose yourself.

• Freeze makes the chosen player bank their points and leave the round.
• Flip Three makes the chosen player take up to three cards, one at a time. Stop if they bust or reach seven different numbers. Resolve any Freeze or Flip Three they draw afterward if they’re still active. Second Chance can be used during the sequence.
• Second Chance cancels a duplicate and is discarded along with that number card. You can hold one at a time. Pass an extra to an eligible active player or discard it if nobody can take it. Unused Second Chances expire at the end of the round.

MODIFIER CARDS
• +2, +4, +6, +8, and +10 add the printed points to your round total.
• ×2 doubles the sum of your number cards. Apply it before adding any + cards or the 15-point Flip 7 bonus.

ENDING A ROUND
The round ends when nobody is left to take a turn, or as soon as someone collects seven different number cards (action and modifier cards not included). Everyone who avoided a bust then scores their cards.

Pass the deck to the left for the next round. If the deck runs out, shuffle the discards and leave the current round’s cards on the table.

SCORING
Enter 0 for a bust. Otherwise, add up your number cards, apply your modifiers, then add 15 points if you collected seven different numbers.

Example: 2, 5, and 9 with ×2 and +4 score (2 + 5 + 9) × 2 + 4 = 36.

WINNING
Check totals after everyone scores the round. Once someone reaches the winning target of 200 points, the highest total wins. If players share the lead, everyone keeps playing until there’s one leader. When you resume a completed scorecard, you can choose a new target or play endlessly.
`,
}
