import express from 'express'
import * as db from '../db/index.js'
import validateProduct from '../middleware/validateProduct.js'

const router = express.Router()

router.get('/', async (req, res) => {
  const result = await db.query('SELECT * FROM products')
  res.json(result.rows)
})

router.get('/:id', async (req, res) => {
  const result = await db.query(
    'SELECT * FROM products WHERE id = $1', [req.params.id])

  if (result.rows.length === 0) {
    return res.status(404).send()
  }

  res.json(result.rows[0])
})

router.post('/', validateProduct, async (req, res) => {
  const product = req.body

  const result = await db.query(
    `INSERT INTO products (name, description, price, stock_quantity)
    VALUES ($1, $2, $3, $4)
    RETURNING *`,
    [product.name, product.description, product.price,
    product.stock_quantity ?? 0]
  )

  res.status(201).json(result.rows[0])
})

router.put('/:id', validateProduct, async (req, res) => {
  const product = req.body

  const result = await db.query(
    `UPDATE products
    SET (name, description, price, stock_quantity)
      = ($1, $2, $3, $4)
    WHERE id = $5
    RETURNING *`,
    [product.name, product.description, product.price,
      product.stock_quantity, req.params.id]
  )

  if (result.rows.length === 0) {
    return res.status(404).send()
  }

  res.json(result.rows[0])
})

router.delete('/:id', async (req, res) => {
  const result = await db.query(
    `DELETE FROM products
    WHERE id = $1`,
    [req.params.id]
  )

  if (result.rowCount === 0) {
    return res.status(404).send()
  }

  res.status(204).send()
})

export default router
