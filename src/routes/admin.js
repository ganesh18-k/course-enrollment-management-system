import { Router } from 'express';
import db from '../db.js';
import { authenticate, allow } from '../middleware/auth.js';
const router = Router();
router.use(authenticate,allow('ADMIN'));
router.get('/stats',(req,res)=>{
  res.json({stats:{
    students:db.prepare("SELECT COUNT(*) n FROM users WHERE role='STUDENT'").get().n,
    instructors:db.prepare("SELECT COUNT(*) n FROM users WHERE role='INSTRUCTOR'").get().n,
    courses:db.prepare('SELECT COUNT(*) n FROM courses').get().n,
    enrollments:db.prepare("SELECT COUNT(*) n FROM enrollments WHERE status='ENROLLED'").get().n
  }});
});
router.get('/users',(req,res)=>res.json({users:db.prepare('SELECT id,name,email,role,active,created_at FROM users ORDER BY created_at DESC').all()}));
router.patch('/users/:id/status',(req,res)=>{
  const active = Number(Boolean(req.body?.active));
  const result = db.prepare('UPDATE users SET active=? WHERE id=? AND role != ?').run(active,req.params.id,'ADMIN');
  if (!result.changes) return res.status(404).json({message:'User not found or cannot modify admin'});
  res.json({message:'User status updated'});
});
export default router;
