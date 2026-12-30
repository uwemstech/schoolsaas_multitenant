const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');
const School = require('./School');
const Student = require('./Student');
const ClassArm = require('./ClassArm');
const Subject = require('./Subject');
const Term = require('./Term');
const User = require('./User');

const Result = sequelize.define('Result', {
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
  subject_id: {
    type: DataTypes.UUID,
    allowNull: false,
    references: { model: Subject, key: 'id' },
  },
  term_id: {
    type: DataTypes.UUID,
    allowNull: false,
    references: { model: Term, key: 'id' },
  },
  ca1: {
    type: DataTypes.DECIMAL(5, 2), // Max 20
    defaultValue: 0,
  },
  ca2: {
    type: DataTypes.DECIMAL(5, 2), // Max 20
    defaultValue: 0,
  },
  exam: {
    type: DataTypes.DECIMAL(5, 2), // Max 60
    defaultValue: 0,
  },
  total: {
    type: DataTypes.DECIMAL(5, 2), // Max 100
    defaultValue: 0,
  },
  grade: {
    type: DataTypes.STRING(5), // e.g., "A1", "B2", "C4", "F9"
    allowNull: true,
  },
  remark: {
    type: DataTypes.STRING, // e.g., "Excellent", "Very Good", "Credit", "Fail"
    allowNull: true,
  },
  subject_position: {
    type: DataTypes.INTEGER, // e.g., 1, 2, 3 in this subject
    allowNull: true,
  },
  entered_by: {
    type: DataTypes.UUID,
    allowNull: true,
    references: { model: User, key: 'id' },
  },
}, {
  tableName: 'results',
  timestamps: true,
  indexes: [
    { unique: true, fields: ['school_id', 'student_id', 'subject_id', 'term_id'] },
  ],
});

School.hasMany(Result, { foreignKey: 'school_id', onDelete: 'CASCADE' });
Result.belongsTo(School, { foreignKey: 'school_id' });

Student.hasMany(Result, { foreignKey: 'student_id', onDelete: 'CASCADE' });
Result.belongsTo(Student, { foreignKey: 'student_id' });

ClassArm.hasMany(Result, { foreignKey: 'class_arm_id', onDelete: 'CASCADE' });
Result.belongsTo(ClassArm, { foreignKey: 'class_arm_id' });

Subject.hasMany(Result, { foreignKey: 'subject_id', onDelete: 'CASCADE' });
Result.belongsTo(Subject, { foreignKey: 'subject_id' });

Term.hasMany(Result, { foreignKey: 'term_id', onDelete: 'CASCADE' });
Result.belongsTo(Term, { foreignKey: 'term_id' });

module.exports = Result;