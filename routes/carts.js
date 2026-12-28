import express from 'express'
import * as db from '../db/index.js'
import isAuthenticated from '../middleware/isAuthenticated.js'
import validateItem from '../middleware/validateItem.js'
import validateId from '../middleware/validateId.js'
import { isIntegerInRange } from '../utils.js'

const router = express.Router()

router.get('/me', isAuthenticated, async (req, res) => {
  const getCartResult = await db.query(
    `SELECT id FROM carts
    WHERE user_id = $1`,
    [req.session.userId])

  if (getCartResult.rows.length === 0) {
    return res.json({ items: [] })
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

    const getUserResult = await client.query(
      `SELECT deleted_at FROM users
      WHERE id = $1
        AND deleted_at IS NULL
      FOR UPDATE`,
      [req.session.userId]
    )

    if (getUserResult.rows.length === 0) {
      await client.query('ROLLBACK')
      return res.status(401).send()
    }

    const addCartResult = await client.query(
      `INSERT INTO carts (user_id)
      VALUES ($1)
      ON CONFLICT (user_id) DO SELECT
      RETURNING id`,
      [req.session.userId]
    )

    const cartId = addCartResult.rows[0].id
    const item = req.body

    const getProductResult = await client.query(
      `SELECT stock_quantity
      FROM products
      WHERE id = $1
      FOR SHARE`,
      [item.product_id]
    )

    if (getProductResult.rows.length === 0) {
      await client.query('ROLLBACK')
      return res.status(404).send()
    }

    const stockQuantity = getProductResult.rows[0].stock_quantity

    if (item.quantity > stockQuantity) {
      await client.query('ROLLBACK')
      return res.status(409).send()
    }

    const addCartItemResult = await client.query(
      `INSERT INTO cart_items (cart_id, product_id, quantity)
      VALUES ($1, $2, $3)
      ON CONFLICT (cart_id, product_id) DO UPDATE
        SET quantity = cart_items.quantity + $3
        WHERE (cart_items.quantity + $3) <= $4
      RETURNING *`,
      [cartId, item.product_id, item.quantity, stockQuantity]
    )

    if (addCartItemResult.rows.length === 0) {
      await client.query('ROLLBACK')
      return res.status(409).send()
    }

    await client.query('COMMIT')

    res.json(addCartItemResult.rows[0])
  } catch (err) {
    await client.query('ROLLBACK')

    if (err.code === '23503'
      && err.constraint === 'cart_items_product_id_fkey') {
      return res.status(404).send()
    }

    if (err.code === '23514'
      && err.constraint === 'cart_items_quantity_check') {
      return res.status(409).send()
    }

    throw err
  } finally {
    client.release()
  }
})

router.put('/me/items/:id', isAuthenticated, validateId, async (req, res) => {
  const item = req.body

  if (!item) {
    return res.status(400).json({ error: 'Request body is required.' })
  }

  if (!isIntegerInRange(item.quantity, 0, 99)) {
    return res.status(400).json({ error: 'Quantity must be an integer between 0 and 99.' })
  }

  const client = await db.connect()
  try {
    await client.query('BEGIN')

    const getUserResult = await client.query(
      `SELECT deleted_at FROM users
      WHERE id = $1
        AND deleted_at IS NULL
      FOR UPDATE`,
      [req.session.userId]
    )

    if (getUserResult.rows.length === 0) {
      await client.query('ROLLBACK')
      return res.status(401).send()
    }

    if (item.quantity === 0) {
      const deleteCartItemResult = await client.query(
        `DELETE from cart_items USING carts
        WHERE cart_items.cart_id = carts.id
          AND carts.user_id = $1
          AND cart_items.product_id = $2`,
        [req.session.userId, req.id]
      )

      if (deleteCartItemResult.rowCount === 0) {
        await client.query('ROLLBACK')
        return res.status(404).json({ error: 'Product not found in cart.' })
      }

      await client.query('COMMIT')
      return res.status(204).send()
    }

    const getStockResult = await client.query(
      `SELECT stock_quantity
      FROM products, cart_items, carts
      WHERE products.id = cart_items.product_id
        AND carts.id = cart_items.cart_id
        AND carts.user_id = $1
        AND products.id = $2
      FOR SHARE OF products`,
      [req.session.userId, req.id]
    )

    if (getStockResult.rows.length === 0) {
      await client.query('ROLLBACK')
      return res.status(404).json({ error: 'Product not found in cart.' })
    }

    const stockQuantity = getStockResult.rows[0].stock_quantity
    if (item.quantity > stockQuantity) {
      await client.query('ROLLBACK')
      return res.status(409).json({ error: `Available stock: ${stockQuantity}.` })
    }

    const updateCartItemResult = await client.query(
      `UPDATE cart_items
      SET quantity = $1
      FROM carts
      WHERE cart_items.cart_id = carts.id
        AND carts.user_id = $2
        AND product_id = $3
      RETURNING product_id, quantity`,
      [item.quantity, req.session.userId, req.id]
    )

    if (updateCartItemResult.rows.length === 0) {
      await client.query('ROLLBACK')
      return res.status(404).json({ error: 'Product not found in cart.' })
    }

    await client.query('COMMIT')
    res.json(updateCartItemResult.rows[0])
  } catch (err) {
    await client.query('ROLLBACK')
    throw err
  } finally {
    client.release()
  }
})

export default router
