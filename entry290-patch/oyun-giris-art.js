/* Original art for the shared ARENA entry screen.  All artwork is separate from UI.
   Clean, already-owned card scenes are used only when they contain no title/UI marks.
   Other games have freshly drawn game-specific SVG scenery (no commercial artwork). */
(function(){
  "use strict";
  if(window.ArenaEntryArt)return;
  const theme={
    tetrisPro:["#162460","#392073","#080d28",""],
    kuleZipla:["#17486c","#353b6c","#0b172e",""],
    renkYolu:["#1a345b","#4d286b","#100d31",""],
    kartParti:["#703339","#232753","#160e29",""],
    bilardo:["#234d45","#1b3f35","#101a27",""],
    mangala:["#694726","#563132","#24151d",""],
    passaparola:["#1c4271","#592d70","#111b35","passaparola"],
    kelime:["#3e225d","#1f3467","#121b31",""],
    rotasyon:["#75451d","#4b3155","#211327","rotasyon"],
    islem:["#214f70","#17336a","#101c3d","islem"],
    wordScramble:["#56366d","#383b81","#1a1635","wordScramble"],
    wordle:["#225749","#395448","#132830",""],
    snake:["#16453a","#1c2e46","#09192a",""],
    checkers:["#693b21","#3d302c","#201520","checkers"],
    hizliKarar:["#245862","#274d51","#142635","hizliKarar"],
    genelKultur:["#245785","#2c4672","#141c3a","genelKultur"],
    miniSudoku:["#235985","#193758","#101f3d","miniSudoku"],
    nonogram:["#45466a","#3e395b","#1c2039",""],
    mathSprint:["#4b3b65","#255273","#151c35","mathSprint"],
    game2048:["#665346","#23545c","#1c2735","game2048"],
    halkalar:["#573f76","#314d78","#191f37",""],
    satranc:["#66513d","#293343","#191b25","satranc"],
    xox:["#2e5b79","#3b3867","#142238",""],
    blokbulmaca:["#72482b","#493b31","#251b24","blokbulmaca"],
    okbulmaca:["#235364","#35495c","#151d36","okbulmaca"],
    matBulmaca:["#275b75","#36396f","#141f37",""],
    yapboz:["#5b3b73","#275176","#191c39","yapboz"],
    blokKaydir:["#6c4625","#4c3132","#241922","blokKaydir"],
    solitaire:["#235b46","#16413d","#112429","solitaire"],
    ticTacToe:["#26466e","#49315d","#131b35","ticTacToe"],
    connectFour:["#285186","#3b3a73","#172340",""],
    minesweeper:["#3c5369","#263b56","#131f32",""],
    colorSort:["#4c3977","#25496b","#1a203c","colorSort"],
    matchTriple:["#66513b","#3e3f44","#23222b","matchTriple"],
    colorMemory:["#2e466d","#533574","#191e3c","colorMemory"],
    colorHunt:["#385d80","#523d7f","#172237",""],
    memory:["#593769","#3e3d74","#191c35","memory"]
  };
  const esc=s=>String(s).replace(/[&<>"]/g,m=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[m]));
  const rect=(x,y,w,h,r,fill,more="")=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+fill+'" '+more+'/>';
  const circle=(x,y,r,fill,more="")=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'" '+more+'/>';
  const line=(x1,y1,x2,y2,stroke,width,more="")=>'<line x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'" stroke="'+stroke+'" stroke-width="'+width+'" stroke-linecap="round" '+more+'/>';
  const txt=(x,y,t,size,fill="#fff4ce")=>'<text x="'+x+'" y="'+y+'" text-anchor="middle" dominant-baseline="central" font-family="system-ui,Arial,sans-serif" font-weight="900" font-size="'+size+'" fill="'+fill+'">'+esc(t)+'</text>';
  const group=(contents,transform="")=>'<g transform="'+transform+'">'+contents+'</g>';
  const shadow=(contents)=>'<g filter="url(#shadow)">'+contents+'</g>';
  function tile(x,y,w,h,color,label="",size=42) {
    const r=Math.min(22,w/5),inner=rect(x,y+10,w,h,r,"#10152d","opacity='.8'")+rect(x,y,w,h,r,color,"stroke='#fff4c8' stroke-opacity='.43' stroke-width='3'")+rect(x+3,y+3,w-6,h-6,r-3,"url(#shine)")+
      (label?txt(x+w/2,y+h/2,label,size):"");
    return inner;
  }
  function orb(x,y,r,color,label="") {
    return circle(x,y+6,r,"#101224","opacity='.65'")+circle(x,y,r,color,"stroke='#fff' stroke-opacity='.32' stroke-width='3'")+circle(x,y,r,"url(#orbLight)")+(label?circle(x,y,r*.44,"#fff4dd")+txt(x,y,label,r*.6,"#251b24"):"");
  }
  function grid(cols,rows,x,y,sz,fn) {
    let a="";for(let j=0;j<rows;j++)for(let i=0;i<cols;i++)a+=fn(i,j,x+i*sz,y+j*sz);
    return a;
  }
  const palette=["#ef566b","#30caca","#f1ba37","#a66aee","#4c9aef","#71c65b"];
  function custom(id) {
    let a="";
    if(id==="bilardo"){
      a=shadow(group(rect(112,423,676,482,53,"url(#wood)","stroke='#e8b873' stroke-width='14'")+rect(151,461,598,405,32,"#104c37","stroke='#392218' stroke-width='15'")+rect(181,490,538,345,22,"url(#felt)","stroke='#56ae83' stroke-opacity='.48' stroke-width='3'")+
      [[161,467],[739,467],[161,860],[739,860],[450,467],[450,860]].map(([x,y])=>circle(x,y,30,"#0b131b","stroke='#b78148' stroke-width='5'")).join("")+
      [[450,572,0],[418,630,1],[482,630,2],[387,687,3],[450,687,4],[513,687,5]].map(([x,y,i])=>orb(x,y,34,palette[i],i===4?"8":"")).join("")+orb(450,790,31,"#f5f4e8")+line(305,913,450,790,"#98603a",15)+line(305,913,450,790,"#ebc180",7),"rotate(-10 450 660)"));
    }else if(id==="mangala"){
      let b=rect(85,490,730,365,53,"url(#wood)","stroke='#e7bd84' stroke-width='11'")+rect(105,511,690,323,41,"#864d2c","stroke='#4d291b' stroke-width='5'");
      for(let j=0;j<2;j++)for(let i=0;i<6;i++){
        const x=193+i*103,y=590+j*149;
        b+=circle(x,y,40,"#3e211c","stroke='#d79d5c' stroke-width='8'");
        for(let n=0;n<3+(i+j)%3;n++)b+=orb(x+Math.cos(n*2.1)*22,y+Math.sin(n*2.1)*22,11,[ "#e9d8b0","#a63938","#e8ad54"][(i+n+j)%3]);
      }
      b+=rect(116,555,43,234,19,"#4e2b1f","stroke='#c38a48' stroke-width='5'")+rect(742,555,43,234,19,"#4e2b1f","stroke='#c38a48' stroke-width='5'");
      a=shadow(group(b,"rotate(-13 450 670)"));
    }else if(id==="kartParti"){
      let c="";[["#d84b53","7",-24],["#e0a82c","2",-12],["#289b77","9",0],["#387ed8","↺",12],["#7955ca","+2",24]].forEach(([color,n,r],i)=>{
        const x=276+i*58,y=410+(Math.abs(i-2)*13);
        c+=group(rect(x,y+12,178,280,25,"#10142c")+rect(x,y,178,280,25,color,"stroke='#fff5df' stroke-width='9'")+rect(x+10,y+10,158,260,17,"url(#shine)")+'<ellipse cx="'+(x+89)+'" cy="'+(y+140)+'" rx="64" ry="94" fill="#fff4da" transform="rotate(25 '+(x+89)+' '+(y+140)+')"/>'+txt(x+89,y+140,n,70,color)+txt(x+34,y+35,n,25), "rotate("+r+" "+(x+89)+" "+(y+140)+")");
      });
      a=shadow(c+group(tile(340,724,220,120,"#3476bd","↺",66),"rotate(-8 450 780)"));
    }else if(id==="tetrisPro"){
      let blocks=[[1,0,0],[2,0,0],[3,0,0],[2,1,0],[5,2,1],[5,3,1],[6,3,1],[6,4,1],[1,5,2],[1,6,2],[2,6,2],[3,6,2],[4,6,3],[4,7,3],[5,7,3],[6,7,3],[1,7,4],[2,7,4],[0,6,5],[0,7,5],[0,5,5]];
      a=shadow(rect(133,362,634,642,35,"#152840","stroke='#69daff' stroke-opacity='.45' stroke-width='5'")+grid(7,8,164,398,82,(i,j,x,y)=>rect(x,y,76,76,8,"#1e385b","stroke='#3a527b' stroke-width='1'"))+blocks.map(([i,j,c])=>tile(164+i*82,398+j*73,76,67,palette[c],"")).join(""));
    }else if(id==="kuleZipla"){
      let b=rect(419,330,62,760,27,"#4c6a91","stroke='#a5d3ef' stroke-width='6'")+rect(429,340,42,720,21,"url(#shine)");
      for(let i=0;i<7;i++){const y=432+i*91,c=palette[(i+2)%palette.length];b+='<ellipse cx="450" cy="'+(y+15)+'" rx="224" ry="59" fill="#0c1c37" opacity=".7"/><path d="M226 '+y+' A224 54 0 1 0 674 '+y+' A224 54 0 0 0 522 '+(y-49)+' L486 '+(y-17)+' A104 24 0 1 1 348 '+(y+6)+' A102 24 0 0 1 376 '+(y-21)+' L321 '+(y-45)+' A224 54 0 0 0 226 '+y+'Z" fill="'+c+'" stroke="#e2f0ff" stroke-opacity=".45" stroke-width="3"/>';}
      b+=orb(560,369,47,"#ffcf45")+circle(560,369,68,"none","stroke='#ffe688' stroke-opacity='.25' stroke-width='12'");
      a=shadow(b);
    }else if(id==="renkYolu"){
      const x=170,y=399,sz=112;let b=rect(140,365,620,620,33,"#142841","stroke='#5f68b8' stroke-width='6'")+grid(5,5,x,y,sz,(i,j,x,y)=>rect(x,y,106,106,15,"#283656","stroke='#52618b' stroke-width='3'"));
      const paths=[["#36d9f0","M223 452 H447 V676 H671"],["#f7bb48","M671 452 V564 H559"],["#a86bff","M223 900 V788 H335 V676"],["#5ee68a","M447 900 H671 V788"]];
      b+=paths.map(([c,d])=>'<path d="'+d+'" fill="none" stroke="'+c+'" stroke-width="40" stroke-linecap="round" stroke-linejoin="round"/><path d="'+d+'" fill="none" stroke="#fff" stroke-opacity=".25" stroke-width="8" stroke-linecap="round"/>').join("");
      b+=orb(223,452,31,"#36d9f0")+txt(671,676,"★",62)+"";
      a=shadow(group(b,"rotate(-5 450 660)"));
    }else if(id==="snake"){
      const x=152,y=407,s=57;let b=rect(120,379,660,598,38,"#112b32","stroke='#3e9264' stroke-width='8'")+grid(10,10,x,y,s,(i,j,x,y)=>rect(x,y,51,51,8,"#1d4038","opacity='.75'"));
      [[1,7],[2,7],[3,7],[3,6],[3,5],[4,5],[5,5],[6,5],[6,4],[6,3],[7,3],[8,3]].forEach(([i,j],n)=>b+=tile(x+i*s,y+j*s,51,51,n===11?"#b7fb63":"#64d657",""));
      b+=circle(x+8*s+18,y+3*s+17,5,"#112721")+circle(x+8*s+34,y+3*s+17,5,"#112721")+orb(x+3*s+25,y+2*s+25,25,"#fa596b")+line(x+3*s+25,y+2*s+5,x+3*s+32,y+2*s-7,"#bfe97a",6);
      a=shadow(b);
    }else if(id==="halkalar"){
      let b="";[[300,610,128,-22,"#e86778"],[449,590,142,28,"#f9cc55"],[576,661,125,-28,"#44cfe1"],[466,762,127,34,"#aa76ea"]].forEach(([x,y,r,rot,c])=>{
        b+=group('<ellipse cx="'+x+'" cy="'+y+'" rx="'+r+'" ry="67" fill="none" stroke="#111b38" stroke-width="43" opacity=".9"/><ellipse cx="'+x+'" cy="'+(y-8)+'" rx="'+r+'" ry="67" fill="none" stroke="'+c+'" stroke-width="37"/><ellipse cx="'+x+'" cy="'+(y-14)+'" rx="'+(r-3)+'" ry="62" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="8"/>',"rotate("+rot+" "+x+" "+y+")");
      });
      a=shadow(b+rect(310,863,280,132,30,"#255a81","stroke='#85dffc' stroke-width='6' opacity='.72'")+rect(323,873,254,112,25,"url(#shine)"));
    }else if(id==="colorHunt"){
      a=shadow(rect(127,376,646,646,36,"#1a2b4d","stroke='#83b9ed' stroke-width='5'")+grid(5,5,151,400,121,(i,j,x,y)=>tile(x,y,111,111,(i===3&&j===2)?"#58c7d8":"#3eb8cf")));
      a+=circle(570,697,51,"none","stroke='#e4fbff' stroke-opacity='.58' stroke-width='5' stroke-dasharray='9 12'");
    }else if(id==="nonogram"){
      let p=["0011100","0111110","1111111","1111111","0111110","0011100","0001000"];
      a=shadow(rect(145,370,610,650,31,"#29344e","stroke='#c7b8ed' stroke-width='6'")+grid(7,7,199,456,74,(i,j,x,y)=>tile(x,y,67,67,p[j][i]==="1"?"#a77ad9":"#edf0e6",""))+[3,5,7,7,5,3,1].map((v,i)=>txt(231+i*74,426,v,25)).join(""));
    }else if(id==="wordle"||id==="kelime"){
      let letters=id==="wordle"?["K","A","L","E","M","S","A","H","N","E","B","U","L","U","T","Y","O","L","C","U"]:["H","A","R","F","L","E","R","O","Y","U","N","Z","İ","H","İ","N","A","R","E","N","A"];
      const cols=id==="wordle"?5:7,rows=id==="wordle"?4:3,sz=id==="wordle"?104:80,x=id==="wordle"?194:173,y=id==="wordle"?465:475;
      a=shadow(rect(x-24,y-30,cols*sz+40,rows*sz+58,30,"#24324a","stroke='#8da8ca' stroke-width='5'")+grid(cols,rows,x,y,sz,(i,j,x,y)=>tile(x,y,sz-8,sz-8,j===0?"#43af79":j===1?"#d5a746":j===2?"#4766a1":"#354c73",letters[j*cols+i]||"",sz*.48)));
    }else if(id==="xox"){
      let b=rect(175,405,550,550,31,"#223859","stroke='#7abfe9' stroke-width='6'");const marks=["X","O","X","","O","","","X",""];
      b+=grid(3,3,199,429,168,(i,j,x,y)=>tile(x,y,153,153,marks[j*3+i]==="X"?"#3e6bb4":marks[j*3+i]==="O"?"#d78b47":"#344e76",marks[j*3+i],88));
      a=shadow(group(b,"rotate(-7 450 680)"));
    }else if(id==="connectFour"){
      let b=rect(102,414,696,558,38,"#325bac","stroke='#aaccff' stroke-width='10'")+rect(125,432,650,518,24,"url(#shine)");
      b+=grid(7,6,145,454,90,(i,j,x,y)=>{let h=[1,3,2,4,2,1,3][i],filled=j>=6-h;return filled?orb(x+39,y+39,34,(i+j)%2?"#f7cb50":"#df5362"):circle(x+39,y+39,34,"#132e58","stroke='#7f9fdd' stroke-opacity='.65' stroke-width='4'")});
      a=shadow(b);
    }else if(id==="minesweeper"){
      let v=["","","1","1","","","1","2","2","1","","1","✦","2","1","","1","3","✦","1","","","1","1","1","", "", "", "", "", "", "", "", "", "", ""];
      a=shadow(rect(150,382,600,600,36,"#273c56","stroke='#9cb2cb' stroke-width='6'")+grid(6,6,170,402,94,(i,j,x,y)=>tile(x,y,86,86,v[j*6+i]?"#506e89":"#344b65",v[j*6+i]||"",v[j*6+i]==="✦"?42:32)));
    }else if(id==="matBulmaca"){
      const m=["","6","","3","","","×","","+","","2","=","12","=","6","","","","9","","","3","","=",""];
      a=shadow(rect(145,380,610,610,36,"#263d63","stroke='#7de3ef' stroke-width='6'")+grid(5,5,170,405,113,(i,j,x,y)=>m[j*5+i]?tile(x,y,105,105,palette[(i+j)%palette.length],m[j*5+i],43):rect(x+4,y+4,97,97,15,"#1c2f4f","stroke='#40547b' stroke-width='2'")));
    }
    return a;
  }
  function scene(id){
    const t=theme[id];if(!t)return null;
    const [top,mid,bottom,asset]=t;
    let stars="";
    for(let i=0;i<42;i++){const x=(i*173+29)%900,y=(i*101+16)%1500,r=1.3+(i%4)*.7;stars+=circle(x,y,r,"#fff4d8","opacity='"+(.13+(i%5)*.035)+"'");}
    const svg='<svg viewBox="0 0 900 2000" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs>'+
      '<linearGradient id="ogSky" x2="0" y2="1"><stop stop-color="'+top+'"/><stop offset=".53" stop-color="'+mid+'"/><stop offset="1" stop-color="'+bottom+'"/></linearGradient>'+
      '<radialGradient id="bloom"><stop stop-color="#ffe8a5" stop-opacity=".34"/><stop offset=".45" stop-color="#c7e8ff" stop-opacity=".08"/><stop offset="1" stop-color="#111629" stop-opacity="0"/></radialGradient>'+
      '<linearGradient id="shine" x2="0" y2="1"><stop stop-color="#fff" stop-opacity=".42"/><stop offset=".43" stop-color="#fff" stop-opacity=".03"/><stop offset="1" stop-color="#000" stop-opacity=".24"/></linearGradient>'+
      '<radialGradient id="orbLight" cx=".27" cy=".23" r=".82"><stop stop-color="#fff" stop-opacity=".62"/><stop offset=".42" stop-color="#fff" stop-opacity=".05"/><stop offset="1" stop-color="#000" stop-opacity=".48"/></radialGradient>'+
      '<linearGradient id="wood" x2="1" y2="1"><stop stop-color="#e7b574"/><stop offset=".45" stop-color="#9b5933"/><stop offset="1" stop-color="#462728"/></linearGradient>'+
      '<linearGradient id="felt" x2="1" y2="1"><stop stop-color="#52b68b"/><stop offset=".5" stop-color="#20734b"/><stop offset="1" stop-color="#123f35"/></linearGradient>'+
      '<filter id="shadow" x="-30%" y="-30%" width="160%" height="170%"><feDropShadow dx="0" dy="28" stdDeviation="22" flood-color="#070815" flood-opacity=".65"/></filter>'+
      '</defs><rect width="900" height="2000" fill="url(#ogSky)"/><ellipse cx="450" cy="650" rx="635" ry="760" fill="url(#bloom)"/>'+
      '<path d="M0 1140 190 1040 330 1110 480 1020 680 1090 900 1000V2000H0Z" fill="'+bottom+'" opacity=".32"/>'+
      '<path d="M0 1300 180 1220 340 1290 560 1190 750 1280 900 1220V2000H0Z" fill="#0a1727" opacity=".28"/>'+
      stars+'<ellipse cx="450" cy="1120" rx="398" ry="83" fill="#080d1d" opacity=".22"/>'+(asset?"":custom(id))+'</svg>';
    if(id==="bilardo")return {svg:"",fullImage:"assets/entry-art/bilardo.webp",top,mid,bottom};
    return {svg, image:asset?"assets/kart-ref/"+asset+".webp":"", top, mid, bottom};
  }
  window.ArenaEntryArt={scene,ids:Object.keys(theme)};
})();
