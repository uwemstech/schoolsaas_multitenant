const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');
const School = require('./School');
const ClassLevel = require('./ClassLevel');
const Staff = require('./Staff');

const ClassArm = sequelize.define('ClassArm', {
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
  class_level_id: {
    type: DataTypes.UUID,
    allowNull: false,
    references: { model: ClassLevel, key: 'id' },
  },
  name: {
    type: DataTypes.STRING, // e.g., "A", "B", "Science", "Commercial"
    allowNull: false,
  },
  class_teacher_id: {
    type: DataTypes.UUID,
    allowNull: true,
    references: { model: Staff, key: 'id' },
  },
}, {
  tableName: 'class_arms',
  timestamps: true,
  indexes: [
    { unique: true, fields: ['school_id', 'class_level_id', 'name'] },
  ],
});

School.hasMany(ClassArm, { foreignKey: 'school_id', onDelete: 'CASCADE' });
ClassArm.belongsTo(School, { foreignKey: 'school_id' });

ClassLevel.hasMany(ClassArm, { foreignKey: 'class_level_id', onDelete: 'CASCADE' });
ClassArm.belongsTo(ClassLevel, { foreignKey: 'class_level_id' });

Staff.hasMany(ClassArm, { foreignKey: 'class_teacher_id', onDelete: 'SET NULL' });
ClassArm.belongsTo(Staff, { as: 'ClassTeacher', foreignKey: 'class_teacher_id' });

module.exports = ClassArm;