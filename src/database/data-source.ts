import 'dotenv/config';
import { DataSource } from 'typeorm';
import { typeOrmOptions } from '../config/typeorm.config';

export default new DataSource(typeOrmOptions());
