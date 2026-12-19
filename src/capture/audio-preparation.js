import fs from 'node:fs';
import path from 'node:path';
import {audioReady,setupAudio} from './setup-audio.js';

const languages=new Set(['zh','en','de','ja','ko']);
// One preparation job per capture service, shared by every browser tab.
export class AudioPreparation {
  constructor(config,{check=audioReady,setup=setupAudio,now=Date.now}={}) {
    this.config=config;this.check=check;this.setup=setup;this.now=now;
    this.status={state:'idle',phase:'checking',language:null,attempt:0};
  }
  snapshot(){return structuredClone(this.status);}
  start(language='zh',{retry=false}={}) {
    if(!languages.has(language))throw new Error('不支援的辨識語言');
    if(this.running)return this.snapshot();
    if(this.status.language===language&&((this.status.state==='ready'&&this.now()-this.verifiedAt<30000)||(this.status.state==='failed'&&!retry)))return this.snapshot();
    this.status={state:'checking',phase:'checking',language,attempt:this.status.attempt+1};
    let buffer='';
    const log=chunk=>{
      try{fs.mkdirSync(this.config.home,{recursive:true});fs.appendFileSync(path.join(this.config.home,'audio-setup.log'),String(chunk)+'\n');}catch{}
      buffer=(buffer+String(chunk)).slice(-32768);
      const lines=buffer.split(/\r?\n/);buffer=lines.pop();
      for(const line of lines){try{
        const event=JSON.parse(line);
        if(event.type==='setup-progress'&&Number.isFinite(event.downloaded)&&event.downloaded>=0){
          this.status.download={bytes:event.downloaded,total:Number.isFinite(event.total)&&event.total>0?event.total:null};
        }
      }catch{}}
    };
    this.running=(async()=>{
      if(!await this.check(this.config,{language})){
        this.status.state='preparing';
        await this.setup(this.config,{language,log,onProgress:phase=>{this.status.phase=phase;delete this.status.download;}});
        this.status.phase='verifying';delete this.status.download;
        if(!await this.check(this.config,{language}))throw new Error('Audio setup did not pass offline verification');
      }
      this.verifiedAt=this.now();this.status.state='ready';this.status.phase='ready';delete this.status.download;
    })().catch(error=>{
      log('Preparation failed: '+error.message+'\n');
      this.status.state='failed';delete this.status.download;
      this.status.error={code:'audio_setup_failed',message:'語音辨識準備尚未完成，請確認網路連線與可用空間後重試。錄音尚未開始。'};
    }).finally(()=>{this.running=null;});
    return this.snapshot();
  }
  async ensureReady(language='zh') {
    this.start(language);
    if(this.running)await this.running;
    if(this.status.state==='ready'&&this.status.language===language)return;
    // A different language may have been prepared concurrently by another tab.
    if(this.status.state==='ready'){this.start(language);if(this.running)await this.running;}
    if(this.status.state!=='ready'||this.status.language!==language)throw new Error(this.status.error?.message||'請先完成語音辨識準備，再開始收音。');
  }
}
