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
} from '../controllers/feeController.js';

const router = Router();

// -----------------------------------------------------------------------------
// Class Fee Structures Endpoints
// -----------------------------------------------------------------------------

// GET /api/fees/structures?academic_year=2026-2027
// Fetches default class fee structures from class_fee_structures
router.get('/structures', getClassFeeStructures);

// PUT /api/fees/structures/:id
// Updates class installment amounts and recalculates total_base_fee
router.put('/structures/:id', updateClassFeeStructure);

// -----------------------------------------------------------------------------
// Student Fee Ledgers Endpoints
// -----------------------------------------------------------------------------

// GET /api/fees/students?std=1st&div_name=Division A&academic_year=2026-2027
// Joins students with student_fee_ledgers, auto-initializes missing records
router.get('/students', getStudentFeeLedgers);

// GET /api/fees/students-by-class?std=1st&div_name=Division A
// Returns active students for the selected standard and division
router.get('/students-by-class', getStudentsByClass);

// GET /api/fees/student-ledger/:student_id
// Fetches the student's fee ledger with installment breakdown and totals
router.get('/student-ledger/:student_id', getStudentFeeLedger);

// PUT /api/fees/student/:student_id
// Inserts or updates student fee ledger via UPSERT on (student_id, academic_year)
router.put('/student/:student_id', upsertStudentFeeLedger);

// Alias support: PUT /api/fees/students/:student_id
router.put('/students/:student_id', upsertStudentFeeLedger);

// -----------------------------------------------------------------------------
// Fee Collection & Receipts Endpoints
// -----------------------------------------------------------------------------

// POST /api/fees/collect
// Collects fee payment, generates sequential receipt, updates ledger in a transaction
router.post('/collect', collectFeePayment);

// GET /api/fees/receipt/:receipt_id
// Fetches receipt payload by ID or receipt_no for printing/downloading
router.get('/receipt/:receipt_id', getFeeReceiptById);

// GET /api/fees/receipts/student/:student_id
// Lists all receipts issued for a student
router.get('/receipts/student/:student_id', getFeeReceiptsByStudent);

// GET /api/fees/next-receipt-no
// Fetches the preview of the next receipt number
router.get('/next-receipt-no', getNextReceiptNumber);

export default router;

