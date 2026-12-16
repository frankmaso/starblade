// builds a synthetic hand: fist or open, at image position (cx,cy), knuckle axis angle (deg, 0 = index above pinky)
function hand(state,cx,cy,ang=0){
  const a=ang*Math.PI/180, rot=(x,y)=>[x*Math.cos(a)-y*Math.sin(a), x*Math.sin(a)+y*Math.cos(a)];
  // local coords (image units, y down): wrist below, knuckles column (index top -> pinky bottom) to the right
  const L={0:[-.09,.05],5:[0,-.045],9:[.005,-.015],13:[.005,.015],17:[0,.045]};
  const fing={5:[6,7,8],9:[10,11,12],13:[14,15,16],17:[18,19,20]};
  const pts=[];
  for(const k of [0,5,9,13,17])pts[k]=L[k];
  for(const k of [5,9,13,17]){const b=L[k];const [p,d,t]=fing[k];
    if(state==='open'){pts[p]=[b[0]+.04,b[1]];pts[d]=[b[0]+.065,b[1]];pts[t]=[b[0]+.085,b[1]]}
    else if(state==='grip'){pts[p]=[b[0]+.035,b[1]];pts[d]=[b[0]+.058,b[1]+.014];pts[t]=[b[0]+.065,b[1]+.035]}
    else{pts[p]=[b[0]+.035,b[1]];pts[d]=[b[0]+.03,b[1]+.01];pts[t]=[b[0]+.01,b[1]+.012]}}
  if(state==='grip'){pts[1]=[-.07,.0];pts[2]=[-.045,.02];pts[3]=[-.02,.035];pts[4]=[.01,.045]}
  else{pts[1]=[-.07,-.02];pts[2]=[-.05,-.04];pts[3]=[-.03,-.055];pts[4]=[-.01,-.06]}
  const lm=pts.map(([x,y])=>{const [rx,ry]=rot(x,y);return{x:1-(cx+rx),y:cy+ry,z:0}});
  const wl=pts.map(([x,y])=>{const [rx,ry]=rot(x,y);return{x:-rx,y:ry,z:0}});
  return {lm,wl};
}
module.exports=hand;
