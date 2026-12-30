import * as T from 'three'
export function nightSurface(atlas) {
  return new T.ShaderMaterial({
    uniforms: { atlas: { value: atlas }, brightness: { value: 1 } },
    vertexShader: `varying vec2 vUv;varying vec3 n;varying vec3 eye;
  void main(){
   vec4 p=modelViewMatrix*vec4(position,1.);
   eye=normalize(-p.xyz);n=normalMatrix*normal;vUv=uv;gl_Position=projectionMatrix*p;}`,
    fragmentShader: `uniform sampler2D atlas;uniform float brightness;varying vec2 vUv;varying vec3 n;varying vec3 eye;
  void main(){
    vec3 dir=normalize(n);
    float facing=max(dot(normalize(eye),dir),0.);
    vec3 tex=texture2D(atlas,vUv).rgb;
    float bloom=texture2D(atlas,vUv,2.3).r;
    float wide=texture2D(atlas,vUv,4.3).r;
    vec3 key=normalize(vec3(-.65,.82,.42));
    float sun=smoothstep(-.63,1.,dot(dir,key));
    vec3 sea=vec3(.0016,.005,.013);
    vec3 land=vec3(.009,.023,.036);
    vec3 shaded=mix(sea,land,tex.b)*(.42+1.6*sun);
    // Curved window reflections on the polished globe.
    vec3 r=reflect(-normalize(eye),dir);
    float window=exp(-31.*(r.x+.53)*(r.x+.53)-5.*(r.y-.69)*(r.y-.69))*smoothstep(-.24,.45,r.z);
    shaded+=vec3(.043,.07,.099)*window*(.65+.35*smoothstep(.01,.065,abs(r.x+.52)));
    shaded+=vec3(.062,.165,.32)*pow(1.-facing,3.7)*(.08+sun);
    shaded+=vec3(.34,.54,.69)*pow(1.-facing,14.)*sun;
    shaded*=.48+.52*brightness;
    vec3 lamp=mix(vec3(1.,.395,.092),vec3(1.,.83,.58),smoothstep(.76,.94,tex.r));
    shaded+=brightness*(lamp*pow(tex.r,1.54)*2.3+vec3(1.,.39,.11)*(.38*bloom+.12*wide));
    gl_FragColor=vec4(shaded,1.);
    #include <colorspace_fragment>
  }`,
  })
}
