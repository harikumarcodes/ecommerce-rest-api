import express from 'express'
import * as db from '../db/index.js'
import isAuthenticated from '../middleware/isAuthenticated.js'
import validateId from '../middleware/validateId.js'

const router = express.Router()

router.get('/', isAuthenticated, async (req, res) => {
  const getOrdersResult = await db.query(
    `SELECT product_id, quantity, unit_price,
      id as order_id, created_at, status, total
    FROM orders, order_items
    WHERE orders.user_id = $1
      AND order_items.order_id = orders.id`,
    [req.session.userId]
  )

  if (getOrdersResult.rows.length === 0) {
    return res.json({ orders: [] })
  }

  const orders = getOrdersResult.rows.reduce((result, row) => {
    if (!result[row.order_id]) {
      result[row.order_id] = {
        order_id: row.order_id,
        created_at: row.created_at,
        status: row.status,
        total: row.total,
        items: []
      }
    }

    const item = {
      product_id: row.product_id,
      quantity: row.quantity,
      unit_price: row.unit_price
    }

    result[row.order_id].items.push(item)
    return result
  }, {})

  res.json({ orders: Object.values(orders) })
})

router.get('/:id', isAuthenticated, validateId, async (req, res) => {
  const getOrderResult = await db.query(
    `SELECT product_id, quantity, unit_price,
      id as order_id, created_at, status, total
    FROM orders, order_items
    WHERE orders.user_id = $1
      AND order_items.order_id = orders.id
      AND order_items.order_id = $2`,
    [req.session.userId, req.id]
  )

  if (getOrderResult.rows.length === 0) {
    return res.status(404).send()
  }

  const items = getOrderResult.rows.map(row => ({
    product_id: row.product_id,
    quantity: row.quantity,
    unit_price: row.unit_price
  }))

  const firstRow = getOrderResult.rows[0]
  res.json({
    order_id: firstRow.order_id,
    created_at: firstRow.created_at,
    status: firstRow.status,
    total: firstRow.total,
    items
  })
})

export default router
