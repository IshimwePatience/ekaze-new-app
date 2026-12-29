const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

// History of an Abasare (VIP) driver's work status: block, unblock, transfer.
const DriverStatusLog = sequelize.define('DriverStatusLog', {
  id: { type: DataTypes.BIGINT, primaryKey: true, autoIncrement: true },
  worker_id: { type: DataTypes.BIGINT, allowNull: false },
  action: { type: DataTypes.STRING(20), allowNull: false }, // block | unblock | transfer | expired
  by_user_id: { type: DataTypes.BIGINT, allowNull: true },
  by_role: { type: DataTypes.STRING(20), allowNull: true }, // police | company | admin
  reason: { type: DataTypes.TEXT, allowNull: true },
  blocked_until: { type: DataTypes.DATE, allowNull: true },
  from_company_id: { type: DataTypes.BIGINT, allowNull: true },
  to_company_id: { type: DataTypes.BIGINT, allowNull: true }
}, {
  tableName: 'driver_status_logs',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: false
});

module.exports = DriverStatusLog;
