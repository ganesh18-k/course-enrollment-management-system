import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import db from '../db.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();
const publicUser = u => ({ id:u.id, name:u.name, email:u.email, role:u.role });

router.post('/register', async (req,res) => {
  const { name, email, password, role } = req.body || {};
  if (!name?.trim() || !email?.trim() || !password || password.length < 8)
    return res.status(400).json({message:'Name, valid email and password (8+ characters) are required'});
  if (role && role !== 'STUDENT' && role !== 'INSTRUCTOR')
    return res.status(400).json({message:'Choose STUDENT or INSTRUCTOR'});
  try {
    const hash = await bcrypt.hash(password, 12);
    const result = db.prepare('INSERT INTO users(name,email,password_hash,role) VALUES(?,?,?,?)')
      .run(name.trim(), email.trim().toLowerCase(), hash, role || 'STUDENT');
    const user = db.prepare('SELECT id,name,email,role FROM users WHERE id=?').get(result.lastInsertRowid);
    const token = jwt.sign({id:user.id}, process.env.JWT_SECRET, {expiresIn:'12h'});
    res.status(201).json({user,token});
  } catch (e) {
    if (String(e).includes('UNIQUE')) return res.status(409).json({message:'Email already registered'});
    res.status(500).json({message:'Could not register account'});
  }
});

router.post('/login', async (req,res) => {
  const {email,password} = req.body || {};
  const user = db.prepare('SELECT * FROM users WHERE email=? COLLATE NOCASE').get(email || '');
  if (!user || !user.active || !(await bcrypt.compare(password || '', user.password_hash)))
    return res.status(401).json({message:'Invalid email or password'});
  const token = jwt.sign({id:user.id}, process.env.JWT_SECRET, {expiresIn:'12h'});
  res.json({user:publicUser(user),token});
});

router.get('/me', authenticate, (req,res) => res.json({user:req.user}));
export default router;
