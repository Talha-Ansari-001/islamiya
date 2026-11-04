import { Router } from 'express';
import {
  getClassFeeStructures,
  updateClassFeeStructure,
  getStudentFeeLedgers,
  upsertStudentFeeLedger,
  getStudentsByClass,
  getStudentFeeLedger,
  collectFeePayment,
  getFeeReceiptById,
  getFeeReceiptsByStudent,
  getNextReceiptNumber,
  getReceiptHistory,
  voidReceiptEntry,
} from '../controllers/feeController.js';
import { authenticateToken, requireRole } from './authRoutes.js';

const router = Router();

// Apply global authentication to all fee routes
router.use(authenticateToken);

// -----------------------------------------------------------------------------
// Class Fee Structures Endpoints (Admin & Accountant)
// -----------------------------------------------------------------------------
router.get('/structures', requireRole('admin', 'accountant'), getClassFeeStructures);
router.put('/structures/:id', requireRole('admin', 'accountant'), updateClassFeeStructure);

// -----------------------------------------------------------------------------
// Student Fee Ledgers Endpoints
// -----------------------------------------------------------------------------
router.get('/students', requireRole('admin', 'accountant'), getStudentFeeLedgers);
router.get('/students-by-class', requireRole('admin', 'accountant', 'staff'), getStudentsByClass);
router.get('/student-ledger/:student_id', requireRole('admin', 'accountant'), getStudentFeeLedger);
router.put('/student/:student_id', requireRole('admin', 'accountant'), upsertStudentFeeLedger);
router.put('/students/:student_id', requireRole('admin', 'accountant'), upsertStudentFeeLedger);

// -----------------------------------------------------------------------------
// Fee Collection & Receipts Endpoints
// -----------------------------------------------------------------------------

// POST /api/fees/collect (Admin & Accountant)
router.post('/collect', requireRole('admin', 'accountant'), collectFeePayment);

// =============================================================================
// 👉 SPECIFIC PATHS MUST COME BEFORE PARAMETERIZED PATHS (/:id)
// =============================================================================

// GET /api/fees/receipts/history (Admin & Accountant)
router.get('/receipts/history', requireRole('admin', 'accountant'), getReceiptHistory);

// POST /api/fees/receipts/:id/void (ADMIN ONLY - Highly sensitive)
router.post('/receipts/:id/void', requireRole('admin'), voidReceiptEntry);

// -----------------------------------------------------------------------------
// Parameterized Receipt Routes (Must stay BELOW specific paths)
// -----------------------------------------------------------------------------

// GET /api/fees/receipt/:receipt_id (Admin & Accountant)
router.get('/receipt/:receipt_id', requireRole('admin', 'accountant'), getFeeReceiptById);

// GET /api/fees/receipts/student/:student_id (Admin & Accountant)
router.get('/receipts/student/:student_id', requireRole('admin', 'accountant'), getFeeReceiptsByStudent);

// GET /api/fees/next-receipt-no (Admin & Accountant)
router.get('/next-receipt-no', requireRole('admin', 'accountant'), getNextReceiptNumber);

export default router;