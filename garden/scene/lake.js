// The far shore is common to the main and reflected cameras. All angles are
// measured in world space. The real garden around the glazing provides parallax.
import * as T from 'three'
export function lakeside(material, image) {
  const far = image('bellagio.jpg', true),
    side = image('varenna.jpg', true)
  for (const map of [far, side]) {
    map.wrapT = T.ClampToEdgeWrapping
    map.wrapS = T.MirroredRepeatWrapping
  }
  const direction = { value: new T.Vector3(0, 1, -1).normalize() }
  material.map = far
  material.toneMapped = false
  material.customProgramCacheKey = () => 'shore-v4'
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { sideShore: { value: side }, toSun: direction })
    shader.vertexShader =
      'varying vec3 vistaPosition;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
    #include <begin_vertex>
    vistaPosition=(modelMatrix*vec4(position,1.)).xyz;`,
      )
    shader.fragmentShader =
      `
    varying vec3 vistaPosition;
    uniform vec3 toSun;
    uniform sampler2D sideShore;
    float hashHill(vec2 p) {
      vec3 z=fract(p.xyx*vec3(.1031,.1079,.0973));
      z+=dot(z,z.yzx+33.33);
      return fract((z.x+z.y)*z.z);
    }
    float hillNoise(vec2 p) {
     vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
     return mix(mix(hashHill(i),hashHill(i+vec2(1,0)),f.x),mix(hashHill(i+vec2(0,1)),hashHill(i+1.),f.x),f.y);
    }
    float vapor(vec2 p) {
      return .53*hillNoise(p)+.27*hillNoise(p*2.177)+.14*hillNoise(p*4.52)+.06*hillNoise(p*9.65);
    }
   ` +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
    vec3 ray=normalize(vistaPosition-cameraPosition);
    float theta=atan(ray.x,-ray.z);
    float slope=asin(clamp(ray.y,-1.,1.));
    vec2 base=vec2(.816-theta*1.05,.764-slope*3.65);
    vec2 bank=vec2(.38+theta*.29,.265-slope*1.51);
    vec3 mountain=texture2D(map,base).rgb;
    vec3 west=texture2D(sideShore,bank).rgb;
    float outer=smoothstep(.24,.53,abs(theta));
    float air=smoothstep(.18,.72,toSun.y);
    float alignSun=max(0.,dot(ray,toSun));
    vec3 overhead=mix(vec3(.27,.485,.72),vec3(.205,.464,.91),air);
    vec3 lightHorizon=mix(vec3(1.05,.762,.50),vec3(.804,.903,1.04),air);
    vec3 sky=mix(lightHorizon,overhead,smoothstep(-.11,.62,slope));
    float clouds=vapor(ray.xz/(max(.22,ray.y)+.15)*2.07+1.);
    sky=mix(sky,vec3(1.12,1.05,.99),.77*smoothstep(.51,.78,clouds));
    vec3 tint=mix(vec3(1.,.84,.66),vec3(.86,.981,1.03),air);
    vec3 alps=mountain*vec3(1.18,1.19,1.29)+vec3(.126,.158,.202);
    alps=mix(alps,vec3(dot(alps,vec3(.24,.65,.11))),.24);
    alps=mix(alps,sky,1.-smoothstep(-.005,.40,base.y));
    vec3 shore=west*vec3(.99,1.17,1.31)+vec3(.147,.194,.221);
    shore=mix(shore,sky,1.-smoothstep(.003,.118,bank.y));
    vec3 coast=mix(alps,shore,outer);
    float wave=hillNoise(vec2(theta*167.,slope*1740.));
    vec3 lake=vec3(.095,.311,.43)+wave*vec3(.056,.082,.113);
    coast=mix(coast,lake,smoothstep(.90,1.,base.y)*(1.-outer));
    coast=mix(coast,lake,smoothstep(.73,.98,bank.y)*outer);
    float glow=pow(alignSun,11.)*.49+pow(alignSun,104.)*.83+pow(alignSun,1450.)*3.;
    diffuseColor.rgb=tint*coast*1.25+vec3(1.,.822,.54)*glow*1.37;
   `,
      )
  }
  return direction
}
