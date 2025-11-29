import { fileURLToPath } from 'url'
import path from 'path'
import express from 'express'
import { Pool } from 'pg'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const app = express()
const pool = new Pool({
    host: 'localhost',
    user: 'admin',
    database: 'inventory',
    password: 'admin',
    port: 5432
}) // The values should be in the env but hardcoded here for simplicity

app.set('views' , path.join(__dirname, 'views'))
app.set('view engine', 'ejs')

app.use(express.urlencoded({extended: true}))
app.use(express.json())

// Category Routes

app.get('/' , async (req, res) => {
    const categories = (await pool.query("SELECT * FROM Category")).rows.sort((a, b) => a.id - b.id)

    return res.render('index' , {
        categories
    })
})

app.get('/add-cat', (req, res)=>{
    return res.render('cat-form', {
        action: '/add-cat',
        category: null
    })
})

app.post('/add-cat', async (req, res)=>{
    const { name} = req.body
    await pool.query('INSERT INTO Category(name) VALUES ($1)', [name])

    return res.redirect('/')
})

app.get('/cat-edit/:id', async (req, res)=>{
    const { id } = req.params
    const category = (await pool.query('SELECT * FROM Category WHERE id=$1', [id])).rows

    return res.render('cat-form', {
        action: `/cat-edit/${id}`,
        category: category[0]
    })
})

app.post('/cat-edit/:id', async (req, res)=>{
    const { id } = req.params
    const { name } = req.body

    await pool.query('UPDATE Category SET name=$1 WHERE id=$2', [name, id])

    return res.redirect('/')
})

app.get('/cat-del/:id', async (req, res)=>{
    const { id } = req.params
    await pool.query('DELETE FROM Item WHERE c_id=$1', [id])
    await pool.query('DELETE FROM Category WHERE id=$1', [id])

    return res.redirect('/')
})

//  Category Wise Items Route
app.get('/cat/:id', async (req, res) => {
    const { id } = req.params
    const category = (await pool.query('SELECT * FROM Category WHERE id=$1', [id])).rows[0]
    const items = (await pool.query('SELECT * FROM Item WHERE c_id=$1', [id])).rows
    
    return res.render('category', {
        category,
        items
    })
})

app.get('/item-del/:id', async (req, res)=>{
    const { id } = req.params
    const item = (await pool.query('SELECT * FROM Item WHERE id=$1', [id])).rows[0]
    await pool.query('DELETE FROM Item WHERE id=$1', [id])
    return res.redirect(`/cat/${item.c_id}`)
})

app.get('/item-add/:category_id', async (req, res)=>{
    const { category_id } = req.params
    const category = (await pool.query('SELECT * FROM Category WHERE id=$1', [category_id])).rows[0]
    return res.render('item-form', {
        action: `/item-add/${category_id}`,
        item: null,
        category
    })
})

app.post('/item-add/:category_id', async (req, res)=>{
    const { category_id } = req.params
    const { name, price } = req.body
    await pool.query('INSERT INTO Item(name, price, c_id) VALUES ($1, $2, $3)', [name, price, category_id])
    return res.redirect(`/cat/${category_id}`)
})

app.get('/item-edit/:id', async (req, res)=>{
    const { id } = req.params
    const item = (await pool.query('SELECT * FROM Item WHERE id=$1', [id])).rows[0]
    const category = (await pool.query('SELECT * FROM Category WHERE id=$1', [item.category_id])).rows[0]
    return res.render('item-form', {
        action: `/item-edit/${id}`,
        item,
        category
    })
})
app.post('/item-edit/:id', async (req, res)=>{
    const { id } = req.params
    const { name, price } = req.body

    const item = (await pool.query('SELECT * FROM Item WHERE id=$1', [id])).rows[0]
    await pool.query('UPDATE Item SET name=$1, price=$2 WHERE id=$3', [name, price, id])

    return res.redirect(`/cat/${item.c_id}`)
})

app.listen(8080, ()=>{
    console.log("Server is running at http://localhost:8080/")
})