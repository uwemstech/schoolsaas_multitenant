const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');
const School = require('./School');
const Student = require('./Student');
const Term = require('./Term');

const Invoice = sequelize.define('Invoice', {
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
  student_id: {
    type: DataTypes.UUID,
    allowNull: false,
    references: { model: Student, key: 'id' },
  },
  term_id: {
    type: DataTypes.UUID,
    allowNull: false,
    references: { model: Term, key: 'id' },
  },
  invoice_number: {
    type: DataTypes.STRING, // e.g., "INV-2026-849201"
    allowNull: false,
  },
  total_amount: {
    type: DataTypes.DECIMAL(12, 2),
    allowNull: false,
  },
  amount_paid: {
    type: DataTypes.DECIMAL(12, 2),
    defaultValue: 0.00,
  },
  balance: {
    type: DataTypes.DECIMAL(12, 2),
    allowNull: false,
  },
  status: {
    type: DataTypes.ENUM('unpaid', 'partial', 'paid'),
    defaultValue: 'unpaid',
  },
  due_date: {
    type: DataTypes.DATEONLY,
    allowNull: true,
  },
}, {
  tableName: 'invoices',
  timestamps: true,
  indexes: [
    { unique: true, fields: ['school_id', 'invoice_number'] },
    { unique: true, fields: ['school_id', 'student_id', 'term_id'] },
  ],
});

School.hasMany(Invoice, { foreignKey: 'school_id', onDelete: 'CASCADE' });
Invoice.belongsTo(School, { foreignKey: 'school_id' });

Student.hasMany(Invoice, { foreignKey: 'student_id', onDelete: 'CASCADE' });
Invoice.belongsTo(Student, { foreignKey: 'student_id' });

Term.hasMany(Invoice, { foreignKey: 'term_id', onDelete: 'CASCADE' });
Invoice.belongsTo(Term, { foreignKey: 'term_id' });

module.exports = Invoice;