const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

// A trip recorded by an Abasare (VIP Cars) driver from the mobile app.
const AbasareTrip = sequelize.define('AbasareTrip', {
  id: { type: DataTypes.BIGINT, primaryKey: true, autoIncrement: true },
  worker_id: { type: DataTypes.BIGINT, allowNull: false },
  company_id: { type: DataTypes.BIGINT, allowNull: true }, // Bar at the time of the trip
  plate_number: { type: DataTypes.STRING(20), allowNull: false },
  plate_photo: { type: DataTypes.STRING(500), allowNull: true },
  client_phone: { type: DataTypes.STRING(20), allowNull: false },
  client_otp: { type: DataTypes.STRING(10), allowNull: false }, // code sent to the client by SMS
  status: { type: DataTypes.STRING(20), allowNull: false, defaultValue: 'active' }, // active | finished
  started_at: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
  finished_at: { type: DataTypes.DATE, allowNull: true },
  start_lat: { type: DataTypes.DECIMAL(10, 7), allowNull: true },
  start_lng: { type: DataTypes.DECIMAL(10, 7), allowNull: true },
  end_lat: { type: DataTypes.DECIMAL(10, 7), allowNull: true },
  end_lng: { type: DataTypes.DECIMAL(10, 7), allowNull: true }
}, {
  tableName: 'abasare_trips',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at'
});

module.exports = AbasareTrip;
