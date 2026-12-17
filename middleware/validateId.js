const validateId = (req, res, next) => {
  const id = Number(req.params.id)

  const isValidId =
    Number.isInteger(id)
    && id > 0
    && id <= 2_147_483_647

  if (!isValidId) {
    return res.status(400).send()
  }

  req.id = id

  next()
}

export default validateId
