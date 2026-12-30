const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');
const School = require('./School');
const Student = require('./Student');
const ClassArm = require('./ClassArm');
const AcademicSession = require('./AcademicSession');

const StudentEnrollment = sequelize.define('StudentEnrollment', {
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
  session_id: {
    type: DataTypes.UUID,
    allowNull: false,
    references: { model: AcademicSession, key: 'id' },
  },
  status: {
    type: DataTypes.ENUM('active', 'promoted', 'repeated', 'withdrawn'),
    defaultValue: 'active',
  },
}, {
  tableName: 'student_enrollments',
  timestamps: true,
  indexes: [
    { unique: true, fields: ['school_id', 'student_id', 'session_id'] },
  ],
});

School.hasMany(StudentEnrollment, { foreignKey: 'school_id', onDelete: 'CASCADE' });
StudentEnrollment.belongsTo(School, { foreignKey: 'school_id' });

Student.hasMany(StudentEnrollment, { foreignKey: 'student_id', onDelete: 'CASCADE' });
StudentEnrollment.belongsTo(Student, { foreignKey: 'student_id' });

ClassArm.hasMany(StudentEnrollment, { foreignKey: 'class_arm_id', onDelete: 'CASCADE' });
StudentEnrollment.belongsTo(ClassArm, { foreignKey: 'class_arm_id' });

AcademicSession.hasMany(StudentEnrollment, { foreignKey: 'session_id', onDelete: 'CASCADE' });
StudentEnrollment.belongsTo(AcademicSession, { foreignKey: 'session_id' });

module.exports = StudentEnrollment;