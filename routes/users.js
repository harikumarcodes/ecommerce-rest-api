import express from 'express'
import * as db from '../db/index.js'
import bcrypt from 'bcrypt'
import validateUser from '../middleware/validateUser.js'

const router = express.Router()

router.post('/register', validateUser, async (req, res) => {
  const user = req.body

  const hash = await bcrypt.hash(user.password, 10)

  const result = await db.query(
    `INSERT INTO users (email, password_hash)
    VALUES($1, $2)
    ON CONFLICT (email) DO NOTHING
    RETURNING id, email`,
    [user.email, hash]
  )

  if (result.rows.length === 0) {
    return res.status(409).send()
  }

  res.status(201).json(result.rows[0])
})

router.post('/login', validateUser, async (req, res) => {
  const user = req.body

  const result = await db.query(
    `SELECT * FROM users
    WHERE email = $1`,
    [user.email]
  )

  if (result.rows.length === 0) {
    return res.status(401).send()
  }

  const storedUser = result.rows[0]
  const success = await bcrypt.compare(user.password,
    storedUser.password_hash)

  if (!success) {
    return res.status(401).send()
  }

  return res.json({
    id: storedUser.id,
    email: storedUser.email
  })
})

export default router
