const sequelize = require('../config/database');
const Result = require('../models/Result');
const TermReportSummary = require('../models/TermReportSummary');
const School = require('../models/School');
const Student = require('./models/Student');
const User = require('../models/User');
const ClassArm = require('../models/ClassArm');
const ClassLevel = require('../models/ClassLevel');
const Subject = require('../models/Subject');
const Term = require('../models/Term');
const AcademicSession = require('../models/AcademicSession');
const Attendance = require('../models/Attendance');
const Parent = require('../models/Parent');
const ParentStudent = require('../models/ParentStudent');
const Invoice = require('../models/Invoice');

// Nigerian Standard Grading Scale (20 CA1 + 20 CA2 + 60 Exam = 100)
const calculateGrade = (total) => {
  if (total >= 75) return { grade: 'A1', remark: 'Excellent' };
  if (total >= 70) return { grade: 'B2', remark: 'Very Good' };
  if (total >= 65) return { grade: 'B3', remark: 'Good' };
  if (total >= 60) return { grade: 'C4', remark: 'Credit' };
  if (total >= 55) return { grade: 'C5', remark: 'Credit' };
  if (total >= 50) return { grade: 'C6', remark: 'Credit' };
  if (total >= 45) return { grade: 'D7', remark: 'Pass' };
  if (total >= 40) return { grade: 'E8', remark: 'Pass' };
  return { grade: 'F9', remark: 'Fail' };
};

// 1. Enter or Update Bulk Subject Scores for a Class Arm (Teacher / Admin)
exports.enterSubjectScores = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const school_id = req.user.schoolId;
    const { class_arm_id, subject_id, term_id, scores } = req.body;
    // scores format: [{ student_id: "uuid", ca1: 15, ca2: 17, exam: 48 }, ...]

    if (!Array.isArray(scores) || scores.length === 0) {
      await t.rollback();
      return res.status(400).json({ message: 'Scores array is required.' });
    }

    for (const item of scores) {
      const ca1 = parseFloat(item.ca1 || 0);
      const ca2 = parseFloat(item.ca2 || 0);
      const exam = parseFloat(item.exam || 0);

      if (ca1 > 20 || ca2 > 20 || exam > 60 || ca1 < 0 || ca2 < 0 || exam < 0) {
        await t.rollback();
        return res.status(400).json({
          message: 'Invalid score bounds: CA1 <= 20, CA2 <= 20, Exam <= 60.',
        });
      }

      const total = ca1 + ca2 + exam;
      const { grade, remark } = calculateGrade(total);

      const [result, created] = await Result.findOrCreate({
        where: { school_id, student_id: item.student_id, subject_id, term_id },
        defaults: {
          class_arm_id,
          ca1,
          ca2,
          exam,
          total,
          grade,
          remark,
          entered_by: req.user.userId,
        },
        transaction: t,
      });

      if (!created) {
        result.class_arm_id = class_arm_id;
        result.ca1 = ca1;
        result.ca2 = ca2;
        result.exam = exam;
        result.total = total;
        result.grade = grade;
        result.remark = remark;
        result.entered_by = req.user.userId;
        await result.save({ transaction: t });
      }
    }

    // Automatically rank subject_position within this class_arm & term
    const allSubjectResults = await Result.findAll({
      where: { school_id, class_arm_id, subject_id, term_id },
      order: [['total', 'DESC']],
      transaction: t,
    });

    for (let i = 0; i < allSubjectResults.length; i++) {
      // Handle ties cleanly (same score gets same position)
      if (i > 0 && parseFloat(allSubjectResults[i].total) === parseFloat(allSubjectResults[i - 1].total)) {
        allSubjectResults[i].subject_position = allSubjectResults[i - 1].subject_position;
      } else {
        allSubjectResults[i].subject_position = i + 1;
      }
      await allSubjectResults[i].save({ transaction: t });
    }

    await t.commit();
    return res.status(200).json({
      message: `Scores saved and ranked for ${scores.length} student(s).`,
    });
  } catch (error) {
    await t.rollback();
    console.error('Enter Scores Error:', error);
    return res.status(500).json({ message: 'Error saving subject scores.' });
  }
};

// 2. Compile Overall Class Positions & Publish Term Results (Admin Only)
exports.publishClassResults = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const school_id = req.user.schoolId;
    const { class_arm_id, term_id, is_published = true } = req.body;

    const results = await Result.findAll({
      where: { school_id, class_arm_id, term_id },
      transaction: t,
    });

    if (results.length === 0) {
      await t.rollback();
      return res.status(404).json({ message: 'No scores entered for this class and term yet.' });
    }

    // Group scores by student_id
    const studentMap = {};
    for (const r of results) {
      if (!studentMap[r.student_id]) {
        studentMap[r.student_id] = { total: 0, count: 0 };
      }
      studentMap[r.student_id].total += parseFloat(r.total);
      studentMap[r.student_id].count += 1;
    }

    // Compute averages and sort highest to lowest
    const rankings = Object.entries(studentMap)
      .map(([student_id, data]) => ({
        student_id,
        total_score: data.total,
        average_score: parseFloat((data.total / data.count).toFixed(2)),
      }))
      .sort((a, b) => b.average_score - a.average_score);

    const totalStudents = rankings.length;

    for (let i = 0; i < rankings.length; i++) {
      const current = rankings[i];
      const position =
        i > 0 && current.average_score === rankings[i - 1].average_score
          ? rankings[i - 1].assignedPosition
          : i + 1;
      current.assignedPosition = position;

      const defaultRemark =
        current.average_score >= 70
          ? 'An outstanding performance. Keep it up!'
          : current.average_score >= 50
          ? 'A good result, room for even greater improvement.'
          : 'Needs to put in more effort next term.';

      const [summary, created] = await TermReportSummary.findOrCreate({
        where: { school_id, student_id: current.student_id, term_id },
        defaults: {
          class_arm_id,
          total_score: current.total_score,
          average_score: current.average_score,
          class_position: position,
          total_students_in_class: totalStudents,
          principal_comment: defaultRemark,
          is_published,
          published_at: is_published ? new Date() : null,
        },
        transaction: t,
      });

      if (!created) {
        summary.class_arm_id = class_arm_id;
        summary.total_score = current.total_score;
        summary.average_score = current.average_score;
        summary.class_position = position;
        summary.total_students_in_class = totalStudents;
        if (!summary.principal_comment) summary.principal_comment = defaultRemark;
        summary.is_published = is_published;
        summary.published_at = is_published ? new Date() : null;
        await summary.save({ transaction: t });
      }
    }

    await t.commit();
    return res.status(200).json({
      message: is_published
        ? `Results compiled and published for ${totalStudents} student(s).`
        : 'Results unpublished.',
      total_students: totalStudents,
    });
  } catch (error) {
    await t.rollback();
    console.error('Publish Results Error:', error);
    return res.status(500).json({ message: 'Error publishing results.' });
  }
};

// 3. E-Checking & Print-Ready Report Card Endpoint (Admin, Teacher, Student, Linked Parent)
exports.getStudentReportCard = async (req, res) => {
  try {
    const school_id = req.user.schoolId;
    const { studentId } = req.params;
    const { term_id } = req.query;

    if (!term_id) {
      return res.status(400).json({ message: 'Query parameter "term_id" is required.' });
    }

    // Role-based access verification
    if (req.user.role === 'student') {
      const studentProfile = await Student.findOne({ where: { user_id: req.user.userId, school_id } });
      if (!studentProfile || studentProfile.id !== studentId) {
        return res.status(403).json({ message: 'You can only view your own report card.' });
      }
    }

    if (req.user.role === 'parent') {
      const parent = await Parent.findOne({ where: { user_id: req.user.userId, school_id } });
      const link = parent
        ? await ParentStudent.findOne({ where: { parent_id: parent.id, student_id: studentId, school_id } })
        : null;
      if (!link) {
        return res.status(403).json({ message: 'You are not authorized to view this student.' });
      }
    }

    // Fetch Term Summary & check Publishing status
    const summary = await TermReportSummary.findOne({
      where: { school_id, student_id: studentId, term_id },
      include: [
        {
          model: ClassArm,
          attributes: ['id', 'name'],
          include: [{ model: ClassLevel, attributes: ['id', 'name'] }],
        },
        {
          model: Term,
          attributes: ['id', 'name', 'start_date', 'end_date'],
          include: [{ model: AcademicSession, attributes: ['id', 'name'] }],
        },
      ],
    });

    if (!summary) {
      return res.status(404).json({ message: 'Report card not yet compiled for this term.' });
    }

    // Block Students & Parents if Admin hasn't published yet
    if ((req.user.role === 'student' || req.user.role === 'parent') && !summary.is_published) {
      return res.status(403).json({
        message: 'Results for this term have not been published by the school yet.',
      });
    }

    // Optional: Check if student owes school fees for this term (informational flag)
    const invoice = await Invoice.findOne({
      where: { school_id, student_id: studentId, term_id },
    });

    // Fetch all subject scores
    const subjectResults = await Result.findAll({
      where: { school_id, student_id: studentId, term_id },
      include: [{ model: Subject, attributes: ['id', 'name', 'code'] }],
      order: [[Subject, 'name', 'ASC']],
    });

    // Fetch school branding & student bio
    const [school, student, attendanceRecords] = await Promise.all([
      School.findByPk(school_id, { attributes: ['name', 'email', 'phone', 'address'] }),
      Student.findByPk(studentId, {
        attributes: ['id', 'admission_number', 'middle_name', 'gender'],
        include: [{ model: User, attributes: ['first_name', 'last_name'] }],
      }),
      Attendance.findAll({ where: { school_id, student_id: studentId, term_id } }),
    ]);

    const attendanceSummary = {
      days_opened: attendanceRecords.length,
      days_present: attendanceRecords.filter((a) => a.status === 'present' || a.status === 'late').length,
      days_absent: attendanceRecords.filter((a) => a.status === 'absent').length,
    };

    return res.status(200).json({
      school,
      student,
      term: summary.Term,
      class: `${summary.ClassArm.ClassLevel.name} ${summary.ClassArm.name}`,
      summary: {
        total_score: summary.total_score,
        average_score: summary.average_score,
        class_position: summary.class_position,
        total_students_in_class: summary.total_students_in_class,
        teacher_comment: summary.teacher_comment,
        principal_comment: summary.principal_comment,
        is_published: summary.is_published,
        published_at: summary.published_at,
      },
      attendance: attendanceSummary,
      fee_status: invoice ? invoice.status : 'no_invoice',
      subjects: subjectResults,
    });
  } catch (error) {
    console.error('Get Report Card Error:', error);
    return res.status(500).json({ message: 'Error generating report card.' });
  }
};