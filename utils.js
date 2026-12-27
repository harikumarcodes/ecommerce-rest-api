import validator from 'validator'

export const isValidPassword = password =>
  typeof password === 'string'
  && password.length >= 8
  && Buffer.byteLength(password) <= 72

export const isValidEmail = email =>
  typeof email === 'string'
  && validator.isEmail(email.trim())

export const isIntegerInRange = (quantity, minimum, maximum) =>
  Number.isInteger(quantity)
  && quantity >= minimum
  && quantity <= maximum
