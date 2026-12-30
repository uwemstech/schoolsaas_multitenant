const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');
const School = require('./School');
const User = require('./User');

const Parent = sequelize.define('Parent', {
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
  phone: {
    type: DataTypes.STRING,
    allowNull: false,
  },
  occupation: {
    type: DataTypes.STRING,
    allowNull: true,
  },
  address: {
    type: DataTypes.TEXT,
    allowNull: true,
  },
}, {
  tableName: 'parents',
  timestamps: true,
});

School.hasMany(Parent, { foreignKey: 'school_id', onDelete: 'CASCADE' });
Parent.belongsTo(School, { foreignKey: 'school_id' });

User.hasOne(Parent, { foreignKey: 'user_id', onDelete: 'CASCADE' });
Parent.belongsTo(User, { foreignKey: 'user_id' });

module.exports = Parent;