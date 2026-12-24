const validateItem = (req, res, next) => {
  const item = req.body

  if (!item) {
    return res.status(400).send()
  }

  const isValidId =
    Number.isInteger(item.product_id)
    && item.product_id >= 1
    && item.product_id <= 2_147_483_647

  const isValidQuantity =
    Number.isInteger(item.quantity)
    && item.quantity >= 1
    && item.quantity <= 2_147_483_647

  const isValidItem = isValidId && isValidQuantity
  if (!isValidItem) {
    return res.status(400).send()
  }

  next()
}

export default validateItem
