import { readFile, writeFile } from 'node:fs/promises'

const configFile = new URL('../vercel.json', import.meta.url)
const config = JSON.parse(await readFile(configFile, 'utf8'))
const rewrites = config.rewrites.filter(rule => rule.destination.startsWith('https://'))
const argument = process.argv[2]

function backendOrigin(value) {
  const url = URL.parse(value ?? '')
  if (!url || url.protocol !== 'https:' || url.port || url.username || url.password
    || url.href !== url.origin + '/' || !url.hostname.includes('.') || url.hostname.endsWith('.invalid')) {
    throw new Error('Use the backend project’s public HTTPS origin, without a path, port or credentials.')
  }
  return url.origin
}

try {
  if (rewrites.length !== 3) throw new Error('Expected three HTTPS rewrites in vercel.json.')
  if (argument === '--check') {
    const origins = new Set(rewrites.map(rule => backendOrigin(new URL(rule.destination).origin)))
    if (origins.size !== 1) throw new Error('All backend rewrites must point to the same backend project.')
  } else {
    const origin = backendOrigin(argument)
    for (const rule of rewrites) rule.destination = origin + new URL(rule.destination).pathname
    await writeFile(configFile, JSON.stringify(config, null, 2) + '\n')
    console.log('Updated the public backend origin in vercel.json.')
  }
} catch (error) {
  console.error(error.message + ' See DEPLOYMENT.md.')
  process.exitCode = 1
}
