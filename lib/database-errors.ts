export function databaseFailure(error:unknown):'DATABASE_BUSY'|'DATABASE_UNAVAILABLE'|null {
 let cause=error;
 for(let depth=0;depth<6&&cause&&typeof cause==='object';depth++){
  const value=cause as {code?:unknown;message?:unknown;cause?:unknown};
  if(value.code==='DATABASE_BUSY'||value.code==='POOL_ENQUEUELIMIT'||typeof value.message==='string'&&/queue limit reached|no connections available/i.test(value.message))return 'DATABASE_BUSY';
  if(['PROTOCOL_CONNECTION_LOST','ECONNRESET','ECONNREFUSED','ETIMEDOUT','ER_CON_COUNT_ERROR','ER_USER_LIMIT_REACHED'].includes(String(value.code)))return 'DATABASE_UNAVAILABLE';
  cause=value.cause;
 }
 return null;
}

// Bound waiting for a pool connection. Do not retry writes: their commit outcome can be unknown.
export function boundConnectionWait<Connection extends {release:()=>void},Pool extends {getConnection:(callback:(error:Error|null,connection?:Connection)=>void)=>void}>(pool:Pool,waitMs=10000):Pool {
 const acquire=pool.getConnection.bind(pool);
 pool.getConnection=(callback)=>{
  let settled=false;
  const timer=setTimeout(()=>{
   if(settled)return;settled=true;
   callback(Object.assign(new Error('Database connection wait exceeded.'),{code:'DATABASE_BUSY'}));
  },waitMs);
  acquire((error,connection)=>{
   if(settled){connection?.release();return;}
   settled=true;clearTimeout(timer);callback(error,connection);
  });
 };
 return pool;
}
