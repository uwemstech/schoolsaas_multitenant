const SchoolSubscription = require('../models/SchoolSubscription');
const SubscriptionPlan = require('../models/SubscriptionPlan');
const Student = require('../models/Student');
const Staff = require('../models/Staff');
const AcademicSession = require('../models/AcademicSession');
const ClassLevel = require('../models/ClassLevel');
const ClassArm = require('../models/ClassArm');
const Subject = require('../models/Subject');
const User = require('../models/User');

// 1. Check Active Subscription
exports.checkActiveSubscription = async (req, res, next) => {
  try {
    const sub = await SchoolSubscription.findOne({
      where: { school_id: req.user.schoolId },
      include: [{ model: SubscriptionPlan }],
    });

    if (!sub) {
      return res.status(403).json({ message: 'No subscription found for this school.' });
    }

    if (new Date(sub.expires_at) < new Date() || sub.status === 'expired') {
      if (sub.status !== 'expired') {
        sub.status = 'expired';
        await sub.save();
      }
      return res.status(402).json({
        message: 'Your subscription has expired. Please renew to continue adding records.',
      });
    }

    req.subscription = sub;
    next();
  } catch (error) {
    return res.status(500).json({ message: 'Error checking subscription status.' });
  }
};

// 2. Enforce Specific Plan Quota
// resource: 'students' | 'staff' | 'sessions' | 'class_levels' | 'class_arms' | 'subjects' | 'admins'
exports.checkPlanQuota = (resource) => {
  return async (req, res, next) => {
    try {
      const plan = req.subscription?.SubscriptionPlan;
      if (!plan) return next();

      const school_id = req.user.schoolId;

      const checks = {
        students: { model: Student, where: { school_id }, limit: plan.max_students, label: 'students' },
        staff: { model: Staff, where: { school_id }, limit: plan.max_staff, label: 'staff members' },
        sessions: { model: AcademicSession, where: { school_id }, limit: plan.max_sessions, label: 'academic sessions' },
        class_levels: { model: ClassLevel, where: { school_id }, limit: plan.max_class_levels, label: 'class levels' },
        class_arms: { model: ClassArm, where: { school_id }, limit: plan.max_class_arms, label: 'class arms' },
        subjects: { model: Subject, where: { school_id }, limit: plan.max_subjects, label: 'subjects' },
        admins: { model: User, where: { school_id, role: 'school_admin' }, limit: plan.max_admins, label: 'admin accounts' },
      };

      const rule = checks[resource];
      if (!rule) return next();

      const currentCount = await rule.model.count({ where: rule.where });
      if (currentCount >= rule.limit) {
        return res.status(403).json({
          message: `${plan.name} limit reached: maximum of ${rule.limit} ${rule.label} allowed. Upgrade to Plan B to increase your limit.`,
        });
      }

      next();
    } catch (error) {
      return res.status(500).json({ message: 'Error verifying plan quota.' });
    }
  };
};