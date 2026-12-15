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

export default router

