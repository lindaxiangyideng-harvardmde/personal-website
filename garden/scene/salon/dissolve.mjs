import * as T from 'three'

// Compose two complete, depth-tested views. Fading individual transparent
// surfaces would expose the wiring inside Haven and the backs of the paper.
export function dissolve(renderer) {
  const camera = new T.Camera()
  const layer = new T.Scene()
  const u = { before: { value: null }, after: { value: null }, progress: { value: 0 } }
  const shader = new T.ShaderMaterial({
    uniforms: u,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
    vertexShader: `varying vec2 st;
   void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader: `varying vec2 st;
   uniform sampler2D before,after;
   uniform float progress;
   void main(){
    vec3 a=texture2D(before,st).rgb,b=texture2D(after,st).rgb;
    float t=smoothstep(0.,1.,progress);
    vec3 light=mix(pow(a,vec3(2.2)),pow(b,vec3(2.2)),t);
    float veil=4.*t*(1.-t)*smoothstep(.015,.7,length(a-b));
    light+=veil*vec3(.095,.059,.025);
    gl_FragColor=vec4(pow(light,vec3(1./2.2)),1.);
   }`,
  })
  const plane = new T.Mesh(new T.PlaneGeometry(2, 2), shader)
  plane.frustumCulled = false
  layer.add(plane)
  const rect = new T.Vector4(),
    origin = new T.Vector2()
  function capture(slot) {
    const old = slot.value
    if (!old || old.image.width !== rect.z || old.image.height !== rect.w) {
      old?.dispose()
      slot.value = new T.FramebufferTexture(rect.z, rect.w)
    }
    renderer.copyFramebufferToTexture(slot.value, origin)
  }
  return function render(draw, swap, t) {
    swap(false)
    draw()
    renderer.getCurrentViewport(rect)
    origin.set(rect.x, rect.y)
    capture(u.before)
    swap(true)
    draw()
    capture(u.after)
    u.progress.value = t
    const clear = renderer.autoClear
    renderer.autoClear = false
    renderer.render(layer, camera)
    renderer.autoClear = clear
    swap(t >= 0.5)
  }
}
