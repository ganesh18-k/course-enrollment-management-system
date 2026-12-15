import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import authRoutes from './routes/auth.js';
import courseRoutes from './routes/courses.js';
import enrollmentRoutes from './routes/enrollments.js';
import adminRoutes from './routes/admin.js';
import './db.js';

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  console.error('JWT_SECRET must be set to a random string of at least 32 characters in .env');
  process.exit(1);
}
const app = express();
app.use(cors({origin:process.env.CLIENT_ORIGIN || 'http://localhost:5173'}));
app.use(express.json({limit:'1mb'}));
app.get('/api/health',(req,res)=>res.json({status:'ok'}));
app.use('/api/auth',authRoutes);
app.use('/api/courses',courseRoutes);
app.use('/api/enrollments',enrollmentRoutes);
app.use('/api/admin',adminRoutes);
app.use((err,req,res,next)=>{ console.error(err); res.status(500).json({message:'Internal server error'}); });
const port = Number(process.env.PORT || 5000);
app.listen(port,()=>console.log(`API running at http://localhost:${port}`));
