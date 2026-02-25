import { Router } from 'express';
import jwt from 'jsonwebtoken';

const router = Router();
const secret = process.env.JWT_SECRET!;
const adminPassword = process.env.ADMIN_PASSWORD ?? process.env.JWT_SECRET;

router.post('/login', (req, res) => {
  const { password } = req.body ?? {};
  if (!password || password !== adminPassword) {
    res.status(401).json({ error: 'Invalid credentials' });
    return;
  }
  const token = jwt.sign(
    { sub: 'analytics-admin', role: 'admin' },
    secret,
    { expiresIn: '7d' }
  );
  res.json({ token });
});

export default router;
