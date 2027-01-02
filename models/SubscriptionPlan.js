const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const SubscriptionPlan = sequelize.define('SubscriptionPlan', {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  name: {
    type: DataTypes.STRING, // "Plan A", "Plan B"
    allowNull: false,
    unique: true,
  },
  // 6 Resource Quotas
  max_students: { type: DataTypes.INTEGER, allowNull: false },
  max_staff: { type: DataTypes.INTEGER, allowNull: false },
  max_sessions: { type: DataTypes.INTEGER, allowNull: false },
  max_class_levels: { type: DataTypes.INTEGER, allowNull: false },
  max_class_arms: { type: DataTypes.INTEGER, allowNull: false },
  max_subjects: { type: DataTypes.INTEGER, allowNull: false },
  max_admins: { type: DataTypes.INTEGER, allowNull: false }, // 2 for Plan A, 10 for Plan B

  // 4 Billing Cycle Prices (in NGN)
  price_1_month: { type: DataTypes.DECIMAL(12, 2), allowNull: false },
  price_3_months: { type: DataTypes.DECIMAL(12, 2), allowNull: false },
  price_6_months: { type: DataTypes.DECIMAL(12, 2), allowNull: false },
  price_12_months: { type: DataTypes.DECIMAL(12, 2), allowNull: false },

  is_active: { type: DataTypes.BOOLEAN, defaultValue: true },
}, {
  tableName: 'subscription_plans',
  timestamps: true,
});

module.exports = SubscriptionPlan;