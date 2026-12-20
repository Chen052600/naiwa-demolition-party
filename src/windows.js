import {horizonGLSL} from './skyline.js';

// A perspective room behind each pane and a coarse reflection of the actual
// campus. This runs on the existing instanced glass, including its cut mask.
export function glazing(material,sky,field){
  material.name='window';
  if(!sky)return;
  material.map=null;
  material.onBeforeCompile=program=>{
    program.uniforms.skyMap={value:sky};
    program.uniforms.siteHeights=field.uniforms.siteHeights;
    program.uniforms.detailSky=field.uniforms.detailSky;
    const varying=`
      varying vec3 panePos;
      varying vec3 paneNormal;
      varying float seed;
      varying vec2 paneUV;
      varying vec2 paneSize;
    `;
    program.vertexShader=varying+program.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      mat4 paneMatrix=modelMatrix;
      #ifdef USE_INSTANCING
        paneMatrix=modelMatrix*instanceMatrix;
      #endif
      panePos=(paneMatrix*vec4(position,1.)).xyz;
      paneNormal=normalize(mat3(paneMatrix)*normal);
      paneSize=vec2(length(paneMatrix[0].xyz),length(paneMatrix[1].xyz));
      seed=fract(sin(dot(floor(paneMatrix[3].xyz*1.33),vec3(7.12,13.15,2.93)))*1368.39);
      paneUV=uv;
    `);
    program.fragmentShader='uniform float detailSky;uniform sampler2D skyMap;\n'+horizonGLSL+varying+`
      // Intersect the view ray with an inset room. A ceiling strip, back
      // wall and side returns move behind the fixed frame as the player walks.
      vec3 roomView(vec3 ray,vec2 uv,vec2 size,float rnd){
        vec3 start=vec3((uv-.5)*vec2(.71,.69)+.5,0.);
        vec3 path=vec3(ray.xy*vec2(2.4,2.25)/max(size,vec2(1.4)),max(.08,ray.z));
        vec3 time=(step(vec3(0.),path)-start)/mix(-max(abs(path),vec3(.00001)),max(abs(path),vec3(.00001)),step(vec3(0.),path));
        float depth=min(time.x,min(time.y,time.z));
        vec3 p=start+max(depth,0.)*path;
        float back=step(time.z,min(time.x,time.y));
        float side=step(time.x,min(time.y,time.z));
        float ceil=step(time.y,min(time.x,time.z))*step(.5,p.y);
        float along=back>.5?p.x:p.z;
        float trim=1.-smoothstep(.023,.037,abs(p.y-.347));
        float furniture=step(.24,rnd)*step(p.y,.36)*step(.27,along)*step(along,.88);
        float cupboard=step(.69,rnd)*step(along,.26)*step(p.y,.83);
        float frame=back*step(.3,p.x)*step(p.x,.76)*step(.424,p.y)*step(p.y,.79);
        float band=1.-smoothstep(.024,.043,abs(fract(p.z*2.)-.55));
        float lamp=ceil*band*(1.-smoothstep(.22,.24,abs(p.x-.5)));
        float room=.19+.25*p.y+.145*side+.12*ceil+.044*trim;
        room*=1.-.52*furniture-.61*cupboard-.38*frame;
        return vec3(room*(.54+.46*fract(11.7*rnd)),lamp,depth);
      }

      vec3 vista(vec3 from,vec3 ray){
        vec2 uvSky=vec2(atan(ray.z,ray.x)*.159154943+.37,asin(clamp(ray.y,-1.,1.))*.318309886+.5);
        vec3 cloud=texture2D(skyMap,uvSky).rgb;
        vec3 sky=mix(vec3(.52,.61,.66),min(cloud*vec3(.8,.91,1.02),vec3(.96)),smoothstep(0.,.42,ray.y));
        vec3 outColor=mix(vec3(.097,.115,.109),sky,smoothstep(-.12,.045,ray.y));
        if(detailSky<.5)return outColor;
        float remaining=1.;
        for(int i=0;i<9;i++){
          float dist=5.+float(i)*(4.+.95*float(i));
          vec3 q=from+dist*ray;
          vec2 local=skyline(q.xz);
          float hit=smoothstep(q.y-.65,q.y+.7,local.r)*smoothstep(.0,1.3,q.y)*smoothstep(.4,2.,local.r);
          float leaves=smoothstep(.54,.88,local.g);
          vec2 grid=abs(fract(vec2(q.x+q.z,q.y)/4.2)-.5);
          float band=(1.-smoothstep(.226,.305,grid.x))*(1.-smoothstep(.223,.336,grid.y));
          vec3 wall=mix(vec3(.29,.167,.14),vec3(.38,.365,.34),local.g)*(1.-.49*band);
          vec3 tree=vec3(.07,.139,.081)*(.91+.22*sin(q.x*6.+q.z*1.32)*sin(q.y*4.9));
          outColor=mix(outColor,mix(wall,tree,leaves),hit*remaining*.92);
          remaining*=1.-hit;
        }
        return outColor;
      }
    `+program.fragmentShader
      .replace('#include <map_fragment>',`
        vec3 viewRay=normalize(panePos-cameraPosition);
        vec3 n=normalize(paneNormal);
        vec3 right=abs(n.y)<.97?normalize(cross(vec3(0.,1.,0.),n)):vec3(1.,0.,0.);
        float facing=clamp(-dot(n,viewRay),.0,1.);
        vec3 room=roomView(vec3(dot(viewRay,right),dot(viewRay,cross(n,right)),facing),paneUV,paneSize,seed);
        vec3 reflected=vista(panePos+n*.65,reflect(viewRay,n));
        float lowLight=clamp(emissive.r,0.,1.);
        float glassiness=.162+.37*pow(1.-facing,3.)+.072*seed;
        float fade=1.-smoothstep(.011,.052,fwidth(paneUV.y));
        float draw=fract(seed*9.67);
        float slats=step(.68,draw)*smoothstep(1.-seed*.79,1.019-seed*.79,paneUV.y);
        float side=abs(paneUV.x-.5);
        float curtain=step(.55,seed)*smoothstep(.12+draw*.31,.16+draw*.31,side);
        float folds=.79+.175*sin(paneUV.x*82.)*fade;
        float fabric=curtain*folds;
        float shutters=slats*(.79+fade*.21*smoothstep(.28,.46,fract(paneUV.y*28.)));
        float shade=max(shutters,fabric);
        vec2 edge=min(paneUV,1.-paneUV)*paneSize;
        float seal=smoothstep(.009,.036,min(edge.x,edge.y));
        float reveal=.54+.46*smoothstep(.0,.206,min(edge.x,edge.y));
        vec3 roomTint=mix(vec3(.102,.166,.213),vec3(.226,.199,.157),step(.72,draw));
        vec3 inside=roomTint*room.x+vec3(.185,.21,.22)*room.y;
        inside=mix(inside,vec3(.195,.202,.184)*(.66+.34*draw),shade);
        vec3 outer=reflected*vec3(.78,.98,1.23);
        vec3 tint=mix(inside,outer,glassiness)*reveal;
        diffuseColor.rgb=mix(vec3(.032,.038,.04),tint,seal);
      `)
      .replace('#include <emissivemap_fragment>',`
        #include <emissivemap_fragment>
        float lit=seed<.43?.015:mix(.41,1.18,fract(seed*6.3));
        vec3 warmth=mix(vec3(1.,.8,.72),vec3(.68,1.36,3.08),step(.64,draw));
        float internal=mix(room.x*1.28+room.y*1.41,.31,shade);
        totalEmissiveRadiance*=lit*warmth*internal*seal*reveal*(1.-glassiness*.85);
        totalEmissiveRadiance+=outer*glassiness*.38*seal*reveal*(1.-lowLight*.92);
      `);
  };
}
