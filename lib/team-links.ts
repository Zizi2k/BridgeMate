import {teamWebsite} from './team-website.ts';
export function teamLinkInput(input:any){if(typeof input?.title!=='string'||!input.title.trim()||input.title.trim().length>120)throw Error('LINK_INVALID');const url=teamWebsite(input.url);if(!url)throw Error('LINK_INVALID');return {title:input.title.trim(),url}}
export function canEditTeamLink(viewerId:string,link:{createdBy:string},team:{ownerId:string;leaderId?:string|null},admin=false){return admin||link.createdBy===viewerId||team.ownerId===viewerId||team.leaderId===viewerId}
