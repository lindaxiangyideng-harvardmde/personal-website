// Serve the production build on one local Wi-Fi interface. This intentionally
// does not start the development server, a public tunnel, or the deploy script.
import { networkInterfaces } from 'node:os'
import { execFileSync, spawn } from 'node:child_process'
import { existsSync } from 'node:fs'

function wifiDevice() {
  if (process.platform !== 'darwin') return
  const ports = execFileSync('/usr/sbin/networksetup', ['-listallhardwareports'], { encoding: 'utf8' })
  return ports.match(/Hardware Port: (?:Wi-Fi|AirPort)\s+Device: (\w+)/)?.[1] ?? 'en0'
}
const preferred = process.env.GARDEN_INTERFACE || wifiDevice()
const devices = Object.entries(networkInterfaces()).filter(([name]) =>
  preferred ? name === preferred : /^(wlan|wlp|Wi-Fi|en0)/i.test(name),
)
const address = devices
  .flatMap(([, addrs]) => addrs)
  .find(
    ({ address, internal, family }) =>
      !internal && family === 'IPv4' && /^(?:10\.|192\.168\.|172\.(?:1[6-9]|2\d|3[01])\.)/.test(address),
  )?.address
if (!address)
  throw Error(
    'Connect the computer and phone to the same private Wi-Fi network. No private Wi-Fi address found.',
  )
if (!existsSync('dist/server/index.js')) throw Error('Run npm run build first.')
const port = 3168
console.log(
  'On the same Wi-Fi, open http://' + address + ':' + port + '/ in Safari. Press Ctrl+C here to stop.',
)
const server = spawn(
  'node_modules/.bin/vinext',
  ['start', '--hostname', address, '--port', String(port)],
  {
    stdio: 'inherit',
    env: { ...process.env, WRANGLER_LOG_PATH: '.wrangler/wrangler.log' },
  },
)
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.once(signal, () => {
    server.kill(signal)
  })
}
server.once('exit', (code) => {
  process.exitCode = code ?? 0
})
