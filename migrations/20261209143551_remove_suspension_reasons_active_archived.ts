import { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  await knex.schema.table('psychologists', (table) => {
    table.dropColumn('active');
    table.dropColumn('archived');
    table.renameColumn('inactiveUntil', 'invisibleUntil');
  });

  await knex.schema.dropTable('suspension_reasons');
  await knex.schema.dropTable('inactive_token');
}

export async function down(): Promise<void> {}
