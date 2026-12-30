const sequelize = require('../config/database');
const AcademicSession = require('../models/AcademicSession');
const Term = require('../models/Term');
const Subject = require('../models/Subject');

// --- SESSIONS ---
exports.createSession = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const { name, is_current } = req.body;
    const school_id = req.user.schoolId;

    // Prevent duplicate session names within the same school
    const exists = await AcademicSession.findOne({ where: { school_id, name } });
    if (exists) {
      await t.rollback();
      return res.status(400).json({ message: 'This academic session already exists.' });
    }

    // If set as current, deactivate previous current session for this school
    if (is_current) {
      await AcademicSession.update(
        { is_current: false },
        { where: { school_id }, transaction: t }
      );
    }

    const session = await AcademicSession.create(
      { school_id, name, is_current: Boolean(is_current) },
      { transaction: t }
    );

    await t.commit();
    return res.status(201).json({ message: 'Academic session created.', session });
  } catch (error) {
    await t.rollback();
    console.error('Create Session Error:', error);
    return res.status(500).json({ message: 'Server error creating session.' });
  }
};

exports.getSessions = async (req, res) => {
  try {
    const sessions = await AcademicSession.findAll({
      where: { school_id: req.user.schoolId },
      include: [{ model: Term }],
      order: [['createdAt', 'DESC']],
    });
    return res.status(200).json({ sessions });
  } catch (error) {
    return res.status(500).json({ message: 'Server error fetching sessions.' });
  }
};

// --- TERMS ---
exports.createTerm = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const { session_id, name, start_date, end_date, is_current } = req.body;
    const school_id = req.user.schoolId;

    // Ensure the session belongs to this school
    const session = await AcademicSession.findOne({
      where: { id: session_id, school_id },
    });
    if (!session) {
      await t.rollback();
      return res.status(404).json({ message: 'Academic session not found for your school.' });
    }

    if (is_current) {
      await Term.update(
        { is_current: false },
        { where: { school_id }, transaction: t }
      );
    }

    const term = await Term.create(
      { school_id, session_id, name, start_date, end_date, is_current: Boolean(is_current) },
      { transaction: t }
    );

    await t.commit();
    return res.status(201).json({ message: 'Term created successfully.', term });
  } catch (error) {
    await t.rollback();
    console.error('Create Term Error:', error);
    return res.status(500).json({ message: 'Server error creating term.' });
  }
};

// --- SUBJECTS ---
exports.createSubject = async (req, res) => {
  try {
    const { name, code, category } = req.body;
    const school_id = req.user.schoolId;

    const existing = await Subject.findOne({ where: { school_id, name } });
    if (existing) {
      return res.status(400).json({ message: 'Subject already exists in your school.' });
    }

    const subject = await Subject.create({
      school_id,
      name,
      code,
      category: category || 'core',
    });

    return res.status(201).json({ message: 'Subject created.', subject });
  } catch (error) {
    console.error('Create Subject Error:', error);
    return res.status(500).json({ message: 'Server error creating subject.' });
  }
};

exports.getSubjects = async (req, res) => {
  try {
    const subjects = await Subject.findAll({
      where: { school_id: req.user.schoolId },
      order: [['name', 'ASC']],
    });
    return res.status(200).json({ subjects });
  } catch (error) {
    return res.status(500).json({ message: 'Server error fetching subjects.' });
  }
};