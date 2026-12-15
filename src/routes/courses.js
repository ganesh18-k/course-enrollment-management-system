import { Router } from 'express';
import db from '../db.js';
import { authenticate, allow } from '../middleware/auth.js';
const router = Router();

router.get('/', (req,res) => {
  const q = `%${String(req.query.q || '').trim()}%`;
  const courses = db.prepare(`
    SELECT c.*, u.name instructor_name,
      (SELECT COUNT(*) FROM enrollments e WHERE e.course_id=c.id AND e.status='ENROLLED') enrollment_count
    FROM courses c JOIN users u ON u.id=c.instructor_id
    WHERE c.title LIKE ? OR c.description LIKE ? OR c.category LIKE ?
    ORDER BY c.start_date ASC
  `).all(q,q,q);
  res.json({courses});
});
router.get('/:id', (req,res) => {
  const course = db.prepare(`SELECT c.*,u.name instructor_name FROM courses c JOIN users u ON u.id=c.instructor_id WHERE c.id=?`).get(req.params.id);
  if (!course) return res.status(404).json({message:'Course not found'});
  res.json({course});
});
router.post('/', authenticate, allow('INSTRUCTOR','ADMIN'), (req,res) => {
  const {title,description,category,start_date} = req.body || {};
  if (!title?.trim() || !description?.trim() || !start_date || !/^\d{4}-\d{2}-\d{2}$/.test(start_date))
    return res.status(400).json({message:'Title, description and valid start date are required'});
  const result = db.prepare('INSERT INTO courses(title,description,category,start_date,instructor_id) VALUES(?,?,?,?,?)')
    .run(title.trim(),description.trim(),category?.trim() || 'General',start_date,req.user.id);
  res.status(201).json({course:db.prepare('SELECT * FROM courses WHERE id=?').get(result.lastInsertRowid)});
});
router.put('/:id', authenticate, allow('INSTRUCTOR','ADMIN'), (req,res) => {
  const c = db.prepare('SELECT * FROM courses WHERE id=?').get(req.params.id);
  if (!c) return res.status(404).json({message:'Course not found'});
  if (req.user.role !== 'ADMIN' && c.instructor_id !== req.user.id) return res.status(403).json({message:'You can only manage your own courses'});
  const {title,description,category,start_date} = req.body || {};
  if (!title?.trim() || !description?.trim() || !start_date || !/^\d{4}-\d{2}-\d{2}$/.test(start_date))
    return res.status(400).json({message:'All course fields are required'});
  db.prepare('UPDATE courses SET title=?,description=?,category=?,start_date=? WHERE id=?')
    .run(title.trim(),description.trim(),category?.trim() || 'General',start_date,c.id);
  res.json({course:db.prepare('SELECT * FROM courses WHERE id=?').get(c.id)});
});
router.delete('/:id', authenticate, allow('INSTRUCTOR','ADMIN'), (req,res) => {
  const c = db.prepare('SELECT * FROM courses WHERE id=?').get(req.params.id);
  if (!c) return res.status(404).json({message:'Course not found'});
  if (req.user.role !== 'ADMIN' && c.instructor_id !== req.user.id) return res.status(403).json({message:'You can only delete your own courses'});
  db.prepare('DELETE FROM courses WHERE id=?').run(c.id);
  res.json({message:'Course deleted'});
});
router.get('/:id/students', authenticate, allow('INSTRUCTOR','ADMIN'), (req,res) => {
  const c = db.prepare('SELECT * FROM courses WHERE id=?').get(req.params.id);
  if (!c) return res.status(404).json({message:'Course not found'});
  if (req.user.role !== 'ADMIN' && c.instructor_id !== req.user.id) return res.status(403).json({message:'Not your course'});
  const students = db.prepare(`SELECT u.id,u.name,u.email,e.status,e.enrolled_at FROM enrollments e JOIN users u ON u.id=e.student_id WHERE e.course_id=? AND e.status='ENROLLED'`).all(c.id);
  res.json({students});
});
export default router;
