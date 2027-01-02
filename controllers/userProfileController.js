const bcrypt = require('bcryptjs');
const sequelize = require('../config/database');
const User = require('../models/User');
const Staff = require('../models/Staff');
const Student = require('../models/Student');

const StudentEnrollment = require('../models/StudentEnrollment');
const ClassArm = require('../models/ClassArm');
const ClassLevel = require('../models/ClassLevel');
const AcademicSession = require('../models/AcademicSession');
const Invoice = require('../models/Invoice');
const Term = require('../models/Term');

// --- 1. ONBOARD STAFF (TEACHER) ---
exports.onboardStaff = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const school_id = req.user.schoolId;
    const {
      first_name,
      last_name,
      email,
      password,
      staff_number,
      phone,
      gender,
      designation,
      qualification,
      date_joined,
    } = req.body;

    // Check global email uniqueness
    const existingUser = await User.findOne({ where: { email } });
    if (existingUser) {
      await t.rollback();
      return res.status(400).json({ message: 'Email is already registered.' });
    }

    // Check staff_number uniqueness within THIS school
    const existingStaffNo = await Staff.findOne({
      where: { school_id, staff_number },
    });
    if (existingStaffNo) {
      await t.rollback();
      return res.status(400).json({ message: 'Staff number already exists in your school.' });
    }

    // Create User account with role 'teacher'
    const salt = await bcrypt.genSalt(10);
    const password_hash = await bcrypt.hash(password || 'Staff123!', salt);

    const newUser = await User.create(
      {
        school_id,
        first_name,
        last_name,
        email,
        password_hash,
        role: 'teacher',
      },
      { transaction: t }
    );

    // Create Staff profile
    const newStaff = await Staff.create(
      {
        school_id,
        user_id: newUser.id,
        staff_number,
        phone,
        gender,
        designation,
        qualification,
        date_joined,
      },
      { transaction: t }
    );

    await t.commit();
    return res.status(201).json({
      message: 'Staff onboarded successfully.',
      staff: {
        ...newStaff.toJSON(),
        user: {
          id: newUser.id,
          first_name: newUser.first_name,
          last_name: newUser.last_name,
          email: newUser.email,
          role: newUser.role,
        },
      },
    });
  } catch (error) {
    await t.rollback();
    console.error('Staff Onboarding Error:', error);
    return res.status(500).json({ message: 'Server error onboarding staff.' });
  }
};

exports.getAllStaff = async (req, res) => {
  try {
    const staffList = await Staff.findAll({
      where: { school_id: req.user.schoolId },
      include: [
        {
          model: User,
          attributes: ['id', 'first_name', 'last_name', 'email', 'role'],
        },
      ],
      order: [['createdAt', 'DESC']],
    });
    return res.status(200).json({ staff: staffList });
  } catch (error) {
    return res.status(500).json({ message: 'Error fetching staff.' });
  }
};

// --- 2. REGISTER STUDENT ---
exports.registerStudent = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const school_id = req.user.schoolId;
    const {
      first_name,
      middle_name,
      last_name,
      email, // Optional: auto-generate if student doesn't have an email
      password,
      admission_number,
      gender,
      date_of_birth,
      address,
      guardian_name,
      guardian_phone,
      guardian_email,
    } = req.body;

    // Check admission_number uniqueness within THIS school
    const existingAdmission = await Student.findOne({
      where: { school_id, admission_number },
    });
    if (existingAdmission) {
      await t.rollback();
      return res.status(400).json({ message: 'Admission number already exists in your school.' });
    }

    // Fallback login email if younger students don't have personal emails
    const loginEmail =
      email || `${admission_number.toLowerCase().replace(/[^a-z0-9]/g, '')}@student.local`;

    const existingUser = await User.findOne({ where: { email: loginEmail } });
    if (existingUser) {
      await t.rollback();
      return res.status(400).json({ message: 'Student login email is already in use.' });
    }

    // Create User account with role 'student'
    const salt = await bcrypt.genSalt(10);
    const password_hash = await bcrypt.hash(password || 'Student123!', salt);

    const newUser = await User.create(
      {
        school_id,
        first_name,
        last_name,
        email: loginEmail,
        password_hash,
        role: 'student',
      },
      { transaction: t }
    );

    // Create Student profile
    const newStudent = await Student.create(
      {
        school_id,
        user_id: newUser.id,
        admission_number,
        middle_name,
        gender,
        date_of_birth,
        address,
        guardian_name,
        guardian_phone,
        guardian_email: guardian_email || null,
      },
      { transaction: t }
    );

    await t.commit();
    return res.status(201).json({
      message: 'Student registered successfully.',
      student: {
        ...newStudent.toJSON(),
        user: {
          id: newUser.id,
          first_name: newUser.first_name,
          last_name: newUser.last_name,
          email: newUser.email,
          role: newUser.role,
        },
      },
    });
  } catch (error) {
    await t.rollback();
    console.error('Student Registration Error:', error);
    return res.status(500).json({ message: 'Server error registering student.' });
  }
};

exports.getAllStudents = async (req, res) => {
  try {
    const students = await Student.findAll({
      where: { school_id: req.user.schoolId },
      include: [
        {
          model: User,
          attributes: ['id', 'first_name', 'last_name', 'email', 'role'],
        },
      ],
      order: [['createdAt', 'DESC']],
    });
    return res.status(200).json({ students });
  } catch (error) {
    return res.status(500).json({ message: 'Error fetching students.' });
  }
};

// Add to controllers/userProfileController.js
exports.createSubAdmin = async (req, res) => {
  try {
    const school_id = req.user.schoolId;
    const { first_name, last_name, email, password } = req.body;

    const existing = await User.findOne({ where: { email } });
    if (existing) return res.status(400).json({ message: 'Email is already registered.' });

    const salt = await bcrypt.genSalt(10);
    const password_hash = await bcrypt.hash(password || 'Admin123!', salt);

    const subAdmin = await User.create({
      school_id,
      first_name,
      last_name,
      email,
      password_hash,
      role: 'school_admin',
    });

    return res.status(201).json({
      message: 'Sub-admin account created successfully.',
      admin: {
        id: subAdmin.id,
        first_name: subAdmin.first_name,
        last_name: subAdmin.last_name,
        email: subAdmin.email,
      },
    });
  } catch (error) {
    return res.status(500).json({ message: 'Error creating sub-admin.' });
  }
};

exports.getMyStudentDashboard = async (req, res) => {
  try {
    const school_id = req.user.schoolId;
    const student = await Student.findOne({
      where: { user_id: req.user.userId, school_id },
      include: [
        { model: User, attributes: ['first_name', 'last_name', 'email'] },
        {
          model: StudentEnrollment,
          include: [
            {
              model: ClassArm,
              attributes: ['id', 'name'],
              include: [{ model: ClassLevel, attributes: ['id', 'name'] }],
            },
            { model: AcademicSession, attributes: ['id', 'name'] },
          ],
        },
        {
          model: Invoice,
          include: [{ model: Term, attributes: ['id', 'name'] }],
        },
      ],
    });

    if (!student) return res.status(404).json({ message: 'Student profile not found.' });
    return res.status(200).json({ student });
  } catch (error) {
    return res.status(500).json({ message: 'Error loading student dashboard.' });
  }
};
