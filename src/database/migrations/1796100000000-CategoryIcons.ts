import { MigrationInterface, QueryRunner } from 'typeorm';

// the frontend shows these symbols as the category icons
export class CategoryIcons1796100000000 implements MigrationInterface {
  name = 'CategoryIcons1796100000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `UPDATE "bill_categories" SET "icon" = CASE "name"
         WHEN 'Electricity' THEN '⚡'
         WHEN 'Water' THEN '◉'
         WHEN 'Internet' THEN '⌁'
         WHEN 'Mobile Load' THEN '▣'
       END
       WHERE "name" IN ('Electricity','Water','Internet','Mobile Load')`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `UPDATE "bill_categories" SET "icon" = CASE "name"
         WHEN 'Electricity' THEN 'zap'
         WHEN 'Water' THEN 'droplet'
         WHEN 'Internet' THEN 'wifi'
         WHEN 'Mobile Load' THEN 'smartphone'
       END
       WHERE "name" IN ('Electricity','Water','Internet','Mobile Load')`,
    );
  }
}
