const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');
const School = require('./School');
const Invoice = require('./Invoice');
const User = require('./User');

const Payment = sequelize.define('Payment', {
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
  invoice_id: {
    type: DataTypes.UUID,
    allowNull: false,
    references: { model: Invoice, key: 'id' },
  },
  receipt_number: {
    type: DataTypes.STRING, // e.g., "RCT-2026-392014"
    allowNull: false,
  },
  amount: {
    type: DataTypes.DECIMAL(12, 2),
    allowNull: false,
  },
  payment_method: {
    type: DataTypes.ENUM('bank_transfer', 'cash', 'pos', 'paystack', 'flutterwave'),
    defaultValue: 'bank_transfer',
  },
  reference: {
    type: DataTypes.STRING, // Bank teller / gateway transaction ref
    allowNull: true,
  },
  recorded_by: {
    type: DataTypes.UUID,
    allowNull: true,
    references: { model: User, key: 'id' },
  },
  payment_date: {
    type: DataTypes.DATE,
    defaultValue: DataTypes.NOW,
  },
}, {
  tableName: 'payments',
  timestamps: true,
  indexes: [
    { unique: true, fields: ['school_id', 'receipt_number'] },
  ],
});

Invoice.hasMany(Payment, { foreignKey: 'invoice_id', onDelete: 'CASCADE' });
Payment.belongsTo(Invoice, { foreignKey: 'invoice_id' });
Payment.belongsTo(User, { as: 'RecordedBy', foreignKey: 'recorded_by' });

module.exports = Payment;