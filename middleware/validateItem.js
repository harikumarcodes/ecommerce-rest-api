import { isIntegerInRange } from "../utils.js"

const validateItem = (req, res, next) => {
  const item = req.body

  if (!item) {
    return res.status(400).send()
  }

  const isValidId = isIntegerInRange(item.product_id, 1, 2_147_483_647)
  const isValidQuantity = isIntegerInRange(item.quantity, 1, 99)

  const isValidItem = isValidId && isValidQuantity
  if (!isValidItem) {
    return res.status(400).send()
  }

  next()
}

export default validateItem
