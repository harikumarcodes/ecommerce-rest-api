import validator from 'validator'

const validateUser = (req, res, next) => {
  const user = req.body

  if (!user) {
    return res.status(400).send()
  }

  const isValidEmail =
    typeof user.email === 'string'
    && validator.isEmail(user.email.trim())

  const isValidPassword =
    typeof user.password === 'string'
    && user.password.length >= 8
    && Buffer.byteLength(user.password) <= 72

  const isValidUser =
    isValidEmail
    && isValidPassword

  if (!isValidUser) {
    return res.status(400).send()
  }

  user.email = user.email.trim().toLowerCase()

  next()
}

export default validateUser
