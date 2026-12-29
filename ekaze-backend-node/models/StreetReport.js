const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

// Quick report of a car on the street by a police officer (plate typed or photographed).
const StreetReport = sequelize.define('StreetReport', {
  id: { type: DataTypes.BIGINT, primaryKey: true, autoIncrement: true },
  by_user_id: { type: DataTypes.BIGINT, allowNull: true },
  plate_number: { type: DataTypes.STRING(20), allowNull: true },
  photo: { type: DataTypes.STRING(500), allowNull: true },
  note: { type: DataTypes.TEXT, allowNull: true },
  location: { type: DataTypes.STRING(255), allowNull: true },
  lat: { type: DataTypes.DECIMAL(10, 7), allowNull: true },
  lng: { type: DataTypes.DECIMAL(10, 7), allowNull: true },
  worker_id: { type: DataTypes.BIGINT, allowNull: true } // Abasare driver matched by plate, if any
}, {
  tableName: 'street_reports',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: false
});

module.exports = StreetReport;
