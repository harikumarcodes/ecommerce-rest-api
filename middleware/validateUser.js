import validator from 'validator'
import { isValidPassword } from '../utils.js'

const validateUser = (req, res, next) => {
  const user = req.body

  if (!user) {
    return res.status(400).send()
  }

  const isValidEmail =
    typeof user.email === 'string'
    && validator.isEmail(user.email.trim())

  const isValidUser =
    isValidEmail
    && isValidPassword(user.password)

  if (!isValidUser) {
    return res.status(400).send()
  }

  user.email = user.email.trim().toLowerCase()

  next()
}

export default validateUser
