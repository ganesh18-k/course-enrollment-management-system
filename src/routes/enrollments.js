import { Router } from 'express';
import db from '../db.js';
import { authenticate, allow } from '../middleware/auth.js';
const router = Router();

router.post('/', authenticate, allow('STUDENT'), (req,res) => {
  const {course_id} = req.body || {};
  const course = db.prepare('SELECT * FROM courses WHERE id=?').get(Number(course_id));
  if (!course) return res.status(404).json({message:'Course not found'});
  // Compare ISO dates on the server. Enrollment is closed on the start date itself.
  const today = new Date().toISOString().slice(0,10);
  if (course.start_date <= today) return res.status(400).json({message:'Enrollment is closed: course start date has arrived'});
  try {
    const result = db.prepare('INSERT INTO enrollments(student_id,course_id) VALUES(?,?)').run(req.user.id,course.id);
    res.status(201).json({message:'Enrollment successful', enrollment:{id:result.lastInsertRowid,course_id:course.id,status:'ENROLLED'}});
  } catch (e) {
    if (String(e).includes('UNIQUE')) return res.status(409).json({message:'You have already enrolled in this course'});
    throw e;
  }
});
router.get('/mine', authenticate, allow('STUDENT'), (req,res) => {
  const enrollments = db.prepare(`SELECT e.id,e.status,e.enrolled_at,c.id course_id,c.title,c.category,c.start_date,u.name instructor_name
    FROM enrollments e JOIN courses c ON c.id=e.course_id JOIN users u ON u.id=c.instructor_id
    WHERE e.student_id=? ORDER BY e.enrolled_at DESC`).all(req.user.id);
  res.json({enrollments});
});
router.patch('/:id/cancel', authenticate, allow('STUDENT'), (req,res) => {
  const e = db.prepare('SELECT * FROM enrollments WHERE id=? AND student_id=?').get(req.params.id,req.user.id);
  if (!e) return res.status(404).json({message:'Enrollment not found'});
  db.prepare("UPDATE enrollments SET status='CANCELLED' WHERE id=?").run(e.id);
  res.json({message:'Enrollment cancelled'});
});
export default router;
