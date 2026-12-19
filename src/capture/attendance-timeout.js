// Only time a verified empty call. A missing observation or a returning
// participant breaks the continuous stretch of being alone.
export function createAttendanceTimeout({aloneTimeoutMs,noOneTimeoutMs}){
  let seenOthers=false;
  let since=null;
  let kind=null;
  return ({now,count=null,othersSeen=false,tileOnly=false})=>{
    const present=othersSeen||count>=2;
    seenOthers||=present;
    const observation=count===1?'confirmed':seenOthers&&count===null&&tileOnly?'tile':null;
    if(!observation){
      since=null;
      kind=null;
      return null;
    }
    const reason=seenOthers?'alone':'no_one_joined';
    const nextKind=reason+'-'+observation;
    if(nextKind!==kind){
      since=now;
      kind=nextKind;
    }
    const limit=seenOthers?aloneTimeoutMs*(observation==='tile'?5:1):noOneTimeoutMs;
    return now-since>=limit?reason:null;
  };
}
