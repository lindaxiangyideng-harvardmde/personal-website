// Small, highlight-weighted lens scatter in linear light. The display transform
// is applied once, after the garden and its reflections are resolved. The
// stone surround and all HTML text remain outside the optical treatment.
import * as T from 'three'
const screenVertex = `
 varying vec2 coords;
 void main(){
   coords=uv;
   gl_Position=vec4(position.xy,0.,1.);
 }`
function screen(fragmentShader, uniforms) {
  const mesh = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      vertexShader: screenVertex,
      fragmentShader,
      uniforms,
      depthTest: false,
      depthWrite: false,
    }),
  )
  mesh.frustumCulled = false
  const scene = new T.Scene()
  scene.add(mesh)
  return scene
}
export function gardenLight(renderer, software) {
  const hdr =
    renderer.extensions.has('EXT_color_buffer_float') ||
    renderer.extensions.has('EXT_color_buffer_half_float')
  const camera = new T.Camera()

  const gl = renderer.getContext()
  const supported = hdr ? gl.getInternalformatParameter(gl.RENDERBUFFER, gl.RGBA16F, gl.SAMPLES) : []
  const msaa =
    Array.from(supported || [])
      .filter((n) => n <= 4)
      .sort((a, b) => b - a)[0] || 0
  const mainTarget = new T.WebGLRenderTarget(1, 1, {
    type: T.HalfFloatType,
    samples: msaa,
    depthBuffer: true,
  })
  const thresholdTarget = new T.WebGLRenderTarget(1, 1, {
    type: T.HalfFloatType,
    depthBuffer: false,
    minFilter: T.LinearMipmapLinearFilter,
    generateMipmaps: true,
  })
  const u = {
    original: { value: mainTarget.texture },
    spread: { value: thresholdTarget.texture },
    delta: { value: new T.Vector2() },
    intensity: { value: 0.067 },
    sunUV: { value: new T.Vector2() },
    night: { value: 0 },
    midday: { value: 1 },
    aspect: { value: 1 },
  }
  const prefilter = screen(
    `
   varying vec2 coords;
   uniform sampler2D original;
   uniform vec2 delta;
   vec3 tap(vec2 d){
     vec3 c=min(texture2D(original,coords+delta*d).rgb,vec3(8.));
     float y=dot(c,vec3(.25,.65,.1));
     return c*smoothstep(.51,1.77,y);
   }
   void main(){
      vec3 source=tap(vec2(-1.,1.))+tap(vec2(1.,1.))+tap(vec2(-1.,-1.))+tap(vec2(1.,-1.));
      gl_FragColor=vec4(source*.25,1.);
   }`,
    u,
  )
  const resolve = screen(
    `
    varying vec2 coords;
    uniform sampler2D original,spread;
    uniform float intensity,midday,aspect,night;
    uniform vec2 sunUV;
    vec3 ring(float level) {
      vec2 w=exp2(level-.42)/vec2(textureSize(spread,0));
      return .25*(textureLod(spread,coords+w*vec2(.8,.4),level).rgb+
        textureLod(spread,coords+w*vec2(-.8,-.4),level).rgb+
        textureLod(spread,coords+w*vec2(-.4,.8),level).rgb+
        textureLod(spread,coords+w*vec2(.4,-.8),level).rgb);
    }
    void main(){
      vec3 color=texture2D(original,coords).rgb;
      vec3 glow=.41*ring(.72)+.39*ring(2.37)+.2*ring(4.43);
      vec2 p=(coords-sunUV)*vec2(aspect,1.);
      float flare=exp(-4.7*length(p));
      color=color*(1.-.29*intensity)+intensity*glow*vec3(1.14,.974,.783);
      color+=flare*vec3(.204,.142,.081)*(1.26-midday*.41);
      // Cool the lake and roof more than the brass and lit exhibits.
      // Work in linear HDR so small emissive highlights keep their warmth.
      float lamp=smoothstep(.09,.9,color.r-color.b)*smoothstep(.19,1.18,color.r);
      float luma=dot(color,vec3(.23,.67,.10));
      vec3 blue=mix(color,vec3(luma),.36)*vec3(.215,.304,.43)
          + vec3(.036,.048,.064)*smoothstep(.0,.13,luma);
      color=mix(color,mix(blue,color,.82*lamp),night*(1.85-.85*night));
      gl_FragColor=vec4(color,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
    u,
  )
  const draw = (scene, cam, margin, w, h, sun, time, night) => {
    if (!hdr || !msaa || software) {
      renderer.render(scene, cam)
      return
    }
    const scale = renderer.getPixelRatio()
    const width = Math.max(1, Math.round(w * scale)),
      height = Math.max(1, Math.round(h * scale))
    mainTarget.setSize(width, height)
    thresholdTarget.setSize(Math.max(1, width >> 2), Math.max(1, height >> 2))
    u.delta.value.set(1 / width, 1 / height)
    u.aspect.value = w / h
    u.night.value = night
    u.midday.value = Math.sin(Math.PI * time)
    const dir = sun.position.clone().normalize().transformDirection(cam.matrixWorldInverse)
    u.sunUV.value.set(0.5 + 0.48 * dir.x, 0.5 + 0.68 * dir.y)
    renderer.setRenderTarget(mainTarget)
    renderer.render(scene, cam)
    renderer.setRenderTarget(thresholdTarget)
    renderer.render(prefilter, camera)
    renderer.setRenderTarget(null)
    renderer.setViewport(margin, 0, w, h)
    renderer.render(resolve, camera)
  }
  draw.hdr = hdr && !!msaa && !software
  draw.warm = (visible, cam, scene) => {
    const previous = renderer.getRenderTarget()
    try {
      if (hdr && msaa && !software) renderer.setRenderTarget(mainTarget)
      return renderer.compileAsync(visible, cam, scene)
    } finally {
      renderer.setRenderTarget(previous)
    }
  }
  return draw
}
