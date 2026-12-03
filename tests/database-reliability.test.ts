import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from 'typescript';
import {boundConnectionWait,databaseFailure} from '../lib/database-errors.ts';

test('queued requests stop waiting and late connections return to the pool exactly once',async()=>{
 let finish:((error:Error|null,connection?:{release:()=>void})=>void)|undefined;
 const pool={getConnection(callback:(error:Error|null,connection?:{release:()=>void})=>void){finish=callback}};
 boundConnectionWait(pool,5);let callbacks=0;
 await new Promise<void>(resolve=>pool.getConnection(error=>{callbacks++;assert.equal(databaseFailure(error),'DATABASE_BUSY');resolve()}));
 let releases=0;finish!(null,{release(){releases++}});
 assert.equal(callbacks,1);assert.equal(releases,1);
});
test('available connections and original errors are forwarded without releasing active connections',()=>{
 let released=false;const connection={release(){released=true}};
 const pool={getConnection(callback:(error:Error|null,received?:{release:()=>void})=>void){callback(null,connection)}};
 boundConnectionWait(pool,100);pool.getConnection((error,received)=>{assert.equal(error,null);assert.equal(received,connection)});assert.equal(released,false);
 const failure=Object.assign(new Error('closed'),{code:'ECONNRESET'});
 const broken={getConnection(callback:(error:Error|null)=>void){callback(failure)}};
 boundConnectionWait(broken,100);broken.getConnection(error=>assert.equal(error,failure));
});
test('wrapped pool exhaustion and disconnects are recoverable but SQL bugs are not misclassified',()=>{
 assert.equal(databaseFailure(new Error('Failed query',{cause:new Error('Queue limit reached.')})),'DATABASE_BUSY');
 assert.equal(databaseFailure({cause:{code:'PROTOCOL_CONNECTION_LOST'}}),'DATABASE_UNAVAILABLE');
 assert.equal(databaseFailure({cause:{code:'ER_BAD_FIELD_ERROR'}}),null);
 assert.equal(databaseFailure(null),null);
});
test('transaction callbacks and session summaries never acquire a second pool connection',()=>{
 const source=readFileSync(new URL('../app/api/[...path]/route.ts',import.meta.url),'utf8');
 const file=ts.createSourceFile('route.ts',source,ts.ScriptTarget.Latest,true);
 const needsExecutor=new Set(['suspended','removed','userSummary','session','managesEmployee','employeeDepartment','managementConfigs','netPayroll']);
 function visit(node:ts.Node,inTransaction=false){
  if((ts.isArrowFunction(node)||ts.isFunctionDeclaration(node))&&node.parameters.some(parameter=>parameter.name.getText(file)==='tx'))inTransaction=true;
  if(inTransaction&&ts.isCallExpression(node)){
   const name=node.expression.getText(file),line=file.getLineAndCharacterOfPosition(node.getStart()).line+1;
   assert.ok(!name.startsWith('db.'),`Pool access inside transaction on line ${line}`);
   if(needsExecutor.has(name))assert.equal(node.arguments.at(-1)?.getText(file),'tx',`${name} must use the transaction on line ${line}`);
  }
  if(ts.isFunctionDeclaration(node)&&node.name?.text==='session'){
   const calls:ts.CallExpression[]=[];const find=(child:ts.Node)=>{if(ts.isCallExpression(child)&&child.expression.getText(file)==='userSummary')calls.push(child);ts.forEachChild(child,find)};find(node);
   assert.equal(calls.length,1);assert.equal(calls[0].arguments.at(-1)?.getText(file),'executor');
  }
  ts.forEachChild(node,child=>visit(child,inTransaction));
 }
 visit(file);
});
