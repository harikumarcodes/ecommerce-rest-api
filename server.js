import express from 'express'
import session from 'express-session'
import swagger from 'swagger-ui-dist'

import productsRouter from './routes/products.js'
import usersRouter from './routes/users.js'
import cartsRouter from './routes/carts.js'
import ordersRouter from './routes/orders.js'
import errorHandler from './middleware/errorHandler.js'

const app = express()
const port = 3000
const dirname = import.meta.dirname

app.use(express.json())

app.use(
  session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
  })
)

app.get('/docs/swagger-initializer.js', (req, res) => {
  res.sendFile(`${dirname}/docs/swagger-initializer.js`)
})

app.use('/docs', express.static(swagger.absolutePath()))
app.use('/products', productsRouter)
app.use('/users', usersRouter)
app.use('/carts', cartsRouter)
app.use('/orders', ordersRouter)

app.get('/', (req, res) => {
  res.redirect('/docs/')
})

app.get('/openapi.yaml', (req, res) => {
  res.sendFile(`${dirname}/docs/openapi.yaml`)
})

app.use(errorHandler)

app.listen(port, () => {
  console.log(`Example app listening on port ${port}`)
})
