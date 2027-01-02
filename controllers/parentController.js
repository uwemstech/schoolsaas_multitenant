const bcrypt = require('bcryptjs');
const sequelize = require('../config/database');
const User = require('../models/User');
const Parent = require('../models/Parents');
const Student = require('../models/Student');
const ParentStudent = require('../models/ParentStudent');
const StudentEnrollment = require('../models/StudentEnrollment');
const ClassArm = require('../models/ClassArm');
const ClassLevel = require('../models/ClassLevel');

// Admin creates a parent account & optionally links initial children
exports.createParent = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const school_id = req.user.schoolId;
    const {
      first_name,
      last_name,
      email,
      password,
      phone,
      occupation,
      address,
      children, // Optional array: [{ student_id: "uuid", relationship: "father" }]
    } = req.body;

    const existingUser = await User.findOne({ where: { email } });
    if (existingUser) {
      await t.rollback();
      return res.status(400).json({ message: 'Email is already registered.' });
    }

    const salt = await bcrypt.genSalt(10);
    const password_hash = await bcrypt.hash(password || 'Parent123!', salt);

    const newUser = await User.create(
      {
        school_id,
        first_name,
        last_name,
        email,
        password_hash,
        role: 'parent',
      },
      { transaction: t }
    );

    const newParent = await Parent.create(
      {
        school_id,
        user_id: newUser.id,
        phone,
        occupation,
        address,
      },
      { transaction: t }
    );

    if (Array.isArray(children) && children.length > 0) {
      for (const child of children) {
        const student = await Student.findOne({
          where: { id: child.student_id, school_id },
        });
        if (!student) {
          await t.rollback();
          return res.status(404).json({ message: `Student ${child.student_id} not found in your school.` });
        }
        await ParentStudent.create(
          {
            school_id,
            parent_id: newParent.id,
            student_id: child.student_id,
            relationship: child.relationship || 'guardian',
          },
          { transaction: t }
        );
      }
    }

    await t.commit();
    return res.status(201).json({
      message: 'Parent account created successfully.',
      parent: newParent,
    });
  } catch (error) {
    await t.rollback();
    console.error('Create Parent Error:', error);
    return res.status(500).json({ message: 'Error creating parent account.' });
  }
};

// Admin links an additional child to an existing parent
exports.linkChildToParent = async (req, res) => {
  try {
    const school_id = req.user.schoolId;
    const { parent_id, student_id, relationship } = req.body;

    const [parent, student] = await Promise.all([
      Parent.findOne({ where: { id: parent_id, school_id } }),
      Student.findOne({ where: { id: student_id, school_id } }),
    ]);

    if (!parent || !student) {
      return res.status(404).json({ message: 'Parent or Student not found in your school.' });
    }

    const link = await ParentStudent.create({
      school_id,
      parent_id,
      student_id,
      relationship: relationship || 'guardian',
    });

    return res.status(201).json({ message: 'Child linked to parent successfully.', link });
  } catch (error) {
    if (error.name === 'SequelizeUniqueConstraintError') {
      return res.status(400).json({ message: 'This child is already linked to this parent.' });
    }
    return res.status(500).json({ message: 'Error linking child to parent.' });
  }
};

// Logged-in Parent views all their children & their current classes
exports.getMyChildren = async (req, res) => {
  try {
    const parent = await Parent.findOne({
      where: { user_id: req.user.userId, school_id: req.user.schoolId },
      include: [
        {
          model: Student,
          through: { attributes: ['relationship'] },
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
              ],
            },
          ],
        },
      ],
    });

    if (!parent) return res.status(404).json({ message: 'Parent profile not found.' });

    return res.status(200).json({ children: parent.Students });
  } catch (error) {
    console.error('Get Children Error:', error);
    return res.status(500).json({ message: 'Error fetching children.' });
  }
};

exports.getAllParents = async (req, res) => {
  try {
    const parents = await Parent.findAll({
      where: { school_id: req.user.schoolId },
      include: [
        { model: User, attributes: ['id', 'first_name', 'last_name', 'email'] },
        {
          model: Student,
          through: { attributes: ['relationship'] },
          include: [{ model: User, attributes: ['first_name', 'last_name'] }],
        },
      ],
      order: [['createdAt', 'DESC']],
    });
    return res.status(200).json({ parents });
  } catch (error) {
    return res.status(500).json({ message: 'Error fetching parents.' });
  }
};
