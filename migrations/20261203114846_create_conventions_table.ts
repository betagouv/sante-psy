import { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  await knex.raw(`
    CREATE TYPE termination_reason AS ENUM ('by_psy', 'by_univ', 'suspension', 'radiation')
  `);

  await knex.schema.createTable('conventions', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));

    table
      .uuid('previous_convention_id')
      .nullable()
      .references('id')
      .inTable('conventions')
      .onDelete('SET NULL');

    table.string('name').nullable();

    table
      .uuid('psychologist_id')
      .notNullable()
      .references('dossierNumber')
      .inTable('psychologists')
      .onDelete('RESTRICT');

    table
      .uuid('university_id')
      .notNullable()
      .references('id')
      .inTable('universities')
      .onDelete('RESTRICT');

    table.date('start_date').notNullable();
    table.date('end_date').notNullable();
    table.date('initial_end_date').notNullable();

    table.specificType('termination_reason', 'termination_reason').nullable();

    table.text('comment').nullable();

    table.timestamps(true, true);
  });

  await knex.raw(`
    CREATE OR REPLACE FUNCTION check_convention_overlap()
    RETURNS TRIGGER AS $$
    BEGIN
      IF NEW.end_date < NEW.start_date THEN
        RAISE EXCEPTION 'end_date must be greater than or equal to start_date';
      END IF;
      IF EXISTS (
        SELECT 1 FROM conventions
        WHERE psychologist_id = NEW.psychologist_id
          AND id != NEW.id
          AND daterange(start_date, end_date, '[]') && daterange(NEW.start_date, NEW.end_date, '[]')
      ) THEN
        RAISE EXCEPTION 'Convention dates overlap with an existing convention for this psychologist';
      END IF;
      RETURN NEW;
    END;
    $$ LANGUAGE plpgsql;
  `);

  await knex.raw(`
    CREATE TRIGGER trg_check_convention_overlap
    BEFORE INSERT OR UPDATE ON conventions
    FOR EACH ROW EXECUTE FUNCTION check_convention_overlap();
  `);
}

export async function down(knex: Knex): Promise<void> {
  await knex.raw(
    'DROP TRIGGER IF EXISTS trg_check_convention_overlap ON conventions',
  );
  await knex.raw('DROP FUNCTION IF EXISTS check_convention_overlap');
  await knex.schema.dropTableIfExists('conventions');
  await knex.raw('DROP TYPE IF EXISTS termination_reason');
}
