const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');
const School = require('./School');
const AcademicSession = require('./AcademicSession');

const Term = sequelize.define('Term', {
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
  session_id: {
    type: DataTypes.UUID,
    allowNull: false,
    references: { model: AcademicSession, key: 'id' },
  },
  name: {
    type: DataTypes.STRING, // e.g., "First Term", "Second Term", "Third Term"
    allowNull: false,
  },
  start_date: {
    type: DataTypes.DATEONLY,
    allowNull: true,
  },
  end_date: {
    type: DataTypes.DATEONLY,
    allowNull: true,
  },
  is_current: {
    type: DataTypes.BOOLEAN,
    defaultValue: false,
  },
}, {
  tableName: 'terms',
  timestamps: true,
  indexes: [
    { unique: true, fields: ['school_id', 'session_id', 'name'] },
  ],
});

School.hasMany(Term, { foreignKey: 'school_id', onDelete: 'CASCADE' });
Term.belongsTo(School, { foreignKey: 'school_id' });

AcademicSession.hasMany(Term, { foreignKey: 'session_id', onDelete: 'CASCADE' });
Term.belongsTo(AcademicSession, { foreignKey: 'session_id' });

module.exports = Term;