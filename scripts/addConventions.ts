/* eslint-disable no-await-in-loop */
/* eslint-disable no-continue */
/* eslint-disable no-restricted-syntax */
import fs from 'fs';
import { replaceAllConventions } from '../db/conventions';

type ConventionRow = {
  psyId: string;
  univId: string;
  startDate: string;
  endDate: string;
  conventionName: string;
};

const isValidRow = (r: ConventionRow): boolean =>
  Boolean(
    r &&
    r.psyId &&
    r.univId &&
    r.startDate &&
    r.endDate &&
    r.conventionName &&
    !Number.isNaN(Date.parse(r.startDate)) &&
    !Number.isNaN(Date.parse(r.endDate)) &&
    new Date(r.startDate) <= new Date(r.endDate),
  );

const replaceConventions = async (filePath: string): Promise<void> => {
  console.log('++ Script - Replacing ALL conventions from file: ', filePath);

  try {
    const fileContent = fs.readFileSync(filePath, 'utf8');
    const rows: ConventionRow[] = JSON.parse(fileContent);

    // Guard: never wipe the table because of an empty or malformed file
    if (!Array.isArray(rows) || rows.length === 0) {
      console.log('No rows found in JSON! Nothing was deleted.');
      process.exit(1);
    }

    console.log(`++ Script - Found ${rows.length} row(s) to process`);

    const invalidRows = rows.filter((r) => !isValidRow(r));
    if (invalidRows.length > 0) {
      console.log(
        `${invalidRows.length} invalid row(s) (missing field, bad date, ` +
          'or endDate before startDate). Nothing was deleted.',
        invalidRows,
      );
      process.exit(1);
    }

    const { deletedCount, createdCount } = await replaceAllConventions(
      rows.map((row) => ({
        psychologistId: row.psyId,
        universityId: row.univId,
        startDate: new Date(row.startDate),
        endDate: new Date(row.endDate),
        name: row.conventionName,
      })),
    );

    console.log(`Done! ${deletedCount} deleted, ${createdCount} created.`);
    process.exit(0);
  } catch (err) {
    console.error('Replacement failed, transaction rolled back:', err);
    process.exit(2);
  }
};

if (process.argv.length <= 2) {
  console.log('Invalid: missing arguments');
  console.log(
    'Usage: ts-node --transpile-only addConventions.ts <csvFilePath>',
  );
  console.log(
    'Example: ts-node --transpile-only addConventions.ts /tmp/conventions.csv',
  );
  process.exit(1);
}

const filePath = process.argv[2];

replaceConventions(filePath);
