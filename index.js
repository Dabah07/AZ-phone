const express = require('express');
const mongoose = require('mongoose');

const cors = require('cors');
const productRoutes = require('./router/productRoutes');
const userRoutes = require('./router/userRoutes');
const orderRoutes = require('./router/orderRoutes');
const adminRoutes = require('./router/adminRoutes');
const cartRoutes = require('./router/cartRoutes');
const app = express();
const dotenv = require('dotenv');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');

dotenv.config();

// Basic security & logging
app.use(helmet());
app.use(morgan('dev'));
app.use(express.json());
app.use(cors());
app.use('/public', express.static('public'));

// Basic rate limiting
const limiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 200 });
app.use(limiter);

// routes
app.use(productRoutes);
app.use(userRoutes);
app.use(orderRoutes);
app.use(adminRoutes);
app.use(cartRoutes);

app.use(require('./Middelware/notFondMiddelware'));
app.use(require('./Middelware/errorMiddleware'));

const MONGO = process.env.MONGO_URI || (process.env.DB_URI && process.env.DB_NAME ? `mongodb://${process.env.DB_URI}/${process.env.DB_NAME}` : null);
if (!MONGO) {
    console.error('MongoDB connection string not provided. Set MONGO_URI or DB_URI and DB_NAME in .env');
    process.exit(1);
}

mongoose.connect(MONGO)
    .then(() => {
        console.log('connected to data ecommres');
    })
    .catch((err) => {
        console.error('Failed to connect to MongoDB', err);
        process.exit(1);
    });

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});



