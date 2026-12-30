const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');
const School = require('./School');
const Student = require('./Student');
const ClassArm = require('./ClassArm');
const Term = require('./Term');

const TermReportSummary = sequelize.define('TermReportSummary', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  school_id: {
    type: DataTypes.UUID,
    allowNull: false,
    references: { model: School, key: 'id' },
  },
  student_id: {
    type: DataTypes.UUID,
    allowNull: false,
    references: { model: Student, key: 'id' },
  },
  class_arm_id: {
    type: DataTypes.UUID,
    allowNull: false,
    references: { model: ClassArm, key: 'id' },
  },
  term_id: {
    type: DataTypes.UUID,
    allowNull: false,
    references: { model: Term, key: 'id' },
  },
  total_score: {
    type: DataTypes.DECIMAL(7, 2),
    defaultValue: 0,
  },
  average_score: {
    type: DataTypes.DECIMAL(5, 2),
    defaultValue: 0,
  },
  class_position: {
    type: DataTypes.INTEGER,
    allowNull: true,
  },
  total_students_in_class: {
    type: DataTypes.INTEGER,
    allowNull: true,
  },
  teacher_comment: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  principal_comment: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  is_published: {
    type: DataTypes.BOOLEAN,
    defaultValue: false, // Students/Parents can only e-check/print when true!
  },
  published_at: {
    type: DataTypes.DATE,
    allowNull: true,
  },
}, {
  tableName: 'term_report_summaries',
  timestamps: true,
  indexes: [
    { unique: true, fields: ['school_id', 'student_id', 'term_id'] },
  ],
});

Student.hasMany(TermReportSummary, { foreignKey: 'student_id', onDelete: 'CASCADE' });
TermReportSummary.belongsTo(Student, { foreignKey: 'student_id' });
TermReportSummary.belongsTo(ClassArm, { foreignKey: 'class_arm_id' });
TermReportSummary.belongsTo(Term, { foreignKey: 'term_id' });

module.exports = TermReportSummary;