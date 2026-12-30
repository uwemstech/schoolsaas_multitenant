const ClassLevel = require('../models/ClassLevel');
const ClassArm = require('../models/ClassArm');
const StudentEnrollment = require('../models/StudentEnrollment');
const ClassSubject = require('../models/ClassSubject');
const Student = require('../models/Student');
const Staff = require('../models/Staff');
const Subject = require('../models/Subject');
const AcademicSession = require('../models/AcademicSession');
const User = require('../models/User');

// --- 1. CLASS LEVELS ---
exports.createClassLevel = async (req, res) => {
  try {
    const { name, category } = req.body;
    const classLevel = await ClassLevel.create({
      school_id: req.user.schoolId,
      name,
      category,
    });
    return res.status(201).json({ message: 'Class level created.', classLevel });
  } catch (error) {
    if (error.name === 'SequelizeUniqueConstraintError') {
      return res.status(400).json({ message: 'Class level already exists in your school.' });
    }
    return res.status(500).json({ message: 'Error creating class level.' });
  }
};

exports.getClasses = async (req, res) => {
  try {
    const classes = await ClassLevel.findAll({
      where: { school_id: req.user.schoolId },
      include: [
        {
          model: ClassArm,
          include: [
            {
              model: Staff,
              as: 'ClassTeacher',
              include: [{ model: User, attributes: ['first_name', 'last_name'] }],
            },
          ],
        },
      ],
      order: [['name', 'ASC']],
    });
    return res.status(200).json({ classes });
  } catch (error) {
    return res.status(500).json({ message: 'Error fetching classes.' });
  }
};

// --- 2. CLASS ARMS ---
exports.createClassArm = async (req, res) => {
  try {
    const school_id = req.user.schoolId;
    const { class_level_id, name, class_teacher_id } = req.body;

    const level = await ClassLevel.findOne({ where: { id: class_level_id, school_id } });
    if (!level) return res.status(404).json({ message: 'Class level not found.' });

    if (class_teacher_id) {
      const staff = await Staff.findOne({ where: { id: class_teacher_id, school_id } });
      if (!staff) return res.status(404).json({ message: 'Class teacher not found in your school.' });
    }

    const classArm = await ClassArm.create({
      school_id,
      class_level_id,
      name,
      class_teacher_id: class_teacher_id || null,
    });

    return res.status(201).json({ message: 'Class arm created.', classArm });
  } catch (error) {
    if (error.name === 'SequelizeUniqueConstraintError') {
      return res.status(400).json({ message: 'This arm already exists for this class level.' });
    }
    return res.status(500).json({ message: 'Error creating class arm.' });
  }
};

// --- 3. ENROLL STUDENT INTO A CLASS ARM FOR A SESSION ---
exports.enrollStudent = async (req, res) => {
  try {
    const school_id = req.user.schoolId;
    const { student_id, class_arm_id, session_id } = req.body;

    const [student, arm, session] = await Promise.all([
      Student.findOne({ where: { id: student_id, school_id } }),
      ClassArm.findOne({ where: { id: class_arm_id, school_id } }),
      AcademicSession.findOne({ where: { id: session_id, school_id } }),
    ]);

    if (!student || !arm || !session) {
      return res.status(404).json({
        message: 'Student, Class Arm, or Academic Session not found in your school.',
      });
    }

    const enrollment = await StudentEnrollment.create({
      school_id,
      student_id,
      class_arm_id,
      session_id,
    });

    return res.status(201).json({ message: 'Student enrolled successfully.', enrollment });
  } catch (error) {
    if (error.name === 'SequelizeUniqueConstraintError') {
      return res.status(400).json({
        message: 'Student is already enrolled in a class for this academic session.',
      });
    }
    return res.status(500).json({ message: 'Error enrolling student.' });
  }
};

exports.getStudentsInClassArm = async (req, res) => {
  try {
    const { classArmId } = req.params;
    const { session_id } = req.query;

    const whereClause = {
      school_id: req.user.schoolId,
      class_arm_id: classArmId,
    };
    if (session_id) whereClause.session_id = session_id;

    const roster = await StudentEnrollment.findAll({
      where: whereClause,
      include: [
        {
          model: Student,
          include: [{ model: User, attributes: ['first_name', 'last_name', 'email'] }],
        },
        { model: AcademicSession, attributes: ['id', 'name'] },
      ],
    });

    return res.status(200).json({ roster });
  } catch (error) {
    return res.status(500).json({ message: 'Error fetching class roster.' });
  }
};

// --- 4. ASSIGN SUBJECT & TEACHER TO A CLASS ARM ---
exports.assignSubjectToClass = async (req, res) => {
  try {
    const school_id = req.user.schoolId;
    const { class_arm_id, subject_id, teacher_id } = req.body;

    const [arm, subject] = await Promise.all([
      ClassArm.findOne({ where: { id: class_arm_id, school_id } }),
      Subject.findOne({ where: { id: subject_id, school_id } }),
    ]);

    if (!arm || !subject) {
      return res.status(404).json({ message: 'Class arm or Subject not found in your school.' });
    }

    if (teacher_id) {
      const teacher = await Staff.findOne({ where: { id: teacher_id, school_id } });
      if (!teacher) return res.status(404).json({ message: 'Teacher not found in your school.' });
    }

    const [assignment, created] = await ClassSubject.findOrCreate({
      where: { school_id, class_arm_id, subject_id },
      defaults: { teacher_id: teacher_id || null },
    });

    if (!created && teacher_id !== undefined) {
      assignment.teacher_id = teacher_id;
      await assignment.save();
    }

    return res.status(created ? 201 : 200).json({
      message: created ? 'Subject assigned to class.' : 'Subject teacher updated.',
      assignment,
    });
  } catch (error) {
    return res.status(500).json({ message: 'Error assigning subject to class.' });
  }
};

exports.getClassSubjects = async (req, res) => {
  try {
    const { classArmId } = req.params;
    const subjects = await ClassSubject.findAll({
      where: { school_id: req.user.schoolId, class_arm_id: classArmId },
      include: [
        { model: Subject, attributes: ['id', 'name', 'code'] },
        {
          model: Staff,
          as: 'SubjectTeacher',
          include: [{ model: User, attributes: ['first_name', 'last_name'] }],
        },
      ],
    });
    return res.status(200).json({ subjects });
  } catch (error) {
    return res.status(500).json({ message: 'Error fetching class subjects.' });
  }
};