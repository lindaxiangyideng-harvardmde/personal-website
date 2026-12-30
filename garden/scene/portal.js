// A plaster return that frames the live garden. The profile is drawn in
// elevation so the lettering stays on a stable surface throughout the walk.
import * as T from 'three'
function canopy() {
  const c = document.createElement('canvas')
  c.width = c.height = 1024
  const ctx = c.getContext('2d')
  ctx.fillStyle = 'white'
  ctx.fillRect(0, 0, 1024, 1024)
  ctx.strokeStyle = ctx.fillStyle = '#151515'
  ctx.lineCap = 'round'
  let seed = 2442
  const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  function shoot(x, y, a, length, d) {
    const x1 = x + length * Math.cos(a),
      y1 = y + length * Math.sin(a)
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.quadraticCurveTo(
      x * 0.38 + x1 * 0.62 + length * (r() - 0.5) * 0.21,
      y * 0.55 + y1 * 0.45,
      x1,
      y1,
    )
    ctx.lineWidth = length * (d > 1 ? 0.047 : 0.028)
    ctx.stroke()
    if (d > 0) {
      shoot(x1, y1, a + 0.16 + r() * 0.62, length * (0.5 + r() * 0.35), d - 1)
      shoot(x1, y1, a - 0.2 - r() * 0.6, length * (0.49 + r() * 0.34), d - 1)
      if (d > 1 || r() > 0.4) shoot(x1, y1, a + r() * 0.3 - 0.15, length * (0.42 + r() * 0.23), d - 1)
    }
    if (d < 2) {
      for (let i = 0; i < 7; i++) {
        const t = r(),
          ang = a + (i % 2 ? 1 : -1) * (0.4 + r() * 1.13)
        const radius = 5 + r() * 12
        ctx.beginPath()
        ctx.ellipse(
          x + (x1 - x) * t + radius * Math.cos(ang),
          y + (y1 - y) * t + radius * Math.sin(ang),
          radius,
          radius * (0.23 + 0.39 * r()),
          ang,
          0,
          Math.PI * 2,
        )
        ctx.fill()
      }
    }
  }
  shoot(-32, 416, -0.52, 272, 5)
  shoot(408, -96, 1.7, 118, 4)
  shoot(118, 1067, -1.86, 276, 5)
  shoot(-40, 759, -0.08, 122, 4)
  shoot(986, -30, 2.1, 112, 4)
  const tex = new T.CanvasTexture(c)
  tex.flipY = false
  tex.minFilter = T.LinearMipmapLinearFilter
  tex.wrapS = tex.wrapT = T.MirroredRepeatWrapping
  return tex
}
export function portal(renderer, image, sunTime, night) {
  const scene = new T.Scene(),
    camera = new T.Camera()
  const uniforms = {
    foliage: { value: canopy() },
    stone: { value: image('stone.jpg', true) },
    grain: { value: image('stone-n.jpg') },
    sunTime,
    night,
    format: { value: new T.Vector2() },
  }
  const material = new T.ShaderMaterial({
    uniforms,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
    vertexShader: `
      varying vec2 st;
      void main(){
        gl_Position=vec4(position.xy,0.,1.);
        st=vec2(uv.x,1.-uv.y);
      }`,
    fragmentShader: `
      varying vec2 st;
      uniform vec2 format;
      uniform sampler2D foliage,stone,grain;
      uniform float sunTime, night;
      float randomValue(vec2 p){
        vec3 p3=fract(p.xyx*.1031);
        p3+=dot(p3,p3.yzx+33.33);
        return fract((p3.x+p3.y)*p3.z);
      }
      float parcel(float d,float radius){return 1.-smoothstep(0.,radius,abs(d));}
      float shadeAt(vec2 p, float lod){
        vec2 radius=vec2(exp2(lod)*.00086,0.);
        return (textureLod(foliage,p,lod).r*4.+textureLod(foliage,p+radius,lod).r
          +textureLod(foliage,p-radius,lod).r+textureLod(foliage,p+radius.yx,lod).r
          +textureLod(foliage,p-radius.yx,lod).r)*.125;
      }
      void main(){
        float w=format.x;
        // Keep the desktop arch registered with the normalized loading frame.
        float trim=w*.032;
        vec2 p=st*vec2(w,1.);
        float left=format.y+trim;
        float centre=(left+w-.63*trim)*.5;
        float rx=centre-left;
        float spring=.254;
        vec2 axis=vec2((p.x-centre)/rx,min(0.,p.y-spring)/.355);
        float d=(length(axis)-1.)*rx;
        float t=d/trim;
        float neck=max(parcel(p.y-.271,.017),parcel(p.y-.897,.013));
        if(t < -.118*neck)discard;
        vec2 stoneUV=p*vec2(1.7,1.15)+.063;
        float pores=texture2D(grain,p*2.05).g-.5;
        float chalk=texture2D(stone,stoneUV).g-.61;
        float speck=randomValue(gl_FragCoord.xy)-.5;
        float a=sunTime-.24;
        float warmth=abs(sunTime-.5)*1.85;
        vec2 branch=vec2(p.x*.902+.061,p.y*.85+.105)+vec2(a*.564,-.153*sin(a*3.14));
        float filterLight=mix(shadeAt(branch,3.04),shadeAt(branch*1.41+.02,4.25),.4);
        float mask=max(1.-smoothstep(.01,.45,p.y),1.-smoothstep(.016,.184,p.x));
        mask=max(mask,.5*smoothstep(.55,1.,p.y));
        float dapple=(filterLight-.655)*(.052+.247*mask);
        vec3 plaster=mix(vec3(.908,.84,.778),vec3(.902,.799,.696),warmth);
        float reveal=smoothstep(.4,1.,st.x/max(.01,format.y/w));
        plaster+=dapple+.15*chalk+.105*pores+speck*.018;
        plaster-=.057*reveal+.042*exp(-max(0.,d-trim)*32.);
        plaster+=.032*smoothstep(.8,1.,p.y);
        if(t<1.02){
          float edge=t<0.?0.:t;
          float groove=-.071*parcel(edge-.93,.052)+.058*parcel(edge-.856,.057)
              -.085*parcel(edge-.71,.028)+.035*parcel(edge-.626,.037)
              -.09*parcel(edge-.237,.05)+.054*parcel(edge-.16,.043);
          float cylinder=sin(edge*5.1+.28);
          vec3 block=vec3(.801,.689,.55)+.13*chalk+.33*pores+.041*speck;
          float pierSide=p.x<centre?1.:-1.;
          float bevel=pierSide*(.038-.148*a)*cylinder;
          float depth=.033*max(0.,1.-abs(.42-edge)*3.);
          // Honed inner return, brushed bronze inlay and a fine recessed joint.
          float rebate=parcel(t-.092,.036);
          block+=groove+bevel+depth+dapple*.65-.096*rebate;
          vec3 satin=vec3(.645,.503,.329)+.19*parcel(t-.131,.012)+dapple+.075*pores;
          block=mix(block,satin,.84*parcel(t-.142,.033));
          block-=.055*parcel(t-.776,.018);
          if(p.y<spring) {
            float joint=fract(atan(axis.x,-axis.y)*4.28+.5);
            block+=.048-.067*parcel(joint-.5,.018)-.072*parcel(t-.04,.15);
          } else {
            block-=.12*exp(-max(0.,p.y-.304)*51.)*step(.304,p.y);
            block+=.027*cos(31.*t)*step(.261,t)*step(t,.68);
          }
          float band=parcel(p.y-.258,.008)+parcel(p.y-.282,.009)+parcel(p.y-.303,.005);
          band+=parcel(p.y-.884,.006)+parcel(p.y-.904,.01);
          block+=band*.091-.106*parcel(p.y-.29,.005);
          block+=smoothstep(.78,1.,p.y)*.091;
          plaster=mix(block,plaster,smoothstep(.986,1.02,t));
        }
        // A low reading light remains on the wall behind the typography.
        plaster=mix(plaster,plaster*vec3(.83,.87,.96)+vec3(.042,.036,.032),night);
        gl_FragColor=vec4(plaster,1.);
      }`,
  })
  const face = new T.Mesh(new T.PlaneGeometry(2, 2), material)
  face.frustumCulled = false
  scene.add(face)
  return (w, h, margin) => {
    renderer.setViewport(0, 0, w, h)
    if (!margin) return
    uniforms.format.value.set(w / h, margin / h)
    renderer.autoClear = false
    renderer.render(scene, camera)
    renderer.autoClear = true
  }
}
