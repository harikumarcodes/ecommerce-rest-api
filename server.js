import express from 'express'
import productsRouter from './routes/products.js'

const app = express()
const port = 3000

app.use(express.json())
app.use('/products', productsRouter)

app.get('/', (req, res) => {
  res.send('Hello World!')
})

app.listen(port, () => {
  console.log(`Example app listening on port ${port}`)
})
