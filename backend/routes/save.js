import express from 'express'
import save, { loadCode } from '../controllers/save.js'
import { authMiddleware } from '../middleware/authMiddleware.js'

const router = express.Router()

router.post('/', authMiddleware, save)
router.post('/load', authMiddleware, loadCode)

export { router as saveRouter }