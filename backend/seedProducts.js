/**
 * Run once (after MongoDB is running):  npm run seed
 * Fills the SZABIST database with three sample juices.
 * Field names match what the React app expects: id, name, price, description, ingredients, img.
 */

import mongoose from 'mongoose';
import { MONGO_DB_NAME, MONGO_URI } from './loadEnv.js';

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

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

const Product = mongoose.model('Product', productSchema);

// Load products from products.manual-insert.json or fallback
let sampleProducts = [];
try {
  const jsonPath = path.join(__dirname, 'products.manual-insert.json');
  const rawData = fs.readFileSync(jsonPath, 'utf8');
  sampleProducts = JSON.parse(rawData);
  console.log(`Loaded ${sampleProducts.length} products from products.manual-insert.json.`);
} catch (err) {
  console.warn('Could not read products.manual-insert.json, using hardcoded fallback.', err.message);
  sampleProducts = [
    {
      id: 1,
      name: 'Orange Juice',
      price: 3.20,
      description: 'Zesty oranges—bright flavor, fresh-squeezed style.',
      ingredients: ['Oranges', 'Mint', 'Ice'],
      img: '/9.png',
      imageKey: 'orange-juice',
      isDoubleDeal: false,
    },
    {
      id: 2,
      name: 'Pineapple Juice',
      price: 3.20,
      description: 'Tropical sweetness with a tangy finish.',
      ingredients: ['Pineapple', 'Lime', 'Natural Syrup'],
      img: '/13.png',
      imageKey: 'orange-juice',
      isDoubleDeal: false,
    },
    {
      id: 3,
      name: 'Papaya Juice',
      price: 3.20,
      description: 'A smooth, vitamin-rich tropical treat.',
      ingredients: ['Papaya', 'Honey', 'Ice'],
      img: '/22.png',
      imageKey: 'papaya-juice',
      isDoubleDeal: true,
    },
  ];
}

async function seed() {
  console.log('Connecting to MongoDB database:', MONGO_DB_NAME);
  await mongoose.connect(MONGO_URI, { dbName: MONGO_DB_NAME });

  const dbName = mongoose.connection.name;
  const results = await Promise.all(
    sampleProducts.map((product) =>
      Product.replaceOne({ id: product.id }, product, { upsert: true }),
    ),
  );
  const insertedCount = results.filter((result) => result.upsertedCount > 0).length;
  const updatedCount = results.filter((result) => result.modifiedCount > 0).length;
  console.log(
    `Seeded ${sampleProducts.length} products into database "${dbName}" (${insertedCount} inserted, ${updatedCount} updated).`,
  );

  const check = await Product.find({}).sort({ id: 1 });
  console.log('Current products in DB:');
  check.forEach((p) => console.log(`  - id ${p.id}: ${p.name} (${p.price})`));

  await mongoose.disconnect();
  console.log('Done. Start the API with: npm start  (in backend folder) or npm run server  (from root).');
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
