const validateProduct = (req, res, next) => {
  const product = req.body

  if (!product) {
    return res.status(400).send()
  }

  const isValidName =
    typeof product.name === 'string'
    && product.name.trim().length >= 1
    && product.name.trim().length <= 100

  const isValidDescription =
    typeof product.description === 'string'
    && product.description.trim().length >= 1

  const isValidPrice =
    Number.isFinite(product.price)
    && product.price >= 0
    && product.price <= 99_999_999.99
    && product.price === Number(product.price.toFixed(2))

  const isValidStockQuantity =
    (req.method === 'POST'
      && !Object.hasOwn(product, 'stock_quantity'))
    ||
    (Number.isInteger(product.stock_quantity)
      && product.stock_quantity >= 0
      && product.stock_quantity <= 2_147_483_647)
  
  const isValidProduct =
    isValidName
    && isValidDescription
    && isValidPrice
    && isValidStockQuantity

  if (!isValidProduct) {
    return res.status(400).send()
  }

  product.name = product.name.trim()
  product.description = product.description.trim()

  next()
}

export default validateProduct
