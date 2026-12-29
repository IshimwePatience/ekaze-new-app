// Permanently deletes a user and everything that depends on them, in ONE database
// transaction: either the whole account is gone, or nothing changes and the real
// error is reported. (The old delete ran ~20 separate statements that each ignored
// errors, so a single blocked statement left the user in the database while the
// API still answered "deleted".)
//
// Dependencies are read from the live database's foreign keys, so the delete order
// is always correct for the actual schema on the server:
//   - a NOT NULL reference to a deleted row  -> that referencing row is deleted too
//   - a nullable reference                   -> it is set to NULL (row is kept)
const sequelize = require('../config/database');

const qi = (name) => `"${String(name).replace(/"/g, '""')}"`;

// Tables that hold a user's own data by a user column, even without a foreign key.
const USER_OWNED = [
  ['workers', 'user_id'],
  ['employers', 'user_id'],
  ['companies', 'user_id'],
  ['admins', 'user_id'],
  ['supervisors', 'user_id'],
  ['police', 'user_id'],
  ['sessions', 'user_id'],
  ['notifications', 'user_id'],
  ['audit_logs', 'user_id'],
  ['transactions', 'user_id'],
  ['chat_messages', 'sender_id'],
  ['chat_conversations', 'user_id']
];

const loadSchema = async (transaction) => {
  const [cols] = await sequelize.query(
    `SELECT table_name, column_name, is_nullable FROM information_schema.columns WHERE table_schema = 'public'`,
    { transaction }
  );
  const columns = new Map(); // table -> Map(column -> nullable)
  cols.forEach((c) => {
    if (!columns.has(c.table_name)) columns.set(c.table_name, new Map());
    columns.get(c.table_name).set(c.column_name, c.is_nullable === 'YES');
  });

  const [fks] = await sequelize.query(
    `SELECT con.conrelid::regclass::text AS ref_table,
            att.attname                  AS ref_column,
            con.confrelid::regclass::text AS target_table
       FROM pg_constraint con
       JOIN pg_attribute att ON att.attrelid = con.conrelid AND att.attnum = con.conkey[1]
      WHERE con.contype = 'f'
        AND array_length(con.conkey, 1) = 1
        AND con.connamespace = 'public'::regnamespace`,
    { transaction }
  );
  const strip = (t) => String(t).replace(/^public\./, '').replace(/^"|"$/g, '');
  const referencing = new Map(); // target table -> [{ table, column }]
  fks.forEach((fk) => {
    const target = strip(fk.target_table);
    if (!referencing.has(target)) referencing.set(target, []);
    referencing.get(target).push({ table: strip(fk.ref_table), column: fk.ref_column });
  });
  return { columns, referencing };
};

const deleteRows = async (table, ids, ctx, depth = 0) => {
  if (!ids.length) return;
  if (depth > 8) throw new Error(`Delete chain too deep at table "${table}"`);
  const { columns, referencing, transaction, counts } = ctx;

  for (const ref of referencing.get(table) || []) {
    const nullable = columns.get(ref.table)?.get(ref.column);
    if (ref.table === table && nullable) {
      // self reference (e.g. users.approved_by): just unlink
      await sequelize.query(`UPDATE ${qi(ref.table)} SET ${qi(ref.column)} = NULL WHERE ${qi(ref.column)} IN (:ids)`,
        { replacements: { ids }, transaction });
      continue;
    }
    if (nullable) {
      await sequelize.query(`UPDATE ${qi(ref.table)} SET ${qi(ref.column)} = NULL WHERE ${qi(ref.column)} IN (:ids)`,
        { replacements: { ids }, transaction });
    } else if (columns.get(ref.table)?.has('id')) {
      const [rows] = await sequelize.query(`SELECT id FROM ${qi(ref.table)} WHERE ${qi(ref.column)} IN (:ids)`,
        { replacements: { ids }, transaction });
      await deleteRows(ref.table, rows.map((r) => r.id).filter((id) => !(ref.table === table && ids.includes(id))), ctx, depth + 1);
    } else {
      const [, meta] = await sequelize.query(`DELETE FROM ${qi(ref.table)} WHERE ${qi(ref.column)} IN (:ids)`,
        { replacements: { ids }, transaction });
      counts[ref.table] = (counts[ref.table] || 0) + (meta?.rowCount || 0);
    }
  }

  const [, meta] = await sequelize.query(`DELETE FROM ${qi(table)} WHERE id IN (:ids)`,
    { replacements: { ids }, transaction });
  counts[table] = (counts[table] || 0) + (meta?.rowCount || 0);
};

/**
 * Permanently deletes user `userId` and all dependent data in one transaction.
 * Throws (and changes nothing) if anything fails. Returns { deleted: { table: rowCount } }.
 */
const purgeUser = async (userId, { transaction: outer } = {}) => {
  const uid = Number(userId);
  if (!Number.isInteger(uid) || uid <= 0) throw new Error('Invalid user id');

  const run = async (transaction) => {
    const schema = await loadSchema(transaction);
    const ctx = { ...schema, transaction, counts: {} };

    for (const [table, column] of USER_OWNED) {
      if (!schema.columns.get(table)?.has(column) || !schema.columns.get(table)?.has('id')) continue;
      const [rows] = await sequelize.query(`SELECT id FROM ${qi(table)} WHERE ${qi(column)} = :uid`,
        { replacements: { uid }, transaction });
      await deleteRows(table, rows.map((r) => r.id), ctx);
    }
    await deleteRows('users', [uid], ctx);

    if (!ctx.counts.users) throw new Error('User row was not deleted');
    return { deleted: ctx.counts };
  };

  return outer ? run(outer) : sequelize.transaction((t) => run(t));
};

/**
 * Users that were soft-deleted (deleted_at set) are hidden everywhere but still hold
 * their phone / email / National ID / passport in the unique indexes, which blocks
 * registering that person again. This permanently removes such hidden users that
 * match any of the given values. Active users are never touched.
 */
const purgeSoftDeletedMatches = async ({ phone, email, national_id, passport_number } = {}) => {
  const { Op } = require('sequelize');
  const { User } = require('../models');
  const or = [];
  if (phone && String(phone).trim()) or.push({ phone: String(phone).trim() });
  if (email && String(email).trim()) or.push({ email: String(email).trim() });
  if (national_id && String(national_id).trim()) or.push({ national_id: String(national_id).trim() });
  if (passport_number && String(passport_number).trim()) or.push({ passport_number: String(passport_number).trim() });
  if (!or.length) return 0;

  const hidden = await User.findAll({
    where: { [Op.or]: or, deleted_at: { [Op.ne]: null } },
    paranoid: false,
    attributes: ['id']
  });
  for (const u of hidden) await purgeUser(u.id);
  return hidden.length;
};

module.exports = { purgeUser, purgeSoftDeletedMatches };
