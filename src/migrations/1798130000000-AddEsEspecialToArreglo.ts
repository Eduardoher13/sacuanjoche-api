import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddEsEspecialToArreglo1798130000000 implements MigrationInterface {
  name = 'AddEsEspecialToArreglo1798130000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "arreglo" ADD "es_especial" boolean NOT NULL DEFAULT false`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "arreglo" DROP COLUMN "es_especial"`);
  }
}
