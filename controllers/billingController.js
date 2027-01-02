const sequelize = require('../config/database');
const FeeStructure = require('../models/FeeStructure');
const Invoice = require('../models/Invoice');
const Payment = require('../models/Payment');
const Student = require('../models/Student');
const StudentEnrollment = require('../models/StudentEnrollment');
const ClassArm = require('../models/ClassArm');
const ClassLevel = require('../models/ClassLevel');
const Term = require('../models/Term');
const User = require('../models/User');
const Parent = require('../models/Parents');
const ParentStudent = require('../models/ParentStudent');

const generateRef = (prefix) => {
  const year = new Date().getFullYear();
  const rand = Math.floor(100000 + Math.random() * 900000);
  return `${prefix}-${year}-${rand}`;
};

// 1. Add Fee Item to a Class Level & Term
exports.createFeeStructure = async (req, res) => {
  try {
    const school_id = req.user.schoolId;
    const { class_level_id, term_id, name, amount } = req.body;

    const [level, term] = await Promise.all([
      ClassLevel.findOne({ where: { id: class_level_id, school_id } }),
      Term.findOne({ where: { id: term_id, school_id } }),
    ]);

    if (!level || !term) {
      return res.status(404).json({ message: 'Class level or Term not found in your school.' });
    }

    const fee = await FeeStructure.create({
      school_id,
      class_level_id,
      term_id,
      name,
      amount,
    });

    return res.status(201).json({ message: 'Fee structure item created.', fee });
  } catch (error) {
    return res.status(500).json({ message: 'Error creating fee structure.' });
  }
};

// 2. Generate Term Invoice for a Student (auto-sums their ClassLevel fees)
exports.generateStudentInvoice = async (req, res) => {
  try {
    const school_id = req.user.schoolId;
    const { student_id, term_id, due_date } = req.body;

    const term = await Term.findOne({ where: { id: term_id, school_id } });
    if (!term) return res.status(404).json({ message: 'Term not found.' });

    // Find student's enrollment for that term's session to know their ClassLevel
    const enrollment = await StudentEnrollment.findOne({
      where: { student_id, session_id: term.session_id, school_id },
      include: [{ model: ClassArm }],
    });

    if (!enrollment) {
      return res.status(400).json({ message: 'Student is not enrolled in any class for this session.' });
    }

    // Sum all fee items configured for this ClassLevel and Term
    const feeItems = await FeeStructure.findAll({
      where: {
        school_id,
        class_level_id: enrollment.ClassArm.class_level_id,
        term_id,
      },
    });

    if (feeItems.length === 0) {
      return res.status(400).json({ message: 'No fee structure configured for this class and term.' });
    }

    const total_amount = feeItems.reduce((sum, item) => sum + parseFloat(item.amount), 0);

    const invoice = await Invoice.create({
      school_id,
      student_id,
      term_id,
      invoice_number: generateRef('INV'),
      total_amount,
      amount_paid: 0,
      balance: total_amount,
      status: 'unpaid',
      due_date: due_date || null,
    });

    return res.status(201).json({
      message: 'Invoice generated successfully.',
      invoice,
      breakdown: feeItems,
    });
  } catch (error) {
    if (error.name === 'SequelizeUniqueConstraintError') {
      return res.status(400).json({ message: 'Invoice already exists for this student and term.' });
    }
    console.error('Generate Invoice Error:', error);
    return res.status(500).json({ message: 'Error generating invoice.' });
  }
};

// 3. Record Payment & Issue Receipt (Transaction-safe)
exports.recordPayment = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const school_id = req.user.schoolId;
    const { invoice_id, amount, payment_method, reference } = req.body;

    const invoice = await Invoice.findOne({
      where: { id: invoice_id, school_id },
      transaction: t,
      lock: t.LOCK.UPDATE, // Prevents race conditions on simultaneous payments
    });

    if (!invoice) {
      await t.rollback();
      return res.status(404).json({ message: 'Invoice not found.' });
    }

    const payAmount = parseFloat(amount);
    const currentBalance = parseFloat(invoice.balance);

    if (payAmount <= 0 || payAmount > currentBalance) {
      await t.rollback();
      return res.status(400).json({
        message: `Invalid payment amount. Remaining balance is ${currentBalance}.`,
      });
    }

    // Create Receipt
    const receipt = await Payment.create(
      {
        school_id,
        invoice_id,
        receipt_number: generateRef('RCT'),
        amount: payAmount,
        payment_method: payment_method || 'bank_transfer',
        reference,
        recorded_by: req.user.userId,
      },
      { transaction: t }
    );

    // Update Invoice balances & status
    const newPaid = parseFloat(invoice.amount_paid) + payAmount;
    const newBalance = parseFloat(invoice.total_amount) - newPaid;

    invoice.amount_paid = newPaid;
    invoice.balance = newBalance;
    invoice.status = newBalance === 0 ? 'paid' : 'partial';
    await invoice.save({ transaction: t });

    await t.commit();
    return res.status(201).json({
      message: 'Payment recorded and receipt issued.',
      receipt,
      invoice,
    });
  } catch (error) {
    await t.rollback();
    console.error('Record Payment Error:', error);
    return res.status(500).json({ message: 'Error recording payment.' });
  }
};

// 4. Get Invoices (Admin sees all; Parent sees only their linked children's invoices)
exports.getInvoices = async (req, res) => {
  try {
    const school_id = req.user.schoolId;
    const whereClause = { school_id };

    if (req.user.role === 'parent') {
      const parent = await Parent.findOne({ where: { user_id: req.user.userId, school_id } });
      if (!parent) return res.status(404).json({ message: 'Parent profile not found.' });

      const links = await ParentStudent.findAll({ where: { parent_id: parent.id, school_id } });
      const childIds = links.map((l) => l.student_id);
      whereClause.student_id = childIds;
    }

    const invoices = await Invoice.findAll({
      where: whereClause,
      include: [
        {
          model: Student,
          attributes: ['id', 'admission_number'],
          include: [{ model: User, attributes: ['first_name', 'last_name'] }],
        },
        { model: Term, attributes: ['id', 'name'] },
        { model: Payment }, // Includes all receipts issued against this invoice
      ],
      order: [['createdAt', 'DESC']],
    });

    return res.status(200).json({ invoices });
  } catch (error) {
    console.error('Get Invoices Error:', error);
    return res.status(500).json({ message: 'Error fetching invoices.' });
  }
};