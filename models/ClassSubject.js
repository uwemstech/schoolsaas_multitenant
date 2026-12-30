const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');
const School = require('./School');
const ClassArm = require('./ClassArm');
const Subject = require('./Subject');
const Staff = require('./Staff');

const ClassSubject = sequelize.define('ClassSubject', {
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
  teacher_id: {
    type: DataTypes.UUID,
    allowNull: true,
    references: { model: Staff, key: 'id' },
  },
}, {
  tableName: 'class_subjects',
  timestamps: true,
  indexes: [
    { unique: true, fields: ['school_id', 'class_arm_id', 'subject_id'] },
  ],
});

School.hasMany(ClassSubject, { foreignKey: 'school_id', onDelete: 'CASCADE' });
ClassSubject.belongsTo(School, { foreignKey: 'school_id' });

ClassArm.hasMany(ClassSubject, { foreignKey: 'class_arm_id', onDelete: 'CASCADE' });
ClassSubject.belongsTo(ClassArm, { foreignKey: 'class_arm_id' });

Subject.hasMany(ClassSubject, { foreignKey: 'subject_id', onDelete: 'CASCADE' });
ClassSubject.belongsTo(Subject, { foreignKey: 'subject_id' });

Staff.hasMany(ClassSubject, { foreignKey: 'teacher_id', onDelete: 'SET NULL' });
ClassSubject.belongsTo(Staff, { as: 'SubjectTeacher', foreignKey: 'teacher_id' });

module.exports = ClassSubject;