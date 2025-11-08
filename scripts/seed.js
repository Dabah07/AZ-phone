require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const Product = require('../models/Product');
const User = require('../models/User');

const MONGO = process.env.MONGO_URI || (process.env.DB_URI && process.env.DB_NAME ? `mongodb://${process.env.DB_URI}/${process.env.DB_NAME}` : null);
if (!MONGO) {
  console.error('MONGO_URI is not set. Set it in .env before running seed.');
  process.exit(1);
}

async function seed() {
  await mongoose.connect(MONGO);
  console.log('Connected to Mongo for seeding');

  const adminEmail = process.env.SEED_ADMIN_EMAIL || 'admin@example.com';
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || 'Admin@12345';

  let admin = await User.findOne({ email: adminEmail });
  if (!admin) {
    const hashed = await bcrypt.hash(adminPassword, 10);
    admin = await User.create({ username: 'admin', email: adminEmail, password: hashed, role: 'admin' });
    console.log(`Created admin user: ${adminEmail} / ${adminPassword}`);
  } else {
    console.log(`Admin user already exists: ${adminEmail}`);
  }

  const existing = await Product.countDocuments();
  if (existing === 0) {
    const sampleProducts = [
      { name: 'Phone Case - Blue', price: 9.99, description: 'Durable blue case', image: 'case-blue.jpg', category: 'cases', quantity: 100, colors: ['blue'], sizes: [] },
      { name: 'Tempered Glass Screen Protector', price: 7.5, description: '9H hardness', image: 'screen-protector.jpg', category: 'accessories', quantity: 200, colors: [], sizes: [] },
      { name: 'Wireless Charger', price: 19.99, description: 'Fast wireless charger', image: 'charger.jpg', category: 'chargers', quantity: 50, colors: ['black','white'], sizes: [] },
      { name: 'Lightning Cable 1m', price: 4.99, description: 'Durable cable', image: 'cable.jpg', category: 'cables', quantity: 500, colors: ['white'], sizes: [] },
      { name: 'Earbuds', price: 29.99, description: 'In-ear earbuds', image: 'earbuds.jpg', category: 'audio', quantity: 150, colors: ['black'], sizes: [] }
    ];

    await Product.insertMany(sampleProducts);
    console.log('Inserted sample products');
  } else {
    console.log('Products collection not empty, skipping sample insert');
  }

  mongoose.disconnect();
  console.log('Seeding complete');
}

seed().catch(err => {
  console.error('Seed error', err);
  process.exit(1);
});
