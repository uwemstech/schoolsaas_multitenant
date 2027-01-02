const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');
const School = require('./School');
const SubscriptionPlan = require('./SubscriptionPlan');

const SchoolSubscription = sequelize.define('SchoolSubscription', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  school_id: {
    type: DataTypes.UUID,
    allowNull: false,
    unique: true,
    references: { model: School, key: 'id' },
  },
  plan_id: {
    type: DataTypes.UUID,
    allowNull: false,
    references: { model: SubscriptionPlan, key: 'id' },
  },
  billing_cycle: {
    type: DataTypes.ENUM('trial', '1_month', '3_months', '6_months', '12_months'),
    defaultValue: 'trial',
  },
  status: {
    type: DataTypes.ENUM('trialing', 'active', 'expired'),
    defaultValue: 'trialing',
  },
  starts_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  expires_at: { type: DataTypes.DATE, allowNull: false },
}, {
  tableName: 'school_subscriptions',
  timestamps: true,
});

School.hasOne(SchoolSubscription, { foreignKey: 'school_id', onDelete: 'CASCADE' });
SchoolSubscription.belongsTo(School, { foreignKey: 'school_id' });

SubscriptionPlan.hasMany(SchoolSubscription, { foreignKey: 'plan_id' });
SchoolSubscription.belongsTo(SubscriptionPlan, { foreignKey: 'plan_id' });

module.exports = SchoolSubscription;