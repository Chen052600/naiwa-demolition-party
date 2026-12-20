// Every outline has its own bay grid. Only explicitly associated wings
// can share faces, never two nearby buildings across a street.
export function linkPlan(plan,bay){
  const {wings,x,z,name}=plan;
  const cells=new Map(),key=(i,j)=>i+','+j;
  const world=(i,j)=>[x+i*bay,z+j*bay];
  for(const b of wings){
    const {u,v,w,h}=b.rect;
    b.contacts=new Map();
    for(let i=u;i<u+w;i++)for(let j=v;j<v+h;j++){
      const id=key(i,j);
      if(cells.has(id))throw Error(name+' overlapping floor at '+id);
      cells.set(id,b);
    }
  }
  const borders=new Map(),seams=[];
  // Preserve both the outer boundary and any courtyard. A shared face has
  // exactly one record, in local coordinates on both sides of the join.
  for(const b of wings){
    const {u,v,w,h}=b.rect;
    for(let i=u;i<u+w;i++)for(let j=v;j<v+h;j++){
      for(const [dx,dz] of [[0,-1],[1,0],[0,1],[-1,0]]){
        const other=cells.get(key(i+dx,j+dz));
        if(other===b)continue;
        const a=i+.5+dx*.5,c=j+.5+dz*.5;
        if(!other){
          borders.set(key(a+dz*.5,c-dx*.5),[a-dz*.5,c+dx*.5]);
        }else if(dx+dz>0){
          const [cx,cz]=world(a,c);
          const edge={a:b,b:other,x:cx,z:cz,dx,dz,levels:Math.min(b[4],other[4])};
          seams.push(edge);
          for(const wing of [b,other]){
            const co=Math.round(Math.cos(wing[6])),si=Math.round(Math.sin(wing[6]));
            const u=(cx-wing[0])/bay,v=(cz-wing[1])/bay;
            // Twice the bay index represents both centres and corners.
            wing.contacts.set(key(Math.round(2*(co*u-si*v)),Math.round(2*(si*u+co*v))),edge);
          }
        }
      }
    }
  }
  const outlines=[];
  while(borders.size){
    const start=borders.keys().next().value;
    let p=start;
    const loop=[];
    do{
      const q=borders.get(p);
      if(!q)throw Error(name+' broken perimeter '+p);
      borders.delete(p);
      loop.push(world(...q));p=key(...q);
    }while(p!==start);
    outlines.push(loop.filter(([x,z],i)=>{
      const prev=loop[(i+loop.length-1)%loop.length],next=loop[(i+1)%loop.length];
      return prev[0]!==next[0]&&prev[1]!==next[1];
    }));
  }
  plan.seams=seams;
  plan.outlines=outlines;
}

export function contactAt(wing,x,z,width){
  return wing.contacts.get(Math.round(2*x/width)+','+Math.round(2*z/width));
}
