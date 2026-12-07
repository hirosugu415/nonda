// VAPID 鍵（プッシュ通知用の鍵ペア）を作るスクリプト: npm run gen-vapid
const { subtle } = globalThis.crypto
const b64u = (buf) => Buffer.from(buf).toString('base64url')

const kp = await subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify'])
const pub = await subtle.exportKey('raw', kp.publicKey)
const jwk = await subtle.exportKey('jwk', kp.privateKey)

console.log('VAPID_PUBLIC_KEY  =', b64u(pub))
console.log('VAPID_PRIVATE_KEY =', jwk.d)
