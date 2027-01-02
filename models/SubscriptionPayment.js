const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');
const School = require('./School');
const SubscriptionPlan = require('./SubscriptionPlan');

const SubscriptionPayment = sequelize.define('SubscriptionPayment', {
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
  plan_id: {
    type: DataTypes.UUID,
    allowNull: false,
    references: { model: SubscriptionPlan, key: 'id' },
  },
  billing_cycle: {
    type: DataTypes.ENUM('1_month', '3_months', '6_months', '12_months'),
    allowNull: false,
  },
  amount: {
    type: DataTypes.DECIMAL(12, 2),
    allowNull: false,
  },
  payment_method: {
    type: DataTypes.ENUM('paystack', 'flutterwave', 'bank_transfer'),
    allowNull: false,
  },
  reference: {
    type: DataTypes.STRING, // Gateway ref or Bank Session ID
    allowNull: false,
    unique: true,
  },
  receipt_number: {
    type: DataTypes.STRING, // e.g., "SUB-2027-481920"
    allowNull: false,
    unique: true,
  },
  proof_url: {
    type: DataTypes.STRING, // Link to uploaded transfer screenshot/teller (for bank_transfer)
    allowNull: true,
  },
  status: {
    type: DataTypes.ENUM('pending_review', 'verified', 'rejected'),
    defaultValue: 'verified',
  },
  verified_at: {
    type: DataTypes.DATE,
    allowNull: true,
  },
}, {
  tableName: 'subscription_payments',
  timestamps: true,
});

School.hasMany(SubscriptionPayment, { foreignKey: 'school_id', onDelete: 'CASCADE' });
SubscriptionPayment.belongsTo(School, { foreignKey: 'school_id' });
SubscriptionPayment.belongsTo(SubscriptionPlan, { foreignKey: 'plan_id' });

module.exports = SubscriptionPayment;