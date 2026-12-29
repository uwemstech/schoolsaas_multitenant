const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');
const School = require('./School');

const User = sequelize.define('User', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  school_id: {
    type: DataTypes.UUID,
    allowNull: false,
    references: {
      model: School,
      key: 'id',
    },
  },
  first_name: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  last_name: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  email: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true,
    validate: { isEmail: true },
  },
  password_hash: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  role: {
    type: DataTypes.ENUM('school_admin', 'teacher', 'student', 'parent'),
    defaultValue: 'school_admin',
    allowNull: false,
  },
}, {
  tableName: 'users',
  timestamps: true,
});

// Associations
School.hasMany(User, { foreignKey: 'school_id', onDelete: 'CASCADE' });
User.belongsTo(School, { foreignKey: 'school_id' });

module.exports = User;