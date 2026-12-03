import mysql from 'mysql2/promise';
import {boundConnectionWait} from '../lib/database-errors.ts';
import {drizzle,type MySql2Database} from 'drizzle-orm/mysql2';
import {attachDatabasePool} from '@vercel/functions';
import {mysqlConfig} from '../lib/mysql-config.ts';
import * as schema from './schema.ts';
let connectionPool:ReturnType<typeof mysql.createPool>|undefined;
let database:MySql2Database<typeof schema>|undefined;
export function getDb(){
 if(database)return database;
 const pool=mysql.createPool(mysqlConfig());
 boundConnectionWait(pool.pool);connectionPool=pool;
 if(process.env.VERCEL)attachDatabasePool(pool);
 database=drizzle(pool,{schema,mode:'default'});
 return database;
}

export async function closeDb(){await connectionPool?.end();database=undefined;connectionPool=undefined;}
