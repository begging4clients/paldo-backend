import { Check, Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('roles')
@Check(`"name" IN ('customer','admin')`)
export class Role {
  @PrimaryGeneratedColumn('identity', { generatedIdentity: 'BY DEFAULT' })
  role_id!: number;

  @Column({ type: 'varchar', length: 20, unique: true })
  name!: 'customer' | 'admin';

  @Column({ type: 'varchar', length: 100, nullable: true })
  description!: string | null;
}
