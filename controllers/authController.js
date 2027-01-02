const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const sequelize = require('../config/database');
const School = require('../models/School');
const User = require('../models/User');

// Helper to generate URL-friendly slug
const generateSlug = (name) => {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');
};

exports.registerSchool = async (req, res) => {
  const t = await sequelize.transaction();

  try {
    const {
      schoolName,
      schoolEmail,
      phone,
      address,
      adminFirstName,
      adminLastName,
      adminEmail,
      password,
    } = req.body;

    // 1. Check if school or admin email already exists
    const existingSchool = await School.findOne({ where: { email: schoolEmail } });
    if (existingSchool) {
      await t.rollback();
      return res.status(400).json({ message: 'A school with this email already exists.' });
    }

    const existingUser = await User.findOne({ where: { email: adminEmail } });
    if (existingUser) {
      await t.rollback();
      return res.status(400).json({ message: 'Admin email is already in use.' });
    }

    // 2. Create unique slug
    let slug = generateSlug(schoolName);
    const slugExists = await School.findOne({ where: { slug } });
    if (slugExists) {
      slug = `${slug}-${Math.floor(1000 + Math.random() * 9000)}`;
    }

    // 3. Create School inside transaction
    const newSchool = await School.create(
      {
        name: schoolName,
        slug,
        email: schoolEmail,
        phone,
        address,
      },
      { transaction: t }
    );

    // 4. Hash Password & Create School Admin inside transaction
    const salt = await bcrypt.genSalt(10);
    const password_hash = await bcrypt.hash(password, salt);

    const newAdmin = await User.create(
      {
        school_id: newSchool.id,
        first_name: adminFirstName,
        last_name: adminLastName,
        email: adminEmail,
        password_hash,
        role: 'school_admin',
      },
      { transaction: t }
    );

    // 5. Commit Transaction
    await t.commit();

    // 6. Generate JWT embedding both user_id and school_id
    const token = jwt.sign(
      {
        userId: newAdmin.id,
        schoolId: newSchool.id,
        role: newAdmin.role,
      },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    return res.status(201).json({
      message: 'School registered successfully',
      token,
      school: {
        id: newSchool.id,
        name: newSchool.name,
        slug: newSchool.slug,
      },
      user: {
        id: newAdmin.id,
        firstName: newAdmin.first_name,
        lastName: newAdmin.last_name,
        email: newAdmin.email,
        role: newAdmin.role,
      },
    });
  } catch (error) {
    await t.rollback();
    console.error('School Registration Error:', error);
    return res.status(500).json({ message: 'Server error during school registration.' });
  }
};

// login
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    // 1. Find user and include their School details
    const user = await User.findOne({
      where: { email },
      include: [{ model: School, attributes: ['id', 'name', 'slug', 'status'] }],
    });

    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    // 2. Check if the school's subscription/account is active


    // HERE ********************************************** //
    if (user.School && user.School.status !== 'active'){
    // if (user.School.status !== 'active') {
      return res.status(403).json({ message: 'Your school account is currently suspended.' });
    }

    // 3. Verify password
    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    // 4. Issue JWT with schoolId embedded
    const token = jwt.sign(
      {
        userId: user.id,
        schoolId: user.school_id,
        role: user.role,
      },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    return res.status(200).json({
      message: 'Login successful',
      token,
      school: user.School,
      user: {
        id: user.id,
        firstName: user.first_name,
        lastName: user.last_name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    console.error('Login Error:', error);
    return res.status(500).json({ message: 'Server error during login.' });
  }
};

// Protected endpoint to verify session & tenant context
exports.getMe = async (req, res) => {
  try {
    const user = await User.findOne({
      where: { id: req.user.userId, school_id: req.user.schoolId },
      attributes: ['id', 'first_name', 'last_name', 'email', 'role'],
      include: [{ model: School, attributes: ['id', 'name', 'slug', 'status'] }],
    });

    if (!user) return res.status(404).json({ message: 'User not found.' });

    return res.status(200).json({ user });
  } catch (error) {
    return res.status(500).json({ message: 'Server error.' });
  }
};
