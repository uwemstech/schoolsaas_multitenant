const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');
const School = require('./School');
const ClassLevel = require('./ClassLevel');
const Term = require('./Term');

const FeeStructure = sequelize.define('FeeStructure', {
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
  class_level_id: {
    type: DataTypes.UUID,
    allowNull: false,
    references: { model: ClassLevel, key: 'id' },
  },
  term_id: {
    type: DataTypes.UUID,
    allowNull: false,
    references: { model: Term, key: 'id' },
  },
  name: {
    type: DataTypes.STRING, // e.g., "Tuition Fee", "PTA Levy", "Lab Fee"
    allowNull: false,
  },
  amount: {
    type: DataTypes.DECIMAL(12, 2),
    allowNull: false,
  },
}, {
  tableName: 'fee_structures',
  timestamps: true,
});

School.hasMany(FeeStructure, { foreignKey: 'school_id', onDelete: 'CASCADE' });
FeeStructure.belongsTo(School, { foreignKey: 'school_id' });
FeeStructure.belongsTo(ClassLevel, { foreignKey: 'class_level_id' });
FeeStructure.belongsTo(Term, { foreignKey: 'term_id' });

module.exports = FeeStructure;