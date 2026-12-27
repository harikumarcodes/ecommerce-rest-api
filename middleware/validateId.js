import { isIntegerInRange } from '../utils.js'

const validateId = (req, res, next) => {
  const id = Number(req.params.id)

  if (!isIntegerInRange(id, 1, 2_147_483_647)) {
    return res.status(400).send()
  }

  req.id = id

  next()
}

export default validateId
