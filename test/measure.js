const fs=require("fs"),path=require("path"),{JSDOM}=require("jsdom");
const root=path.join(__dirname,"..");
const dom=new JSDOM(`<!doctype html><html><body></body></html>`,{url:"http://localhost:3000/",runScripts:"outside-only"});
const w=dom.window; w.Response=w.Response||Response; w.fetch=()=>Promise.reject(new Error("off"));
w.eval(fs.readFileSync(path.join(root,"shim.js"),"utf8"));
(async()=>{
 await w.fetch("/api/action",{method:"POST",body:JSON.stringify({action:"rename",name:"Probe"})});
 let myAtk=0,myHit=0,myDmg=0,thAtk=0,thHit=0,thDmg=0,wins=0,n=0;
 for(let i=0;i<150;i++){
  const st=w.__rift.state; st.player.energy=100; st.player.hospitalUntil=0; st.player.life=112;
  const t=st.rivals.find(r=>r.status==="ok"); if(!t){await w.fetch("/api/action",{method:"POST",body:JSON.stringify({action:"refresh"})});continue;}
  const out=await (await w.fetch("/api/action",{method:"POST",body:JSON.stringify({action:"attack",targetId:t.id})})).json();
  if(!out.result) {console.log("ERR",out.error);break;}
  n++; if(out.result.win) wins++;
  for(const line of out.result.log){
    let m;
    if((m=line.match(/^You hit .* for (\d+)/))){myAtk++;myHit++;myDmg+=+m[1];}
    else if(line.startsWith("You miss")){myAtk++;}
    else if((m=line.match(/^.* hits you for (\d+)/))){thAtk++;thHit++;thDmg+=+m[1];}
    else if(/ misses you\.$/.test(line)){thAtk++;}
  }
 }
 const pct=(a,b)=>Math.round(a/b*100)+"%";
 console.log("fights",n,"wins",wins,pct(wins,n));
 console.log("my hit rate",pct(myHit,myAtk),"avg dmg",(myDmg/myHit).toFixed(1));
 console.log("their hit rate",pct(thHit,thAtk),"avg dmg",(thDmg/thHit).toFixed(1));
})();
