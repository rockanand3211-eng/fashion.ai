import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import swaggerUi from 'swagger-ui-express';
import connectDB from './config/db.js';
import productRoutes from './routes/productRoutes.js';
import thriftRoutes from './routes/thriftRoutes.js';
import analyzeRoutes from './routes/analyzeRoutes.js';
import stylistRoutes from './routes/stylistRoutes.js';
import stylistV1Routes from './routes/stylistV1Routes.js';
import closetRoutes from './routes/closetRoutes.js';
import userProfileRoutes from './routes/userProfileRoutes.js';
import clothingRoutes from './routes/clothingRoutes.js';
import outfitRoutes from './routes/outfitRoutes.js';
import swaggerSpec from './docs/swagger.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Loaded here (rather than only in server.js) so env vars are available
// before this module's own top-level code — e.g. the cors() call below —
// runs. Safe to call more than once.
dotenv.config();

// Initialize Express
const app = express();

// Establish Database Connection (MongoDB/Mongoose, unrelated to the
// Postgres/Prisma-backed wardrobe & stylist pipelines)
connectDB();

// Middlewares
app.use(cors({
  origin: process.env.CORS_ORIGIN || '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

// Body Parsers
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve uploaded files statically
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
app.use('/uploads', express.static(path.join(__dirname, '../frontend/public/uploads')));

// API Documentation
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

// Semantic Endpoint Routing
app.use('/api/products', productRoutes);
app.use('/api/thrift', thriftRoutes);
app.use('/api/stylist', stylistRoutes);
app.use('/api/v1/stylist', stylistV1Routes);
app.use('/api/v1/closet', closetRoutes);
app.use('/api/v1/user/profile', userProfileRoutes);
app.use('/api/clothing', clothingRoutes);
app.use('/api/outfits', outfitRoutes);
app.use('/api', analyzeRoutes);

// Root Gateway ping
app.get('/', (req, res) => {
  res.json({
    message: 'Welcome to the Klosetly AI Premium Fashion Marketplace API Server',
    status: 'Running'
  });
});

// Catch-all 404 Route Handler
app.use((req, res, next) => {
  res.status(404).json({
    success: false,
    error: `Cannot ${req.method} ${req.originalUrl}`
  });
});

// Centralized Global Error Handler Middleware
app.use((err, req, res, next) => {
  console.error(`[Server Error] ${err.stack}`);
  res.status(err.status || 500).json({
    success: false,
    error: err.message
  });
});

export default app;
