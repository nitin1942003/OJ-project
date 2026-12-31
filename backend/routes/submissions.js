import express from 'express';
import { authMiddleware } from '../middleware/authMiddleware.js';
import { listSubmissions, getSubmission } from '../controllers/progress.js';

const router = express.Router();
router.get('/', authMiddleware, listSubmissions);
router.get('/:id', authMiddleware, getSubmission);
export { router as submissionsRouter };
