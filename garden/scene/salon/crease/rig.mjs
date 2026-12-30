import * as T from 'three'
export function sculpture(scene, gallery = false) {
  const notes = [
    'Rain',
    'A roof',
    'Paths',
    'Waiting',
    'Shade',
    'An edge',
    'A garden',
    'A door',
    'Shelter',
    'Glass',
    'Footsteps',
    'Outside',
    'A bench',
    'Quiet',
    'Sunlight',
    'A pause',
    'A book',
    'Alone',
    'A voice',
    'Together',
  ]
  function maps(back) {
    const cvs = document.createElement('canvas'),
      ctx = cvs.getContext('2d')
    cvs.width = 1024
    cvs.height = 1280
    const mask = cvs.cloneNode(),
      m = mask.getContext('2d')
    ctx.fillStyle = '#e8cba1'
    ctx.fillRect(0, 0, 1024, 1280)
    m.fillStyle = 'black'
    m.fillRect(0, 0, 1024, 1280)
    for (let n = 0; n < 20; n++) {
      const x = (n % 4) * 256,
        y = Math.floor(n / 4) * 256
      if (!back) {
        ctx.fillStyle = '#624531'
        ctx.font = 'italic 41px Georgia'
        ctx.textAlign = 'center'
        ctx.fillText(notes[n], x + 128, y + 141, 217)
      }
      for (const c of [ctx, m]) {
        c.lineWidth = back ? 5 : 6
        c.strokeStyle = c === m ? 'white' : '#d3854f'
        const u = x + 24 + 35 * Math.floor(n / 4)
        if (back) {
          c.beginPath()
          c.moveTo(u, y + 16)
          c.lineTo(u, 1280)
          c.stroke()
        } else c.strokeRect(x + 13, y + 13, 230, 230)
        c.fillStyle = c.strokeStyle
        c.beginPath()
        c.arc(u, y + 14, 8, 0, 7)
        c.fill()
        c.fillStyle = '#57371c'
        c.beginPath()
        c.arc(u, y + 14, 3, 0, 7)
        c.fill()
      }
    }
    let seed = 95
    for (let k = 0; k < 45000; k++) {
      seed = (seed * 16807) % 2147483647
      ctx.fillStyle = k % 2 ? '#fffaef44' : '#653b1816'
      ctx.fillRect(seed % 1024, Math.floor(seed / 1024) % 1280, 1 + (k % 5), 1)
    }
    const tex = new T.CanvasTexture(cvs)
    tex.colorSpace = T.SRGBColorSpace
    tex.anisotropy = 8
    const foil = new T.CanvasTexture(mask)
    const mat = new T.MeshStandardMaterial({
      map: tex,
      metalnessMap: foil,
      metalness: 0.89,
      roughness: 0.64,
      side: back ? T.BackSide : T.FrontSide,
    })
    mat.onBeforeCompile = (s) => {
      s.fragmentShader = s.fragmentShader
        .replace(
          '#include <roughnessmap_fragment>',
          `
   vec2 uvPaper=vMapUv*vec2(4.,5.);
   vec2 edge=abs(fract(uvPaper)-.5);
   float valley=exp(-(.5-max(edge.x,edge.y))*55.);
   float wire=texture2D(metalnessMap,vMapUv).r;
   float grain=fract(sin(dot(floor(vMapUv*vec2(1400.,1900.)),vec2(36.5,57.3)))*4832.)-.5;
   float brush=sin(uvPaper.x*117.+sin(uvPaper.y*92.));
   float roughnessFactor=mix(.8,.245+.045*brush+.055*grain,wire);
  `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
   vec3 r=reflect(-normalize(vViewPosition),normal);
   float flash=r.x+.33*r.y+.085*brush+.06*sin(uvPaper.y*13.);
   vec3 copper=outgoingLight*.64+vec3(1.,.37,.12)*(.34+.16*brush+.17*grain)+vec3(1.,.71,.38)*exp(-29.*flash*flash);
   vec3 pulp=outgoingLight*(1.+grain*.12-.33*valley);
   pulp+=vec3(.081,.052,.021)*pow(1.-abs(dot(normal,normalize(vViewPosition))),1.5);
   float spot=exp(-pow(abs(uvPaper.x-1.)*1.25,4.)-pow(abs(uvPaper.y-4.)*2.3,4.));
   pulp*=1.-spot*.37*(1.-smoothstep(.29,.62,diffuseColor.r));
   outgoingLight=mix(pulp,copper,wire);
   #include <opaque_fragment>
  `,
        )
    }
    return mat
  }
  const front = maps(false),
    back = maps(true)
  const panels = []
  // Material coordinates stay fixed. Separate wings meet along the two hinge axes.
  for (let j = 0; j < 5; j++)
    for (let i = 0; i < 4; i++) {
      const n = j * 4 + i,
        panel = new T.Group(),
        geo = new T.PlaneGeometry(0.999, 0.999, 20, 20)
      const uv = geo.attributes.uv,
        xyz = geo.attributes.position
      for (let k = 0; k < uv.count; k++) {
        const u = uv.getX(k),
          v = uv.getY(k)
        xyz.setZ(
          k,
          (0.013 + 0.004 * Math.sin(n)) * Math.sin(Math.PI * u) * Math.sin(Math.PI * v) +
            0.004 * Math.sin(5 * u + 2 * n) * Math.sin(6 * v) +
            0.004 * Math.exp(-Math.min(u, 1 - u, v, 1 - v) * 55),
        )
        uv.setXY(k, (i + u) / 4, 1 - (j + 1 - v) / 5)
      }
      geo.computeVertexNormals()
      for (const mat of [front, back]) {
        const sheet = new T.Mesh(geo, mat)
        sheet.receiveShadow = true
        sheet.castShadow = mat === front
        panel.add(sheet)
      }
      scene.add(panel)
      panels.push(panel)
    }
  function projection(words) {
    const c = document.createElement('canvas')
    c.width = 1024
    c.height = 512
    const g = c.getContext('2d')
    const halo = g.createRadialGradient(512, 256, 10, 512, 256, 465)
    halo.addColorStop(0, '#64bfff2e')
    halo.addColorStop(1, '#72ccff00')
    g.save()
    g.translate(0, 128)
    g.scale(1, 0.5)
    g.fillStyle = halo
    g.fillRect(0, -256, 1024, 1024)
    g.restore()
    g.fillStyle = '#efffff'
    g.font = 'italic bold 138px Georgia'
    g.textAlign = 'center'
    g.shadowColor = '#8bffff'
    g.shadowBlur = 9
    words.forEach((w, i) => g.fillText(w, 512, 199 + i * 160, 965))
    const map = new T.CanvasTexture(c)
    map.anisotropy = 8
    const mesh = new T.Mesh(
      new T.PlaneGeometry(1.97, 0.98, 24, 1),
      new T.MeshBasicMaterial({
        map,
        toneMapped: false,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    )
    scene.add(mesh)
    return mesh
  }
  const beams = [projection(['Can rain', 'be a roof?']), projection(['A pause', 'in sunlight?'])]
  const glow = new T.PointLight(0xb5f8ff, 0, 2)
  // At zero intensity this occupies the same light slot as the bird,
  // avoiding a second shader variant for every surface during a dissolve.
  scene.add(glow)

  const smooth = T.MathUtils.smootherstep
  return function pose(progress, choice = 0, dusk = 0) {
    const t = progress,
      wall = 1.56 * smooth(t, 0.22, 0.82),
      a = 2.086 * smooth(t, 0, 0.68),
      b = 2.086 * smooth(t, 0.35, 0.95)
    const side = Math.sin(wall),
      up = Math.cos(wall)
    function wing(d, r) {
      const f = Math.min(d, 1),
        g = Math.max(0, d - 1)
      return [f * Math.cos(r) + g * Math.cos(2 * r), f * Math.sin(r) + g * Math.sin(2 * r)]
    }
    panels.forEach((p, n) => {
      const i = n % 4,
        j = Math.floor(n / 4)
      let x = i - 1.5,
        z = j - 2,
        y = 0,
        rx = 0,
        rz = 0
      if (i < 2 && j < 3) {
        y = (0.5 - z) * side
        z = 0.5 - (0.5 - z) * up
        rx = wall
      } else if (i >= 2 && j < 2) {
        const [d, h] = wing(1.5 - j, a)
        z = -0.5 - d
        y = h
        rx = a * (2 - j)
      } else if (i >= 2 && j >= 3) {
        ;[x, y] = wing(i - 1.5, b)
        rz = b * (i - 1)
      } else if (i === 0 && j === 3) {
        rz = -1.49 * smooth(t, 0.54, 0.94)
        x = -1 - 0.5 * Math.cos(rz)
        y = -0.5 * Math.sin(rz)
      }
      p.position.set(x, y, z)
      p.rotation.set(rx, 0, rz)
      p.rotateX(-Math.PI / 2)
      if (i < 2 && j < 3) {
        // A shallow valley through the standing leaf catches the projection.
        const bend = (i === 0 ? 0.16 : -0.16) * smooth(t, 0.35, 0.96)
        p.translateX(i === 0 ? 0.5 : -0.5)
        p.rotateY(bend)
        p.translateX(i === 0 ? -0.5 : 0.5)
      }
    })
    const lit = smooth(t, 0.79, 0.99)
    front.color.setScalar(gallery ? 0.72 - 0.435 * lit : 1 - 0.815 * lit)
    back.color.setScalar(gallery ? 0.55 - 0.28 * lit : 0.87 - 0.7 * lit)

    beams.forEach((m, k) => {
      m.visible = k === choice && lit > 0
      m.material.opacity = lit
      m.material.color.setScalar(1.48 + dusk * 1.2)
      const panel = panels[k ? 14 : 0]
      m.position.copy(panel.position)
      m.quaternion.copy(panel.quaternion)
      if (!k) {
        const bend = 0.16 * smooth(t, 0.35, 0.96)
        m.translateX(0.5)
        m.rotateY(-bend)
        m.translateX(-0.5)
        const pos = m.geometry.attributes.position
        for (let i = 0; i < pos.count; i++) pos.setZ(i, Math.abs(pos.getX(i)) * Math.tan(bend))
        pos.needsUpdate = true
      }
      if (k) {
        m.rotateZ(Math.PI / 2)
        m.rotateX(Math.PI)
      } else m.translateY(-0.5)
      m.translateX(k ? -0.5 : 0.5)
      m.translateZ(0.014)
    })
    glow.intensity = gallery ? 0 : lit * 0.042
    glow.position.copy(beams[choice].position).add(new T.Vector3(0, 0.38, 0.42))
    return lit
  }
}
