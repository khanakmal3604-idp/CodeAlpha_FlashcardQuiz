// Local cross-platform Android demo build. The signing material stays outside the repository.
import { spawnSync } from 'node:child_process'
import { resolve, join, delimiter } from 'node:path'
import {
  mkdirSync,
  existsSync,
  readdirSync,
  copyFileSync,
  writeFileSync,
  readFileSync,
  rmSync,
} from 'node:fs'
import { homedir } from 'node:os'
import { randomBytes } from 'node:crypto'
import sharp from 'sharp'
const env = process.env
const sdk =
  env.ANDROID_HOME || env.ANDROID_SDK_ROOT || join(homedir(), 'AppData', 'Local', 'Android', 'Sdk')
const bin = resolve(env.BUILD_TOOLS || join(sdk, 'build-tools', '35.0.0'))
const jar = resolve(env.ANDROID_JAR || join(sdk, 'platforms', 'android-35', 'android.jar'))
const ext = process.platform === 'win32' ? '.exe' : ''
const tool = (name) => join(bin, name + ext)
const work = resolve('android/build')
function run(command, args, cwd = process.cwd()) {
  const r = spawnSync(command, args, { stdio: 'inherit', cwd })
  if (r.error) throw r.error
  if (r.status !== 0) throw Error('Build stopped at ' + command)
}
if (!existsSync(jar) || !existsSync(tool('aapt2')))
  throw Error('Install Android Platform 35 and Build Tools 35.0.0, then set ANDROID_HOME.')
rmSync(work, { recursive: true, force: true })
for (const folder of ['classes', 'res/drawable', 'res/values', 'assets'])
  mkdirSync(join(work, folder), { recursive: true })
copyFileSync('dist/RecallIQ.html', work + '/assets/RecallIQ.html')
copyFileSync('android/styles.xml', work + '/res/values/styles.xml')
await sharp('dist/icon-512.png')
  .resize(192, 192)
  .png()
  .toFile(work + '/res/drawable/icon.png')
run(tool('aapt2'), ['compile', '--dir', work + '/res', '-o', work + '/res.zip'])
run(tool('aapt2'), [
  'link',
  '-o',
  work + '/base.apk',
  '-I',
  jar,
  '--manifest',
  'android/AndroidManifest.xml',
  '-A',
  work + '/assets',
  work + '/res.zip',
])
const args = [
  '-source',
  '8',
  '-target',
  '8',
  '-encoding',
  'UTF-8',
  '-bootclasspath',
  jar + delimiter + join(bin, 'core-lambda-stubs.jar'),
  '-d',
  work + '/classes',
  'android/MainActivity.java',
]
if (env.ECJ) run('java', ['-jar', resolve(env.ECJ), ...args])
else run('javac', args)
const classes = work + '/classes/app/recalliq'
run('java', [
  '-cp',
  join(bin, 'lib/d8.jar'),
  'com.android.tools.r8.D8',
  '--min-api',
  '26',
  '--lib',
  jar,
  '--output',
  work,
  ...readdirSync(classes)
    .filter((f) => f.endsWith('.class'))
    .map((f) => classes + '/' + f),
])
run(tool('aapt'), ['add', 'base.apk', 'classes.dex'], work)
run(tool('zipalign'), ['-f', '4', 'base.apk', 'aligned.apk'], work)
const dir = join(homedir(), '.recalliq-local')
const store = join(dir, 'demo.p12'),
  secret = join(dir, 'demo.password')
mkdirSync(dir, { recursive: true, mode: 0o700 })
if (!existsSync(secret) && !existsSync(store))
  writeFileSync(secret, randomBytes(32).toString('hex'), { mode: 0o600 })
env.RECALLIQ_BUILD_PASS = readFileSync(secret, 'utf8').trim()
if (!existsSync(store))
  run('keytool', [
    '-genkeypair',
    '-keystore',
    store,
    '-storetype',
    'PKCS12',
    '-alias',
    'recalliq',
    '-storepass:env',
    'RECALLIQ_BUILD_PASS',
    '-keyalg',
    'RSA',
    '-keysize',
    '2048',
    '-validity',
    '3650',
    '-dname',
    'CN=RecallIQ Local Demo',
  ])
const sign = ['-jar', join(bin, 'lib/apksigner.jar')]
const output = resolve('dist/RecallIQ.apk')
run('java', [
  ...sign,
  'sign',
  '--ks',
  store,
  '--ks-pass',
  'env:RECALLIQ_BUILD_PASS',
  '--out',
  output,
  work + '/aligned.apk',
])
delete env.RECALLIQ_BUILD_PASS
run('java', [...sign, 'verify', '--verbose', output])
run(tool('zipalign'), ['-c', '4', output])
console.log('Verified ' + output)
