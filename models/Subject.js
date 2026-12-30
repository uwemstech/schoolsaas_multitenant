const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');
const School = require('./School');

const Subject = sequelize.define('Subject', {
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
    type: DataTypes.STRING, // e.g., "Mathematics"
    allowNull: false,
  },
  code: {
    type: DataTypes.STRING, // e.g., "MTH101" (optional)
    allowNull: true,
  },
  category: {
    type: DataTypes.ENUM('general', 'science', 'arts', 'commercial', 'vocational'),
    defaultValue: 'general',
  },
}, {
  tableName: 'subjects',
  timestamps: true,
  indexes: [
    { unique: true, fields: ['school_id', 'name'] },
  ],
});

School.hasMany(Subject, { foreignKey: 'school_id', onDelete: 'CASCADE' });
Subject.belongsTo(School, { foreignKey: 'school_id' });

module.exports = Subject;