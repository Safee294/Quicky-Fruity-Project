/**
 * BACKEND SERVER (Node.js + Express + MongoDB)
 * -------------------------------------------
 * This file is the "kitchen" of our app. The React site (port 5173) asks this server
 * (port 5000) for product data. The server talks to MongoDB where rows are stored.
 */

// dotenv reads a hidden file named ".env" and puts each line into process.env
// Example line in .env:  MONGO_URI=mongodb://127.0.0.1:27017/SZABIST
// That way passwords and URLs are NOT hard-coded in source code you share on GitHub.
import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import { MONGO_DB_NAME, MONGO_URI, PORT } from './loadEnv.js';

// Create the Express application object — think of it as our web server program.
const app = express();

// ---------------------------------------------------------------------------
// CORS — why we need it
// ---------------------------------------------------------------------------
// Your React app runs at http://localhost:5173 and the API runs at :5000.
// Browsers treat those as two different "origins" and block fetch() by default.
// cors() tells the browser: "It is OK for the React app to read responses from this server."
app.use(cors());

// express.json() lets the server understand JSON data if we POST later (good habit).
app.use(express.json());

app.get('/api/health', (req, res) => {
  res.json({
    ok: true,
    database: mongoose.connection.name || MONGO_DB_NAME,
    readyState: mongoose.connection.readyState,
  });
});

// ---------------------------------------------------------------------------
// MONGOOSE SCHEMA + MODEL
// ---------------------------------------------------------------------------
// A Schema is a blueprint: it lists which fields each product document must have
// and what type each field is (Number, String, Array of Strings, etc.).
// MongoDB itself is flexible; the Schema helps our Node code stay consistent.
const productSchema = new mongoose.Schema({
  id: { type: Number, required: true, unique: true },
  name: { type: String, required: true },
  price: { type: Number, required: true },
  description: { type: String, required: true },
  ingredients: { type: [String], required: true },
  img: { type: String, required: true },
  imageKey: { type: String },
  isDoubleDeal: { type: Boolean, default: false },
});

// The Model is the tool we use to run queries (find, save, delete) on the "products" collection.
// Mongoose will store documents in a collection named "products" (lowercase plural of Product).
const Product = mongoose.model('Product', productSchema);

// ---------------------------------------------------------------------------
// CONNECT TO MONGODB
// ---------------------------------------------------------------------------
async function startServer() {
  try {
    // Use SZABIST when the URI does not include a database path, which is common
    // for MongoDB Atlas connection strings copied from the dashboard.
    await mongoose.connect(MONGO_URI, { dbName: MONGO_DB_NAME });
    console.log('Connected to MongoDB database:', mongoose.connection.name);

    // Only start listening AFTER the database connection succeeds.
    app.listen(PORT, () => {
      console.log(`API server running at http://localhost:${PORT}`);
      console.log('Try products list: http://localhost:5000/api/products');
    });
  } catch (error) {
    console.error('Could not connect to MongoDB:', error.message);
    process.exit(1);
  }
}

// ---------------------------------------------------------------------------
// ROUTE: GET /api/products  — send every product to the React app
// ---------------------------------------------------------------------------
app.get('/api/products', async (req, res) => {
  try {
    // Product.find({}) means "get all documents in the products collection".
    // The empty object {} means we are not filtering — we want the full list.
    const productsFromDb = await Product.find({}).sort({ id: 1 });

    if (productsFromDb.length === 0) {
      console.warn(
        'WARNING: products collection is empty. Run: npm run seed (from project root) or npm run seed in backend folder.',
      );
    }

    // Wrap the response in an object with a 'data' key to match the frontend expectations.
    res.json({ data: productsFromDb });
  } catch (error) {
    console.error('Error reading products:', error);
    res.status(500).json({ message: 'Could not load products from database.' });
  }
});

// ---------------------------------------------------------------------------
// ROUTE: GET /api/products/:id  — one product for the detail page
// ---------------------------------------------------------------------------
app.get('/api/products/:id', async (req, res) => {
  try {
    const numericId = parseInt(req.params.id, 10);
    const product = await Product.findOne({ id: numericId });

    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    res.json(product);
  } catch (error) {
    console.error('Error reading one product:', error);
    res.status(500).json({ message: 'Could not load product.' });
  }
});

// ---------------------------------------------------------------------------
// ROUTE: POST /api/products  — add a new product to the database
// ---------------------------------------------------------------------------
app.post('/api/products', async (req, res) => {
  try {
    const { name, price, description, ingredients, img, imageKey, isDoubleDeal } = req.body;

    if (!name || price === undefined) {
      return res.status(400).json({ message: 'Name and price are required.' });
    }

    // Auto-generate a sequential id
    const lastProduct = await Product.findOne().sort({ id: -1 });
    const newId = lastProduct ? lastProduct.id + 1 : 1;

    const parsedIngredients = Array.isArray(ingredients)
      ? ingredients
      : typeof ingredients === 'string'
        ? ingredients.split(',').map((item) => item.trim()).filter(Boolean)
        : [];

    const newProduct = new Product({
      id: newId,
      name,
      price: Number(price),
      description: description || '',
      ingredients: parsedIngredients,
      img: img || '',
      imageKey: imageKey || '',
      isDoubleDeal: !!isDoubleDeal,
    });

    await newProduct.save();
    console.log('Product added successfully to database:', newProduct);
    res.status(201).json({ data: newProduct });
  } catch (error) {
    console.error('Error adding product:', error);
    res.status(500).json({ message: 'Could not add product to database.' });
  }
});

// Start the database connection and then the HTTP server.
startServer();
