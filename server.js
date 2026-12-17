import express from 'express'
import productsRouter from './routes/products.js'
import errorHandler from './middleware/errorHandler.js'

const app = express()
const port = 3000

app.use(express.json())
app.use('/products', productsRouter)

app.get('/', (req, res) => {
  res.send('Hello World!')
})

app.use(errorHandler)

app.listen(port, () => {
  console.log(`Example app listening on port ${port}`)
})
