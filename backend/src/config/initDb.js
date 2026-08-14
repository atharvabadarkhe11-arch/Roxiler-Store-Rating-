const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
require('dotenv').config();

async function init() {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    port: Number(process.env.DB_PORT) || 3306,
  });

  const dbName = process.env.DB_NAME || 'store_rating';

  await connection.query(`CREATE DATABASE IF NOT EXISTS \`${dbName}\``);
  await connection.query(`USE \`${dbName}\``);

  await connection.query(`
    CREATE TABLE IF NOT EXISTS users (
      id VARCHAR(36) PRIMARY KEY,
      name VARCHAR(60) NOT NULL,
      email VARCHAR(255) NOT NULL UNIQUE,
      password VARCHAR(255) NOT NULL,
      address VARCHAR(400) NOT NULL,
      role ENUM('ADMIN', 'USER', 'STORE_OWNER') NOT NULL DEFAULT 'USER',
      createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
      updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      INDEX idx_name (name),
      INDEX idx_email (email),
      INDEX idx_address (address),
      INDEX idx_role (role)
    )
  `);

  await connection.query(`
    CREATE TABLE IF NOT EXISTS stores (
      id VARCHAR(36) PRIMARY KEY,
      name VARCHAR(60) NOT NULL,
      email VARCHAR(255) NOT NULL UNIQUE,
      address VARCHAR(400) NOT NULL,
      ownerId VARCHAR(36) NOT NULL UNIQUE,
      createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
      updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      FOREIGN KEY (ownerId) REFERENCES users(id) ON DELETE CASCADE,
      INDEX idx_name (name),
      INDEX idx_email (email),
      INDEX idx_address (address)
    )
  `);

  await connection.query(`
    CREATE TABLE IF NOT EXISTS ratings (
      id VARCHAR(36) PRIMARY KEY,
      value INT NOT NULL CHECK (value >= 1 AND value <= 5),
      userId VARCHAR(36) NOT NULL,
      storeId VARCHAR(36) NOT NULL,
      createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
      updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      UNIQUE KEY unique_user_store (userId, storeId),
      FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (storeId) REFERENCES stores(id) ON DELETE CASCADE,
      INDEX idx_store (storeId),
      INDEX idx_user (userId)
    )
  `);

  // Seed admin
  const [existing] = await connection.query(
    'SELECT id FROM users WHERE email = ?',
    ['admin@store.com']
  );

  if (existing.length === 0) {
    const hashed = await bcrypt.hash('Admin@123', 12);
    await connection.query(
      `INSERT INTO users (id, name, email, password, address, role)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        uuidv4(),
        'System Administrator User',
        'admin@store.com',
        hashed,
        '123 Admin Street, Admin City, Admin Country - 100001',
        'ADMIN',
      ]
    );
    console.log('Admin created: admin@store.com / Admin@123');
  } else {
    console.log('Admin already exists');
  }

  console.log('Database initialized successfully!');
  await connection.end();
}

init().catch((err) => {
  console.error('Init failed:', err.message);
  process.exit(1);
});
