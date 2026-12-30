import { poolZ, poolHalfLength, backEdge, frontEdge } from './court.mjs'
import { blossom, leaflet, pendulous } from './spring.mjs'
import { joinery } from './joinery.mjs'
import { ramblers } from './ramblers.mjs'
import { arcade } from './arcade.mjs' // Garden Path III. All positions in metres in the existing hall coordinate frame.
import * as T from 'three'

const V = (...a) => new T.Vector3(...a),
  Y = V(0, 1, 0),
  tau = 2 * Math.PI
const radial = (t) => V(Math.cos(t), 0, Math.sin(t))
export function conservatory({ mesh, geo, twig, box, palette, blade }) {
  arcade({ geo, twig, box })
  joinery({ geo, twig, box })
  let seed = 234986
  const R = () => (seed = (seed * 16807) % 2147483647) / 2147483647,
    D = () => R() - 0.5
  Object.assign(palette, {
    Anther: 0xedb267,
    SpringLeaf: 0xc3da9d,
    RoseLeaf: 0xbdd39c,
    Tree1: 0xa7c599,
    Tree2: 0xffeba1,
    Tree3: 0xceeab8,
    Tree4: 0x889e6e,
    Frond1: 0xcfdcb0,
    Frond2: 0xffec9e,
    PetalLight: 0xffeadb,
    PetalPink: 0xffa2ab,
    PetalDeep: 0xe08382,
    DarkBronze: 0x324f46,
    Ochre: 0xaf864d,
    Moss: 0x475c27,
    Umber: 0x685036,
  })
  // Individual honed marble tile faces and a continuous recess at the water court.
  const tileIDs = [
    [0.07, 0.217, 0.45, 0.431],
    [0.48, 0.227, 0.68, 0.427],
    [0.32, 0.456, 0.575, 0.67],
    [0.613, 0.46, 0.895, 0.664],
    [0.36, 0.705, 0.64, 0.97],
    [0.69, 0.705, 0.936, 0.969],
    [0.36, 0.012, 0.63, 0.19],
  ]
  function paving(x0, x1, z0, z1) {
    if (x1 - x0 < 0.012 || z1 - z0 < 0.012) return
    const [u, v, a, b] = tileIDs[Math.floor(R() * tileIDs.length)]
    const ps = [],
      uv = [],
      ix = [],
      turn = R() < 0.5
    for (const [h, inset] of [
      [0.0034, 0.001],
      [0.006, 0.004],
    ]) {
      for (const [x, z] of [
        [0, 0],
        [0, 1],
        [1, 1],
        [1, 0],
      ]) {
        ps.push(V(x ? x1 - inset : x0 + inset, h, z ? z1 - inset : z0 + inset))
        uv.push((turn ? z : x) ? a : u, (turn ? x : z) ? b : v)
      }
    }
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      ix.push(i, j, j + 4, i, j + 4, i + 4)
    }
    ix.push(4, 5, 6, 4, 6, 7)
    const m = ['Flax', 'Chalk', 'Buff'][Math.floor(R() * 3)]
    mesh(
      m,
      ix.map((i) => ps[i]),
      ix.map((_, i) => i),
      ix.flatMap((i) => uv.slice(2 * i, 2 * i + 2)),
    )
  }
  for (let x = -7; x < 7; x++)
    for (let z = -13; z < 13; z++) {
      const xa = [x, ...[-1.025, 2.625].filter((n) => n > x && n < x + 1), x + 1]
      const za = [z, ...[backEdge, frontEdge].filter((n) => n > z && n < z + 1), z + 1]
      if (x >= 3 || x < -2 || z >= frontEdge || z + 1 <= backEdge) {
        paving(x, x + 1, z, z + 1)
        continue
      }
      for (let a = 1; a < xa.length; a++)
        for (let b = 1; b < za.length; b++) {
          if (xa[a - 1] >= -1.025 && xa[a] <= 2.625 && za[b - 1] >= backEdge && za[b] <= frontEdge) continue
          paving(xa[a - 1], xa[a], za[b - 1], za[b])
        }
    }
  for (const s of [-1, 1]) {
    for (const [x, w] of [
      [4.53, 0.012],
      [4.6, 0.055],
      [4.68, 0.012],
    ])
      box(w > 0.02 ? 'Patina' : 'Fillet', s * x, 0.007, 0, w, 0.002, 25.94, 0)
  }
  // Cap the limestone pool rim and pick up the same fine lines as the walking path.
  for (const s of [-1, 1]) {
    for (const [w, h, y] of [
      [0.207, 0.046, 0.069],
      [0.174, 0.019, 0.037],
    ]) {
      box('Shell', 0.8 + s * 1.74, y, poolZ, w, h, 4.16, 0.005)
      box('Shell', 0.8, y, poolZ + s * poolHalfLength, 3.26, h, w, 0.005)
    }
    box('Fillet', 0.8 + s * 1.79, 0.093, poolZ, 0.012, 0.003, 3.91, 0)
    box('Fillet', 0.8, 0.093, poolZ + s * 1.955, 3.59, 0.003, 0.012, 0)
  }
  // Leaf cards follow the supporting branch, not the camera. Each strip has
  // cross-section camber, tapered droop and an independent roll.
  function leaves(p, dir, width, roll, fern = false, cherry = false) {
    const len = dir.length(),
      axis = dir.clone().normalize()
    const across = V().crossVectors(axis, Y).normalize().applyAxisAngle(axis, roll)
    const bend = -len * (0.13 + R() * 0.34),
      ps = [],
      uv = [],
      ix = []
    const mat = fern ? 'Frond' + (R() < 0.25 ? 2 : 1) : 'Tree' + (1 + Math.floor(R() * 4))
    if (cherry) {
      const mid = dir.clone().multiplyScalar(0.87)
      twig('Umber', p, p.clone().add(mid), 0.0018, 0.0007, 3)
      for (const k of [-1, 0, 1]) {
        const start = p.clone().addScaledVector(mid, k === 0 ? 0.93 : 0.48 + 0.14 * k)
        const tip = dir
          .clone()
          .multiplyScalar(k === 0 ? 0.41 : 0.32)
          .addScaledVector(across, k * width * 0.94)
        tip.y += 0.02 * Math.sin(p.y * 58 + k)
        leaflet(
          mesh,
          'SpringLeaf',
          start,
          tip,
          width * (k === 0 ? 0.44 : 0.36),
          roll + k * 0.7,
          0.047,
          4,
        )
      }
      return
    }
    const rows = fern ? 6 : 3
    for (let j = 0; j <= rows; j++) {
      const f = j / rows
      for (let k = -1; k <= 1; k++) {
        const q = p
          .clone()
          .addScaledVector(dir, f)
          .addScaledVector(across, width * k * (fern ? 1.03 - 0.38 * f : 1))
        q.y += f * f * bend + Math.abs(k) * width * 0.16
        if (fern) q.y += Math.sin(Math.PI * f) * len * 0.19 - f * f * len * 0.46
        ps.push(q)
        if (fern) uv.push(0.171 + 0.806 * f, 0.258 + (k < 0 ? 0.243 : 0.212) * k)
        else
          uv.push(
            0.705 - 0.022 * f + (k === 1 ? 0.115 + 0.029 * Math.sin(f * Math.PI) : 0.147) * k,
            0.642 - 0.637 * f,
          )
      }
      if (j)
        for (let k = 0; k < 2; k++) {
          const a = 3 * j - 3 + k
          ix.push(a, a + 1, a + 3, a + 1, a + 4, a + 3)
        }
    }
    mesh(mat, ps, ix, uv)
  }
  function branch(a, b, r0, r1) {
    const mid = a.clone().lerp(b, 0.52)
    mid.x += D() * 0.153
    mid.z += D() * 0.145
    const c = new T.CatmullRomCurve3([a, mid, b])
    const tube = new T.TubeGeometry(c, 10, 1, 16, false),
      pos = tube.attributes.position
    for (let j = 0; j <= 10; j++) {
      const p = c.getPointAt(j / 10)
      for (let k = 0; k <= 16; k++) {
        const i = j * 17 + k,
          q = V()
            .fromBufferAttribute(pos, i)
            .sub(p)
            .multiplyScalar(
              (r0 + ((r1 - r0) * j) / 10) * (1 + 0.075 * Math.cos((k * Math.PI * 3) / 8 + j * 0.16)),
            )
            .add(p)
        pos.setXYZ(i, q.x, q.y, q.z)
      }
    }
    geo('Bark', tube, 0, 0, 0)
  }
  // Small cupped blossoms in sprays with a deliberate mix of opening angles.
  function bloom(p, scale, dir) {
    const spin = R() * tau
    const tone = R() < 0.55 ? 'PetalLight' : R() < 0.86 ? 'PetalPink' : 'PetalDeep'
    blossom(mesh, p, scale, dir, spin, tone)
  }
  function tree(x, z, height, spread, lean, pink = false, rootX = x) {
    const base = V(rootX, 0.46, z),
      knot = V(x + lean * 0.29, height * 0.36, z + 0.03),
      fork = V(x + lean * 0.73, height * 0.537, z - 0.12)
    branch(base, knot, 0.171, 0.103)
    branch(knot, fork, 0.109, 0.083)
    for (const [joint, r] of [
      [knot, 0.109],
      [fork, 0.082],
    ]) {
      // Lathed UVs allow the end grain to meet the taper even on acute bends.
      const cap = new T.SphereGeometry(r, 13, 9)
      geo('Bark', cap, ...joint.toArray())
    }
    for (let i = 0; i < 10; i++) {
      const start = knot.clone().lerp(fork, 0.22 + 0.78 * R())
      const t = i * 2.4 + 0.3,
        v = radial(t),
        r = spread * (0.37 + 0.68 * R())
      const elbow = start.clone().addScaledVector(v, r * 0.43)
      elbow.y = height * (0.47 + 0.22 * R())
      elbow.x += lean * 0.22
      const tip = elbow.clone().addScaledVector(v, r * 0.55)
      tip.y = height * (0.61 + 0.32 * R())
      // A tapered, continuous leader keeps the crown from looking like forked rods.
      elbow.y = 0.61 * start.y + 0.39 * tip.y + (elbow.y - 0.5 * (start.y + tip.y)) * 0.24
      const off = V(D() * 0.091, D() * 0.145, D() * 0.136)
      const path = new T.CatmullRomCurve3([
        start,
        start.clone().lerp(elbow, 0.61).add(off),
        elbow,
        elbow.clone().lerp(tip, 0.52).sub(off),
        tip,
      ])
      const leader = new T.TubeGeometry(path, 16, 1, 12, false)
      const verts = leader.attributes.position
      for (let n = 0; n <= 16; n++) {
        const pivot = path.getPointAt(n / 16)
        for (let m = 0; m < 13; m++) {
          const id = n * 13 + m
          const pt = V()
            .fromBufferAttribute(verts, id)
            .sub(pivot)
            .multiplyScalar(
              (0.056 - (0.045 * n) / 16) * (1 + 0.087 * Math.sin(((Math.PI * 2) / 3) * m + n * 0.33)),
            )
            .add(pivot)
          verts.setXYZ(id, ...pt.toArray())
        }
      }
      geo('Bark', leader, 0, 0, 0)
      R()

      for (let j = 0; j < 7; j++) {
        const a = path.getPointAt(0.48 + 0.52 * R())
        const b = a.clone().addScaledVector(radial(t + D() * 3.86), 0.28 + R() * 0.68)
        b.y += 0.02 + R() * 0.59
        twig('Bark', a, b, 0.014, 0.003)
        for (let k = 0; k < 6; k++) {
          const c = a.clone().lerp(b, 0.31 + 0.68 * R())
          const d = c.clone().addScaledVector(radial(j + k * 2.4), 0.12 + 0.29 * R())
          d.y += 0.07 + D() * 0.41
          twig('Umber', c, d, 0.004, 0.001, 3)
          for (let l = 0; l < (pink ? 3 : 5); l++) {
            const q = c.clone().lerp(d, 0.29 + R() * 0.7)
            const len = 0.25 + 0.25 * R(),
              dir = radial(t + l * 2.4 + k).multiplyScalar(len)
            dir.y = D() * 0.38 + 0.1
            if (pink) dir.multiplyScalar(0.65)
            leaves(q, dir, len * (pink ? 0.225 : 0.28), D() * 2.64, l === 1 && !pink, pink)
          }
          if (pink)
            for (let l = 0; l < 10; l++) {
              const stalk = c.clone().lerp(d, 0.25 + 0.75 * R())
              const offset = V(D() * 0.128, D() * 0.14, D() * 0.126)
              const q = stalk.clone().add(offset)
              const scale = 0.027 + R() * 0.048
              const facing = V(D(), D(), D()).addScaledVector(offset, 7).normalize()
              if (l < 8 || q.y < 3.1) {
                twig('Umber', stalk, q, 0.00125, 0.0008, 3)
                bloom(q, scale, facing)
              } else {
                R()
                if (R() >= 0.55) R()
              }
            }
        }
      }
    }
  }
  // Planting heights stay below the view from the entrance to the globe.
  function bed(x, z, w, d, flowering) {
    box('Honey', x, 0.24, z, w, 0.475, d, 0.009)
    box('Earth', x, 0.489, z, w - 0.14, 0.03, d - 0.14, 0)
    for (const [y, depth, lift] of [
      [0.064, 0.109, 0.036],
      [0.154, 0.032, 0.018],
      [0.419, 0.04, 0.032],
      [0.497, 0.097, 0.068],
    ]) {
      for (const s of [-1, 1]) {
        box('Shell', x + s * (w / 2 - 0.04), y, z, 0.11 + lift, depth, d + lift, 0.008)
        // A 1 mm bed joint at each end. Coplanar caps produced black corners in Cycles.
        const clearSpan = w - 2 * 0.04 - (0.11 + lift)
        box('Shell', x, y, z + s * (d / 2 - 0.04), clearSpan - 0.002, depth, 0.11 + lift, 0.006)
      }
    }
    for (let i = 0; i < w * d * 8; i++) {
      const p = V(x + D() * (w - 0.22), 0.493, z + D() * (d - 0.23))
      const h = 0.13 + R() ** 1.6 * 0.46,
        q = p.clone().add(V(D() * 0.25, h, D() * 0.27))
      twig('Moss', p, q, 0.004, 0.002, 4)
      for (let j = 0; j < 6; j++) {
        const dir = radial(i + j * 2.4).multiplyScalar(0.19 + 0.24 * R())
        dir.y = 0.16 + 0.23 * R()
        leaves(p.clone().lerp(q, 0.15 + 0.82 * R()), dir, 0.09 + 0.037 * R(), 1.8 * D(), j % 3 !== 0)
      }
      if (flowering && i % 3 === 0) {
        const top = q.clone().add(V(0.09 * D(), 0.11 + 0.21 * R(), 0.12 * D()))
        twig('Stem', q, top, 0.003, 0.001)
        for (let j = 0; j < 8; j++)
          bloom(
            top.clone().add(V(D() * 0.14, D() * 0.1, D() * 0.14)),
            0.022 + R() * 0.025,
            V(D(), 0.24, D()).normalize(),
          )
      }
    }
  }
  bed(3.69, 7.985, 1.66, 3.09, true)
  // Keep the mature canopy and other beds independent of this bed’s area.
  seed = 991342139
  bed(-3.93, -0.68, 1.6, 4.3, true)
  bed(3.65, -3.48, 1.66, 4.46, true)
  bed(-5.9, -8.46, 1.36, 6.55, false)
  bed(6.05, -9.89, 1.3, 4.7, true)
  tree(2.85, 6.68, 4.59, 2.18, -1.64, true, 3.42)
  tree(-4.46, -1.18, 4.52, 1.37, -0.46)
  tree(3.78, -3.14, 4.9, 2.08, 0.2, true)
  tree(-5.81, -8.38, 4.7, 1.15, 0.39)
  bed(-3.9, 3.82, 1.46, 4.73, true)
  // Two low banks link the balustrade and terminal arch to the greenhouse.
  bed(-3.57, -12.14, 2.49, 1.15, true)
  bed(2.82, -9.18, 1.08, 1.42, true)
  pendulous({ mesh, geo, twig })
  ramblers({ mesh, twig, blade, palette })
  // Curved fronds cascade into the sunlight. Each leaflet is alpha tested
  // against the same texture in the shadow pass.
  for (const [x, z, side] of [
    [3.29, 8.12, -1],
    [3.01, 7.44, -1],
    [2.98, 6.68, -1],
    [-3.21, 5.8, 1],
    [-3.22, 3.54, 1],
    [2.98, -1.61, -1],
    [5.56, -10.54, -1],
  ]) {
    for (let j = 0; j < 16; j++) {
      const p = V(x + 0.08 * D(), 0.555, z + 0.28 * D())
      const a = D() * 3.82
      const v = V(side * Math.cos(a), 0.17 + R() * 0.43, Math.sin(a)).multiplyScalar(0.42 + 0.445 * R())
      const size = 0.13 + 0.055 * R(),
        roll = D() * 1.47
      if (j < 7) leaves(p, v.multiplyScalar(0.77), size * 0.76, roll, true)
      else {
        R()
        R()
      }
    }
  }
  // Slender trailing tendrils at the mouth of the pergola.
  for (const [x, z, height] of [
    [-5.64, 3.52, 1.18],
    [-4.44, 3.49, 0.94],
    [-4.14, 3.5, 0.72],
    [-3.56, 3.47, 1.15],
    [-3.27, 0.77, 1.0],
    [4.92, -8.35, 1.31],
  ]) {
    for (let k = 0; k < 4; k++) {
      let a = V(x + D() * 0.21, x < 0 ? 3.87 : 3.83, z + 0.04 * D())
      const length = height * (0.52 + R() * 0.74)
      for (let j = 1; j <= 13; j++) {
        const b = a.clone().add(V(0.028 * D(), -length / 13, 0.068 * D()))
        twig('Moss', a, b, 0.003, 0.002, 4)
        const d = radial(k * 2.39 + j * 2.9).multiplyScalar(0.066 + R() * 0.084)
        d.y = -0.04 * R()
        blade(R() < 0.48 ? 'Laurel' : 'Olive', b, d, 0.041, -0.045, 0.009, 3, false, D() * 1.3)
        a = b
      }
    }
  }
  // Cascades grow from a common root on the sill, over the edge of the coping.
  const trails = [
    [-3.19, 5.61, 1],
    [-3.19, 4.81, 1],
    [-3.21, 3.77, 1],
    [3.27, 9.2, -1],
    [3.27, 8.77, -1],
    [2.96, 7.42, -1],
    [2.97, 6.59, -1],
    [-3.17, 0.01, 1],
    [2.87, -1.99, -1],
    [2.87, -2.28, -1],
    [2.87, -4.7, -1],
    [5.48, -10.65, -1],
    [5.48, -9.5, -1],
  ]
  for (const [x, z, sign] of trails) {
    for (let j = 0; j < 4; j++) {
      const h = 0.13 + 0.37 * R(),
        reach = 0.12 + R() * 0.15
      let p = V(x, 0.52, z + D() * 0.31)
      for (let k = 1; k <= 7; k++) {
        const t = k / 7,
          v = V(
            x + sign * reach * Math.sin(t * 1.96),
            0.52 + 0.16 * Math.sin(4 * t) - t * 0.68 * h,
            z + 0.18 * Math.sin(t * 3 + j),
          )
        twig('Stem', p, v, 0.003, 0.002, 4)
        for (let l = 0; l < 2; l++)
          blade(
            R() < 0.6 ? 'Laurel' : 'Olive',
            v,
            V(sign * 0.071, 0.033, D() * 0.22),
            0.042,
            -0.093,
            0.005,
            2,
            false,
            D() * 1.6,
          )
        p = v
      }
    }
  }
  // A few floating petals and the fallen trail under the flowering trees.
  for (let k = 0; k < 186; k++) {
    const floating = k < 24,
      x = floating ? 2.39 - R() ** 2 * 3.15 : 2.81 - R() ** 2 * 1.81,
      z = floating ? -3.14 + R() * 3.36 : k % 2 === 0 ? 3.04 + R() * 6.36 : -4.39 - R() ** 2 * 1.5
    blade(
      R() < 0.5 ? 'Milk' : 'Blossom',
      V(x, floating ? -0.026 : 0.012, z),
      radial(tau * R()).multiplyScalar(0.025 + 0.019 * R()),
      0.016,
      0.003,
      0.005,
      3,
      true,
    )
  }
  // Short drooping racemes interrupt the run of dark beams and crown the turn.
  for (const [source, span] of [
    [V(-5.4, 3.91, 3.5), 1.46],
    [V(-3.6, 3.86, 3.5), 0.39],
    [V(5.08, 3.11, -9.07), 0.86],
    [V(-5.41, 3.85, 0.75), 0.89],
  ]) {
    const east = source.x > 0
    for (let i = 0; i < 19; i++) {
      let a = source.clone()
      if (east) a.z += D() * 2 * span
      else a.x += D() * 2 * span
      const h = 0.18 + R() ** 2 * 0.84
      for (let j = 0; j < 8; j++) {
        const b = a.clone().add(V(D() * 0.084, -h * 0.125, D() * 0.09))
        twig('Moss', a, b, 0.003, 0.002, 4)
        leaves(
          b,
          radial(i + j * 2.4)
            .multiplyScalar(0.13 + 0.18 * R())
            .add(V(0, 0.03, 0)),
          0.068,
          1.7 * D(),
        )
        if (j % 3 === 1 && i % 3 === 2)
          for (let l = 0; l < 4; l++)
            bloom(
              b.clone().add(V(D() * 0.086, D() * 0.087, D() * 0.09)),
              0.027,
              V(1, D(), D()).normalize(),
            )
        a = b
      }
    }
  }
  // Spring growth extends beyond the main crown in sparse, sloping sprays.
  const older = V(2.85 - 1.64 * 0.73, 4.59 * 0.537, 6.56)
  const limb = [
    older,
    V(1.36, 2.96, 6.38),
    V(0.96, 3.37, 6.28),
    V(0.48, 3.57, 6.36),
    V(0.03, 3.81, 6.23),
    V(-0.56, 3.88, 6.43),
    V(-1.05, 4.09, 6.52),
  ]
  for (let i = 1; i < limb.length; i++) {
    const a = limb[i - 1],
      b = limb[i]
    if (i === 1) {
      const curve = new T.CatmullRomCurve3(limb)
      const tube = new T.TubeGeometry(curve, 36, 1, 14, false)
      const pos = tube.attributes.position
      for (let j = 0; j <= 36; j++) {
        const center = curve.getPointAt(j / 36)
        for (let k = 0; k <= 14; k++) {
          const id = j * 15 + k
          const q = V()
            .fromBufferAttribute(pos, id)
            .sub(center)
            .multiplyScalar(
              (0.011 + 0.056 * (1 - j / 36) ** 1.22) *
                (1 + 0.06 * Math.cos((k * 6 * Math.PI) / 14 + j * 0.23)),
            )
            .add(center)
          pos.setXYZ(id, ...q.toArray())
        }
      }
      geo('Bark', tube, 0, 0, 0)
    }
    if (i === 1) continue
    for (let j = 0; j < 6; j++) {
      const base = a.clone().lerp(b, R())
      const tip = base.clone().add(V(-0.135 - R() * 0.24, D() * 0.51, 0.95 * D()))
      twig('Umber', base, tip, 0.009, 0.002, 5)
      for (let k = 0; k < 7; k++) {
        const q = base.clone().lerp(tip, 0.2 + 0.8 * R())
        const sprig = q.clone().add(V(0.25 * D(), 0.36 * D(), 0.24 * D()))
        twig('Umber', q, sprig, 0.0035, 0.001, 4)
        for (let f = 0; f < 6; f++) {
          const at = sprig.clone().add(V(0.134 * D(), 0.146 * D(), 0.142 * D()))
          bloom(at, 0.021 + 0.036 * R(), V(D(), D(), D()).normalize())
        }
        if (k % 3 === 0)
          leaves(
            sprig,
            radial(R() * tau)
              .multiplyScalar(0.21)
              .add(V(0, 0.015, 0)),
            0.063,
            D() * 1.43,
          )
      }
    }
  }
  // Drooping side branches soften the timber rail above the existing chimes.
  for (let i = 0; i < 19; i++) {
    let a = V(-6.08 + R() * 2.96, 3.96, 3.5)
    const h = 0.16 + R() ** 2 * 0.84
    for (let j = 0; j < 5; j++) {
      const b = a.clone().add(V(D() * 0.116, -h * 0.2, D() * 0.087))
      twig('Stem', a, b, 0.004, 0.002)
      leaves(
        b,
        radial(j * 2.39 + i)
          .multiplyScalar(0.17)
          .add(V(0, -0.09, 0)),
        0.055,
        D() * 2,
      )
      a = b
    }
  }
}
