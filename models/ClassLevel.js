const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');
const School = require('./School');

const ClassLevel = sequelize.define('ClassLevel', {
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
    type: DataTypes.STRING, // e.g., "JSS 1", "SS 2"
    allowNull: false,
  },
  category: {
    type: DataTypes.ENUM('nursery', 'primary', 'junior_secondary', 'senior_secondary'),
    defaultValue: 'junior_secondary',
  },
}, {
  tableName: 'class_levels',
  timestamps: true,
  indexes: [
    { unique: true, fields: ['school_id', 'name'] },
  ],
});

School.hasMany(ClassLevel, { foreignKey: 'school_id', onDelete: 'CASCADE' });
ClassLevel.belongsTo(School, { foreignKey: 'school_id' });

module.exports = ClassLevel;