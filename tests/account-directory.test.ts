import test from 'node:test';
import assert from 'node:assert/strict';
import {filterAccountDirectory,loadAccountDirectory} from '../lib/account-directory.ts';

test('the account picker includes accounts after the first API page',async()=>{
 const pages:number[]=[];
 const rows=await loadAccountDirectory(async page=>{pages.push(page);return page===1?{rows:Array.from({length:25},(_,i)=>({id:String(i)})),hasMore:true}:{rows:[{id:'later-account'}],hasMore:false}});
 assert.deepEqual(pages,[1,2]);assert.equal(rows.length,26);assert.equal(rows.at(-1)?.id,'later-account');
});
test('search supports Vietnamese names without accents, email and employee code',()=>{
 const rows=[{id:'a',name:'Nguyễn Ngọc Trâm Anh',email:'anh@example.test',employeeCode:'0004CD'},{id:'b',name:'Nickname',employeeName:'Phan Lê Duy',email:'duy@example.test',employeeCode:'0001CD'}];
 assert.equal(filterAccountDirectory(rows,'nguyen ngoc')[0].id,'a');
 assert.equal(filterAccountDirectory(rows,'DUY@EXAMPLE')[0].id,'b');
 assert.equal(filterAccountDirectory(rows,'0004cd')[0].id,'a');
 assert.equal(filterAccountDirectory(rows,'phan le duy')[0].id,'b');
 assert.deepEqual(filterAccountDirectory(rows,'missing'),[]);assert.equal(filterAccountDirectory(rows,'').length,2);
});
test('a failed later page never masquerades as a complete list and non-progressing pages stop',async()=>{
 await assert.rejects(loadAccountDirectory(async page=>{if(page===2)throw Error('network');return {rows:[{id:'a'}],hasMore:true}}),/network/);
 let calls=0;await assert.rejects(loadAccountDirectory(async()=>{calls++;return {rows:[{id:'a'}],hasMore:true}}),/INCOMPLETE/);assert.equal(calls,2);
 assert.deepEqual(await loadAccountDirectory(async()=>({rows:[],hasMore:false})),[]);
});
