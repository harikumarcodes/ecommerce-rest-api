import express from 'express'
import * as db from '../db/index.js'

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

router.post('/', async (req, res) => {
  const product = req.body

  if (!product) {
    return res.status(400).send()
  }

  const isValidProduct =
    Object.hasOwn(product, 'name')
    && Object.hasOwn(product, 'description')
    && Object.hasOwn(product, 'price')

  if (!isValidProduct) {
    return res.status(400).send()
  }

  const result = await db.query(
    `INSERT INTO products (name, description, price)
    VALUES ($1, $2, $3)
    RETURNING *`,
    [product.name, product.description, product.price]
  )

  res.status(201).json(result.rows[0])
})

router.put('/:id', async (req, res) => {
  const product = req.body

  if (!product) {
    return res.status(400).send()
  }

  const isValidProduct =
    Object.hasOwn(product, 'name')
    && Object.hasOwn(product, 'description')
    && Object.hasOwn(product, 'price')
    && Object.hasOwn(product, 'stock_quantity')

  if (!isValidProduct) {
    return res.status(400).send()
  }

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
