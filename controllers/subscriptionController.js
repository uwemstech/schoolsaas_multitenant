const https = require('https');
const sequelize = require('../config/database');
const SubscriptionPlan = require('../models/SubscriptionPlan');
const SchoolSubscription = require('../models/SchoolSubscription');
const SubscriptionPayment = require('../models/SubscriptionPayment');
const Student = require('../models/Student');
const Staff = require('../models/Staff');
const AcademicSession = require('../models/AcademicSession');
const ClassLevel = require('../models/ClassLevel');
const ClassArm = require('../models/ClassArm');
const Subject = require('../models/Subject');
const bcrypt = require('bcryptjs');
const User = require('../models/User');

// Helper: Get price and days for a plan + cycle
const getCycleDetails = (plan, cycle) => {
  const map = {
    '1_month': { price: Number(plan.price_1_month), days: 30 },
    '3_months': { price: Number(plan.price_3_months), days: 90 },
    '6_months': { price: Number(plan.price_6_months), days: 180 },
    '12_months': { price: Number(plan.price_12_months), days: 365 },
  };
  return map[cycle] || null;
};

// Helper: Activate or Extend a School's Subscription
const activateSubscriptionRecord = async ({ school_id, plan_id, billing_cycle, days }, transaction) => {
  const [sub, created] = await SchoolSubscription.findOrCreate({
    where: { school_id },
    defaults: {
      plan_id,
      billing_cycle,
      status: 'active',
      starts_at: new Date(),
      expires_at: new Date(Date.now() + days * 24 * 60 * 60 * 1000),
    },
    transaction,
  });

  if (!created) {
    // If renewing early on the same plan, extend from current expires_at; otherwise start from now
    const baseDate =
      sub.status === 'active' && sub.plan_id === plan_id && new Date(sub.expires_at) > new Date()
        ? new Date(sub.expires_at)
        : new Date();

    sub.plan_id = plan_id;
    sub.billing_cycle = billing_cycle;
    sub.status = 'active';
    sub.starts_at = new Date();
    sub.expires_at = new Date(baseDate.getTime() + days * 24 * 60 * 60 * 1000);
    await sub.save({ transaction });
  }

  return sub;
};

// 1. Seed Plan A & Plan B
exports.seedPlans = async () => {
  const count = await SubscriptionPlan.count();
  if (count > 0) return;

  await SubscriptionPlan.bulkCreate([
    {
      name: 'Plan A',
      max_students: 300,
      max_staff: 50,
      max_sessions: 3,
      max_class_levels: 8,
      max_class_arms: 32,
      max_subjects: 20,
      max_admins: 2,
      price_1_month: 15000,
      price_3_months: 35000,
      price_6_months: 60000,
      price_12_months: 100000,
    },
    {
      name: 'Plan B',
      max_students: 1000,
      max_staff: 100,
      max_sessions: 5,
      max_class_levels: 16,
      max_class_arms: 60,
      max_subjects: 40,
      max_admins: 10,
      price_1_month: 45000,
      price_3_months: 100000,
      price_6_months: 180000,
      price_12_months: 300000,
    },
  ]);
  console.log('Plan A and Plan B seeded.');

  // Call inside seedPlans() in controllers/subscriptionController.js:
  const ownerEmail = process.env.PLATFORM_OWNER_EMAIL || 'owner@schoolsaas.com';
  const existingOwner = await User.findOne({ where: { email: ownerEmail } });
  if (!existingOwner) {
    const password_hash = await bcrypt.hash(process.env.PLATFORM_OWNER_PASSWORD || 'Owner123!', 10);
    await User.create({
      school_id: null,
      first_name: 'Platform',
      last_name: 'Owner',
      email: ownerEmail,
      password_hash,
      role: 'platform_owner',
    });
    console.log(`Platform Owner seeded: ${ownerEmail}`);
  }
};

// 2. Public: Get Plans
exports.getPlans = async (req, res) => {
  try {
    const plans = await SubscriptionPlan.findAll({
      where: { is_active: true },
      order: [['price_1_month', 'ASC']],
    });
    return res.status(200).json({ plans });
  } catch (error) {
    return res.status(500).json({ message: 'Error fetching plans.' });
  }
};

// 3. Get Current School Subscription, Live Quota Usage & Payment History
exports.getMySubscription = async (req, res) => {
  try {
    const school_id = req.user.schoolId;

    const [subscription, payments, students, staff, sessions, levels, arms, subjects, admins] =
      await Promise.all([
        SchoolSubscription.findOne({ where: { school_id }, include: [{ model: SubscriptionPlan }] }),
        SubscriptionPayment.findAll({
          where: { school_id },
          include: [{ model: SubscriptionPlan, attributes: ['name'] }],
          order: [['createdAt', 'DESC']],
        }),
        Student.count({ where: { school_id } }),
        Staff.count({ where: { school_id } }),
        AcademicSession.count({ where: { school_id } }),
        ClassLevel.count({ where: { school_id } }),
        ClassArm.count({ where: { school_id } }),
        Subject.count({ where: { school_id } }),
        User.count({ where: { school_id, role: 'school_admin' } }),
      ]);

    return res.status(200).json({
      subscription,
      payments,
      usage: { students, staff, sessions, class_levels: levels, class_arms: arms, subjects, admins },
    });
  } catch (error) {
    return res.status(500).json({ message: 'Error fetching subscription summary.' });
  }
};

// 4. Automated Paystack Server-to-Server Verification (Works 24/7 in your absence!)
exports.verifyPaystackPayment = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const school_id = req.user.schoolId;
    const { reference, plan_id, billing_cycle } = req.body;

    // Prevent replay attacks with the same Paystack reference
    const duplicate = await SubscriptionPayment.findOne({ where: { reference } });
    if (duplicate) {
      await t.rollback();
      return res.status(400).json({ message: 'This payment reference has already been processed.' });
    }

    const plan = await SubscriptionPlan.findByPk(plan_id);
    const cycleInfo = plan ? getCycleDetails(plan, billing_cycle) : null;
    if (!plan || !cycleInfo) {
      await t.rollback();
      return res.status(400).json({ message: 'Invalid plan or billing cycle.' });
    }

    // Call Paystack API directly from Node backend
    const paystackData = await new Promise((resolve, reject) => {
      const options = {
        hostname: 'api.paystack.co',
        port: 443,
        path: `/transaction/verify/${encodeURIComponent(reference)}`,
        method: 'GET',
        headers: {
          Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
        },
      };
      const request = https.request(options, (response) => {
        let raw = '';
        response.on('data', (chunk) => (raw += chunk));
        response.on('end', () => resolve(JSON.parse(raw)));
      });
      request.on('error', reject);
      request.end();
    });

    // Verify status AND amount paid (Paystack returns amount in Kobo -> divide by 100)
    const paidNaira = (paystackData?.data?.amount || 0) / 100;
    if (!paystackData.status || paystackData.data?.status !== 'success' || paidNaira < cycleInfo.price) {
      await t.rollback();
      return res.status(400).json({
        message: 'Payment verification failed or amount paid does not match the selected plan.',
      });
    }

    // Record verified payment & issue receipt
    const receipt_number = `SUB-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`;
    const payment = await SubscriptionPayment.create(
      {
        school_id,
        plan_id,
        billing_cycle,
        amount: cycleInfo.price,
        payment_method: 'paystack',
        reference,
        receipt_number,
        status: 'verified',
        verified_at: new Date(),
      },
      { transaction: t }
    );

    const sub = await activateSubscriptionRecord(
      { school_id, plan_id, billing_cycle, days: cycleInfo.days },
      t
    );

    await t.commit();
    return res.status(200).json({
      message: `Payment verified! ${plan.name} (${billing_cycle.replace('_', ' ')}) is now active.`,
      receipt: payment,
      subscription: sub,
    });
  } catch (error) {
    await t.rollback();
    console.error('Paystack Verify Error:', error);
    return res.status(500).json({ message: 'Server error verifying payment.' });
  }
};

// 5. Manual Bank Transfer Proof Submission (For offline transfers)
exports.submitBankTransferProof = async (req, res) => {
  try {
    const school_id = req.user.schoolId;
    const { plan_id, billing_cycle, reference, proof_url } = req.body;

    const plan = await SubscriptionPlan.findByPk(plan_id);
    const cycleInfo = plan ? getCycleDetails(plan, billing_cycle) : null;
    if (!plan || !cycleInfo) {
      return res.status(400).json({ message: 'Invalid plan or billing cycle.' });
    }

    const receipt_number = `SUB-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`;
    const payment = await SubscriptionPayment.create({
      school_id,
      plan_id,
      billing_cycle,
      amount: cycleInfo.price,
      payment_method: 'bank_transfer',
      reference,
      receipt_number,
      proof_url,
      status: 'pending_review',
    });

    return res.status(201).json({
      message: 'Transfer proof submitted! Your plan will activate once confirmed.',
      payment,
    });
  } catch (error) {
    if (error.name === 'SequelizeUniqueConstraintError') {
      return res.status(400).json({ message: 'This bank transfer reference was already submitted.' });
    }
    return res.status(500).json({ message: 'Error submitting transfer proof.' });
  }
};

const School = require('../models/School');

// 6. Platform Owner: List all schools & pending/recent subscription payments
exports.getPlatformOverview = async (req, res) => {
  try {
    const [schools, payments] = await Promise.all([
      School.findAll({
        include: [
          {
            model: SchoolSubscription,
            include: [{ model: SubscriptionPlan, attributes: ['name'] }],
          },
        ],
        order: [['createdAt', 'DESC']],
      }),
      SubscriptionPayment.findAll({
        include: [
          { model: School, attributes: ['id', 'name', 'email', 'phone'] },
          { model: SubscriptionPlan, attributes: ['id', 'name'] },
        ],
        order: [['createdAt', 'DESC']],
      }),
    ]);

    return res.status(200).json({ schools, payments });
  } catch (error) {
    console.error('Platform Overview Error:', error);
    return res.status(500).json({ message: 'Error loading platform overview.' });
  }
};

// 7. Platform Owner: Approve or Reject Offline Bank Transfer Proof
exports.reviewBankTransfer = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const { paymentId } = req.params;
    const { action } = req.body; // 'approve' | 'reject'

    const payment = await SubscriptionPayment.findByPk(paymentId, {
      include: [{ model: SubscriptionPlan }],
      transaction: t,
    });

    if (!payment) {
      await t.rollback();
      return res.status(404).json({ message: 'Payment record not found.' });
    }

    if (payment.status !== 'pending_review') {
      await t.rollback();
      return res.status(400).json({ message: `Payment is already ${payment.status}.` });
    }

    if (action === 'reject') {
      payment.status = 'rejected';
      await payment.save({ transaction: t });
      await t.commit();
      return res.status(200).json({ message: 'Bank transfer rejected.' });
    }

    // Approve & Activate School Subscription
    const cycleInfo = getCycleDetails(payment.SubscriptionPlan, payment.billing_cycle);
    payment.status = 'verified';
    payment.verified_at = new Date();
    await payment.save({ transaction: t });

    await activateSubscriptionRecord(
      {
        school_id: payment.school_id,
        plan_id: payment.plan_id,
        billing_cycle: payment.billing_cycle,
        days: cycleInfo ? cycleInfo.days : 30,
      },
      t
    );

    await t.commit();
    return res.status(200).json({
      message: `Transfer approved! ${payment.SubscriptionPlan.name} activated for school.`,
    });
  } catch (error) {
    await t.rollback();
    console.error('Review Transfer Error:', error);
    return res.status(500).json({ message: 'Error reviewing transfer.' });
  }
};