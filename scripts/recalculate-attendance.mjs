import {closeAttendanceMonths} from '../lib/attendance-payroll.ts';
import {closeDb} from '../db/index.ts';
try {
 await closeAttendanceMonths(undefined,undefined,true);
 console.log('Attendance payroll recalculated with current rounding policy.');
} finally { await closeDb(); }
