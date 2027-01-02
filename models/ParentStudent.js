const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');
const School = require('./School');
const Parent = require('./Parents');
const Student = require('./Student');

const ParentStudent = sequelize.define('ParentStudent', {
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
  parent_id: {
    type: DataTypes.UUID,
    allowNull: false,
    references: { model: Parent, key: 'id' },
  },
  student_id: {
    type: DataTypes.UUID,
    allowNull: false,
    references: { model: Student, key: 'id' },
  },
  relationship: {
    type: DataTypes.ENUM('father', 'mother', 'guardian'),
    defaultValue: 'guardian',
  },
}, {
  tableName: 'parent_students',
  timestamps: true,
  indexes: [
    { unique: true, fields: ['school_id', 'parent_id', 'student_id'] },
  ],
});

Parent.belongsToMany(Student, { through: ParentStudent, foreignKey: 'parent_id', otherKey: 'student_id' });
Student.belongsToMany(Parent, { through: ParentStudent, foreignKey: 'student_id', otherKey: 'parent_id' });

module.exports = ParentStudent;