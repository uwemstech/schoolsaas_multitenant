const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');
const School = require('./School');
const User = require('./User');

const Staff = sequelize.define('Staff', {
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
  staff_number: {
    type: DataTypes.STRING, // e.g., "STF/2026/001"
    allowNull: false,
  },
  phone: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  gender: {
    type: DataTypes.ENUM('male', 'female'),
    allowNull: true,
  },
  designation: {
    type: DataTypes.STRING, // e.g., "Subject Teacher", "Class Teacher", "Bursar"
    defaultValue: 'Teacher',
  },
  qualification: {
    type: DataTypes.STRING, // e.g., "B.Sc (Ed) Mathematics"
    allowNull: true,
  },
  date_joined: {
    type: DataTypes.DATEONLY,
    allowNull: true,
  },
  status: {
    type: DataTypes.ENUM('active', 'inactive', 'suspended'),
    defaultValue: 'active',
  },
}, {
  tableName: 'staff',
  timestamps: true,
  indexes: [
    { unique: true, fields: ['school_id', 'staff_number'] },
  ],
});

School.hasMany(Staff, { foreignKey: 'school_id', onDelete: 'CASCADE' });
Staff.belongsTo(School, { foreignKey: 'school_id' });

User.hasOne(Staff, { foreignKey: 'user_id', onDelete: 'CASCADE' });
Staff.belongsTo(User, { foreignKey: 'user_id' });

module.exports = Staff;