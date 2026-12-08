/* eslint-disable no-await-in-loop */
/* eslint-disable no-continue */
/* eslint-disable no-restricted-syntax */
import fs from 'fs';
import { createConvention } from '../db/conventions';

type ConventionRow = {
  psyId: string;
  univId: string;
  startDate: string;
  endDate: string;
  conventionName: string;
};

const addConventions = async (filePath: string): Promise<void> => {
  console.log('++ Script - Adding conventions from file: ', filePath);

  try {
    const fileContent = fs.readFileSync(filePath, 'utf8');
    const rows: ConventionRow[] = JSON.parse(fileContent);

    console.log(`++ Script - Found ${rows.length} row(s) to process`);

    if (rows.length === 0) {
      console.log('No rows found in CSV!');
      process.exit(1);
    }

    const missingFields = rows.some(
      (r) =>
        !r.psyId ||
        !r.univId ||
        !r.startDate ||
        !r.endDate ||
        !r.conventionName,
    );
    if (missingFields) {
      console.log(
        'Some rows are missing required fields (psyId, univId, startDate, endDate, conventionName)!',
      );
      process.exit(1);
    }

    let successCount = 0;
    let errorCount = 0;

    for (const row of rows) {
      try {
        await createConvention({
          psychologistId: row.psyId,
          universityId: row.univId,
          startDate: new Date(row.startDate),
          endDate: new Date(row.endDate),
          name: row.conventionName,
        });
        console.log(
          `++ Created convention for psy ${row.psyId} (${row.startDate} → ${row.endDate})`,
        );
        successCount++;
      } catch (err) {
        console.error(`Failed to create convention for psy ${row.psyId}:`, err);
        errorCount++;
      }
    }

    console.log(`Done! ${successCount} created, ${errorCount} failed.`);
    process.exit(errorCount > 0 ? 2 : 0);
  } catch (err) {
    console.error(err);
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

addConventions(filePath);
