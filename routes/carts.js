import express from 'express'
import * as db from '../db/index.js'
import isAuthenticated from '../middleware/isAuthenticated.js'
import validateItem from '../middleware/validateItem.js'

const router = express.Router()

router.get('/me', isAuthenticated, async (req, res) => {
  const getCartResult = await db.query(
    `SELECT id FROM carts
    WHERE user_id = $1`,
    [req.session.userId])

  if (getCartResult.rows.length === 0) {
    return res.status(404).send()
  }

  const cartId = getCartResult.rows[0].id

  const getCartItemsResult = await db.query(
    `SELECT product_id, quantity
    FROM cart_items
    WHERE cart_id = $1`,
    [cartId]
  )

  res.json({ items: getCartItemsResult.rows })
})

router.post('/me/items', isAuthenticated, validateItem, async (req, res) => {
  const client = await db.connect()

  try {
    await client.query('BEGIN')
    const addCartResult = await client.query(
      `INSERT INTO carts (user_id)
      VALUES ($1)
      ON CONFLICT (user_id) DO SELECT
      RETURNING id`,
      [req.session.userId]
    )

    const cartId = addCartResult.rows[0].id
    const item = req.body

    const addCartItemResult = await client.query(
      `INSERT INTO cart_items (cart_id, product_id, quantity)
      VALUES ($1, $2, $3)
      ON CONFLICT (cart_id, product_id) DO UPDATE
        SET quantity = cart_items.quantity + $3
      RETURNING *`,
      [cartId, item.product_id, item.quantity]
    )
    await client.query('COMMIT')

    res.json(addCartItemResult.rows[0])
  } catch (err) {
    await client.query('ROLLBACK')

    if (err.code === '23503'
      && err.constraint === 'cart_items_product_id_fkey') {
      return res.status(404).send()
    }

    throw err
  } finally {
    client.release()
  }
})

export default router
