const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/db');

const FileBlob = sequelize.define(
  'FileBlob',
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    filename: {
      type: DataTypes.STRING,
      allowNull: false
    },
    originalName: {
      type: DataTypes.STRING,
      allowNull: false
    },
    mimeType: {
      type: DataTypes.STRING,
      allowNull: false,
      defaultValue: 'application/octet-stream'
    },
    data: {
      type: DataTypes.BLOB, // В PostgreSQL соответствует типу BYTEA
      allowNull: false
    }
  },
  {
    tableName: 'FileBlobs',
    timestamps: true
  }
);

module.exports = FileBlob;