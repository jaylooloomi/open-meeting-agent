import fs from 'node:fs';
import path from 'node:path';
import {createHash,randomBytes,randomUUID} from 'node:crypto';
import {parseMeetUrl} from './url.js';
import {parseTeamsUrl} from './audio-settings.js';

const scope='https://www.googleapis.com/auth/calendar.events.readonly';
const googleTokenUrl='https://oauth2.googleapis.com/token';

function read(file){
  try{return JSON.parse(fs.readFileSync(file,'utf8'));}catch{return null;}
}

export function calendarMeetingUrl(value){
  if(typeof value!=='string'||!/^https:\/\//i.test(value))return null;
  try{
    const url=new URL(value);
    if(url.username||url.password||url.port)return null;
    if(url.hostname==='meet.google.com')return parseMeetUrl(url.href).url;
    return parseTeamsUrl(url.href);
  }catch{return null;}
}

export function upcomingMeetings(items){
  return items.flatMap(event=>{
    if(event.status==='cancelled'||!event.start?.dateTime||!event.end?.dateTime)return [];
    const conferencing=(event.conferenceData?.entryPoints||[]).filter(entry=>entry.entryPointType==='video').map(entry=>entry.uri);
    const pasted=[event.location,event.description].flatMap(text=>typeof text==='string'?(text.match(/https:\/\/[^\s<>"']+/gi)||[]):[]);
    const url=[event.hangoutLink,...conferencing,...pasted].map(value=>calendarMeetingUrl(value?.replace(/&amp;/g,'&'))).find(Boolean);
    return url?[{id:event.id,title:event.summary||'Untitled meeting',startsAt:event.start.dateTime,endsAt:event.end.dateTime,url}]:[];
  });
}

export class GoogleCalendar {
  constructor(home,{env=process.env,fetcher=fetch,now=Date.now}={}){
    const client=read(path.join(home,'google-calendar-client.json'))?.installed;
    this.id=env.OPENMEETING_GOOGLE_CLIENT_ID||client?.client_id;
    this.secret=env.OPENMEETING_GOOGLE_CLIENT_SECRET||client?.client_secret;
    this.file=path.join(home,'google-calendar-token.json');
    this.fetch=fetcher;this.now=now;
    this.pending=null;this.refreshing=null;this.generation=0;
  }
  credentials(){
    const token=read(this.file);
    return token?.clientId===this.id?token:null;
  }
  status(){return {configured:!!(this.id&&this.secret),connected:!!this.credentials()};}
  authorize(origin){
    if(!this.status().configured)throw Error('calendar_client_required');
    const state=randomBytes(32).toString('base64url');
    const verifier=randomBytes(32).toString('base64url');
    const redirect=origin+'/calendar/callback';
    this.pending={state,verifier,redirect,expires:this.now()+600000};
    const params=new URLSearchParams({client_id:this.id,redirect_uri:redirect,response_type:'code',scope,state,
      code_challenge:createHash('sha256').update(verifier).digest('base64url'),code_challenge_method:'S256',access_type:'offline',prompt:'consent'});
    return {url:'https://accounts.google.com/o/oauth2/v2/auth?'+params};
  }
  async callback(params){
    const pending=this.pending;
    if(!pending||pending.expires<this.now()||params.get('state')!==pending.state)throw Error('calendar_state_invalid');
    this.pending=null;
    if(params.has('error')||!params.get('code'))throw Error('calendar_authorization_declined');
    const generation=++this.generation;
    await this.token({code:params.get('code'),code_verifier:pending.verifier,redirect_uri:pending.redirect,grant_type:'authorization_code'},null,generation);
  }
  async token(fields,previous,generation){
    const response=await this.fetch(googleTokenUrl,{method:'POST',body:new URLSearchParams({...fields,client_id:this.id,client_secret:this.secret}),signal:AbortSignal.timeout(10000)});
    if(!response.ok){
      if(previous&&response.status===400&&generation===this.generation)this.disconnect();
      throw Error('calendar_token_failed');
    }
    const data=await response.json();
    const refreshToken=data.refresh_token||previous?.refreshToken;
    if(typeof data.access_token!=='string'||!refreshToken||!Number.isFinite(Number(data.expires_in)))throw Error('calendar_token_invalid');
    if(generation!==this.generation)throw Error('calendar_not_connected');
    const value={clientId:this.id,accessToken:data.access_token,refreshToken,expires:this.now()+Number(data.expires_in)*1000};
    const temp=this.file+'.'+randomUUID()+'.tmp';
    fs.mkdirSync(path.dirname(this.file),{recursive:true});
    try{fs.writeFileSync(temp,JSON.stringify(value),{flag:'wx',mode:0o600});fs.renameSync(temp,this.file);}
    finally{fs.rmSync(temp,{force:true});}
    return value;
  }
  disconnect(){
    this.generation++;this.pending=null;
    fs.rmSync(this.file,{force:true});
  }
  async events(){
    const previous=this.credentials();
    if(!previous)throw Error('calendar_not_connected');
    let token=previous;
    if(token.expires<this.now()+60000){
      this.refreshing||=this.token({grant_type:'refresh_token',refresh_token:previous.refreshToken},previous,this.generation).finally(()=>{this.refreshing=null;});
      token=await this.refreshing;
    }
    const params=new URLSearchParams({timeMin:new Date(this.now()).toISOString(),timeMax:new Date(this.now()+7*86400000).toISOString(),
      singleEvents:'true',orderBy:'startTime',maxResults:'250',fields:'items(id,status,summary,start,end,hangoutLink,conferenceData(entryPoints),location,description)'});
    const response=await this.fetch('https://www.googleapis.com/calendar/v3/calendars/primary/events?'+params,
      {headers:{Authorization:'Bearer '+token.accessToken},signal:AbortSignal.timeout(10000)});
    if(!response.ok)throw Error('calendar_events_failed');
    return upcomingMeetings((await response.json()).items||[]);
  }
}
