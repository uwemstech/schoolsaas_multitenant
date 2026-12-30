const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');
const School = require('./School');

const AcademicSession = sequelize.define('AcademicSession', {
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
  name: {
    type: DataTypes.STRING, // e.g., "2026/2027"
    allowNull: false,
  },
  is_current: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
  },
}, {
  tableName: 'academic_sessions',
  timestamps: true,
  indexes: [
    // Prevent duplicate session names within the SAME school
    { unique: true, fields: ['school_id', 'name'] },
  ],
});

School.hasMany(AcademicSession, { foreignKey: 'school_id', onDelete: 'CASCADE' });
AcademicSession.belongsTo(School, { foreignKey: 'school_id' });

module.exports = AcademicSession;