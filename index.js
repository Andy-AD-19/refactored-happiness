// index.js
const express = require('express')
const app = express()
const cors = require('cors')

app.use(cors())
app.use(express.static('public'))
app.use(express.urlencoded({ extended: true }))

// In-memory storage (replaces MongoDB)
let users = []
let exercises = []

// Helper: generate short ID
const generateId = () => Math.random().toString(36).substr(2, 9)

// GET home
app.get('/', (req, res) => {
	res.sendFile(__dirname + '/views/index.html')
})

// POST /api/users → create user
app.post('/api/users', (req, res) => {
	const { username } = req.body
	if (!username) return res.status(400).json({ error: 'username required' })

	const newUser = { username, _id: generateId() }
	users.push(newUser)
	res.json({ username: newUser.username, _id: newUser._id })
})

// GET /api/users → all users
app.get('/api/users', (req, res) => {
	res.json(users.map((u) => ({ username: u.username, _id: u._id })))
})

// POST /api/users/:_id/exercises → add exercise
app.post('/api/users/:_id/exercises', (req, res) => {
	const { _id } = req.params
	const { description, duration, date } = req.body

	if (!description || !duration)
		return res.status(400).json({ error: 'description and duration required' })

	const user = users.find((u) => u._id === _id)
	if (!user) return res.status(404).json({ error: 'user not found' })

	const exerciseDate =
		date && !isNaN(new Date(date)) ? new Date(date) : new Date()
	const newExercise = {
		userId: _id,
		description,
		duration: Number(duration),
		date: exerciseDate,
	}
	exercises.push(newExercise)

	res.json({
		username: user.username,
		description,
		duration: Number(duration),
		date: exerciseDate.toDateString(),
		_id: user._id,
	})
})

// GET /api/users/:_id/logs → exercise log
app.get('/api/users/:_id/logs', (req, res) => {
	const { _id } = req.params
	const { from, to, limit } = req.query

	const user = users.find((u) => u._id === _id)
	if (!user) return res.status(404).json({ error: 'user not found' })

	let log = exercises
		.filter((ex) => ex.userId === _id)
		.map((ex) => ({
			description: ex.description,
			duration: ex.duration,
			date: ex.date.toDateString(),
		}))

	// Filter by date range
	if (from) {
		const fromDate = new Date(from)
		if (isNaN(fromDate))
			return res.status(400).json({ error: 'invalid from date' })
		log = log.filter((ex) => new Date(ex.date) >= fromDate)
	}
	if (to) {
		const toDate = new Date(to)
		if (isNaN(toDate)) return res.status(400).json({ error: 'invalid to date' })
		const endOfDay = new Date(toDate)
		endOfDay.setHours(23, 59, 59, 999)
		log = log.filter((ex) => new Date(ex.date) <= endOfDay)
	}

	// Apply limit
	if (limit) {
		const lim = parseInt(limit, 10)
		if (isNaN(lim) || lim < 0)
			return res.status(400).json({ error: 'invalid limit' })
		if (lim === 0) log = []
		else log = log.slice(0, lim)
	}

	const response = {
		username: user.username,
		count: log.length,
		_id: user._id,
		log,
	}

	if (from) response.from = from
	if (to) response.to = to

	res.json(response)
})

// Start server
const PORT = process.env.PORT || 3000
app.listen(PORT, () => {
	console.log(`App running on http://localhost:${PORT}`)
})
