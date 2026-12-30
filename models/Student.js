const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');
const School = require('./School');
const User = require('./User');

const Student = sequelize.define('Student', {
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
  user_id: {
    type: DataTypes.UUID,
    allowNull: false,
    unique: true,
    references: { model: User, key: 'id' },
  },
  admission_number: {
    type: DataTypes.STRING, // e.g., "GFA/2026/001"
    allowNull: false,
  },
  middle_name: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  gender: {
    type: DataTypes.ENUM('male', 'female'),
    allowNull: false,
  },
  date_of_birth: {
    type: DataTypes.DATEONLY,
    allowNull: true,
  },
  address: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
  guardian_name: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  guardian_phone: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  guardian_email: {
    type: DataTypes.STRING,
    allowNull: true,
    validate: { isEmail: true },
  },
  status: {
    type: DataTypes.ENUM('active', 'graduated', 'transferred', 'suspended'),
    defaultValue: 'active',
  },
}, {
  tableName: 'students',
  timestamps: true,
  indexes: [
    { unique: true, fields: ['school_id', 'admission_number'] },
  ],
});

School.hasMany(Student, { foreignKey: 'school_id', onDelete: 'CASCADE' });
Student.belongsTo(School, { foreignKey: 'school_id' });

User.hasOne(Student, { foreignKey: 'user_id', onDelete: 'CASCADE' });
Student.belongsTo(User, { foreignKey: 'user_id' });

module.exports = Student;