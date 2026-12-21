  export const isValidPassword = password =>
    typeof password === 'string'
    && password.length >= 8
    && Buffer.byteLength(password) <= 72
