import * as db from '../db/index.js'

const isAuthenticated = async (req, res, next) => {
  if (!req.session.userId) {
    return res.status(401).send()
  }

  const result = await db.query(
    `SELECT deleted_at
    FROM users
    WHERE id = $1`,
    [req.session.userId]
  )

  if (result.rows.length === 0) {
    return res.status(401).send()
  }

  const deletedUser = result.rows[0].deleted_at !== null
  if (deletedUser) {
    return res.status(401).send()
  }

  next()
}

export default isAuthenticated
