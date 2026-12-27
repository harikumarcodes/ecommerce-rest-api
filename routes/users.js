import express from 'express'
import bcrypt from 'bcrypt'

import * as db from '../db/index.js'
import validateUser from '../middleware/validateUser.js'
import validateId from '../middleware/validateId.js'
import isAuthenticated from '../middleware/isAuthenticated.js'
import { isValidEmail, isValidPassword } from '../utils.js'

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

router.post('/login', validateUser, async (req, res, next) => {
  const user = req.body

  const result = await db.query(
    `SELECT * FROM users
    WHERE email = $1
      AND deleted_at IS NULL`,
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

  req.session.regenerate(err => {
    if (err) {
      return next(err)
    }

    req.session.userId = storedUser.id

    return res.json({
      id: storedUser.id,
      email: storedUser.email
    })
  })
})

router.get('/me', isAuthenticated, async (req, res) => {
  const result = await db.query(
    `SELECT id, email
    FROM users
    WHERE id = $1`,
    [req.session.userId]
  )

  if (result.rows.length === 0) {
    return res.status(404).send()
  }

  const user = result.rows[0]
  return res.json(user)
})

router.post('/logout', isAuthenticated, (req, res, next) => {
  req.session.destroy(err => {
    if (err) {
      return next(err)
    }

    res.clearCookie('connect.sid')
    res.status(204).send()
  })
})

router.put('/:id', validateId, isAuthenticated, async (req, res) => {
  const isOwner = req.id === req.session.userId
  if (!isOwner) {
    return res.status(403).send()
  }

  if (!req.body) {
    return res.status(400).send()
  }

  const email = req.body.email
  if (!isValidEmail(email)) {
    return res.status(400).send()
  }

  const normalisedEmail = email.trim().toLowerCase()

  try {
    const result = await db.query(
      `UPDATE users
      SET email = $1
      WHERE id = $2
        AND deleted_at IS NULL
      RETURNING id, email`,
      [normalisedEmail, req.id]
    )

    if (result.rows.length === 0) {
      return res.status(404).send()
    }

    return res.json(result.rows[0])
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).send()
    }

    throw err
  }
})

router.put('/:id/password', validateId, isAuthenticated, async (req, res) => {
  const isOwner = req.id === req.session.userId
  if (!isOwner) {
    return res.status(403).send()
  }

  if (!req.body) {
    return res.status(400).send()
  }

  const currentPassword = req.body.currentPassword
  const newPassword = req.body.newPassword
  if (!isValidPassword(currentPassword)
      || !isValidPassword(newPassword)) {
    return res.status(400).send()
  }

  const getHashResult = await db.query(
    `SELECT password_hash
    FROM users
    WHERE id = $1`,
    [req.id]
  )

  if (getHashResult.rows.length === 0) {
    return res.status(404).send()
  }

  const currentHash = getHashResult.rows[0].password_hash
  const currentPasswordMatches = await bcrypt.compare(
    currentPassword, currentHash)

  if (!currentPasswordMatches) {
    return res.status(403).send()
  }

  const newHash = await bcrypt.hash(newPassword, 10)

  const updatePasswordResult = await db.query(
    `UPDATE users
    SET password_hash = $1
    WHERE id = $2
      AND password_hash = $3
      AND deleted_at IS NULL
    RETURNING id, email`,
    [newHash, req.id, currentHash]
  )

  if (updatePasswordResult.rows.length === 0) {
    return res.status(403).send()
  }

  return res.json(updatePasswordResult.rows[0])
})

router.delete('/:id/delete', validateId, isAuthenticated, async (req, res, next) => {
  const isOwner = req.id === req.session.userId
  if (!isOwner) {
    return res.status(403).send()
  }

  if (!req.body) {
    return res.status(400).send()
  }

  const currentPassword = req.body.currentPassword
  if (!isValidPassword(currentPassword)) {
    return res.status(400).send()
  }

  const getHashResult = await db.query(
    `SELECT password_hash
    FROM users
    WHERE id = $1`,
    [req.id]
  )

  if (getHashResult.rows.length === 0) {
    return res.status(404).send()
  }

  const currentHash = getHashResult.rows[0].password_hash
  const currentPasswordMatches = await bcrypt.compare(
    currentPassword, currentHash)

  if (!currentPasswordMatches) {
    return res.status(403).send()
  }

  const client = await db.connect()
  try {
    await client.query('BEGIN')

    const emailReplacement = `deleted-user-${req.id}`
    const softDeleteResult = await client.query(
      `UPDATE users
      SET (email, deleted_at)
        = ($1, CURRENT_TIMESTAMP)
      WHERE id = $2
        AND password_hash = $3
        AND deleted_at IS NULL
      RETURNING id, email, deleted_at`,
      [emailReplacement, req.id, currentHash]
    )

    if (softDeleteResult.rows.length === 0) {
      await client.query('ROLLBACK')
      return res.status(403).send()
    }

    await client.query(
      `DELETE from carts
      WHERE user_id = $1`,
      [req.session.userId]
    )

    await client.query('COMMIT')
    req.session.regenerate(err => {
      if (err) {
        return next(err)
      }

      req.session.userId = null

      return res.json(softDeleteResult.rows[0])
    })
  } catch (err) {
    await client.query('ROLLBACK')
    throw err
  } finally {
    client.release()
  }
})

export default router
