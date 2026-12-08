// Defensa/prueba de ausencia de red en Node y sus workers; NO sandbox del SO.
const net = require('node:net');
const http = require('node:http');
const https = require('node:https');
const dns = require('node:dns');
const tls = require('node:tls');
const dgram = require('node:dgram');
const deny = () => { throw Error('OCR_NETWORK_FORBIDDEN'); };
net.Socket.prototype.connect = deny;
tls.connect = deny;
http.request = deny; http.get = deny; https.request = deny; https.get = deny;
dns.lookup = deny; dns.resolve = deny;
dgram.createSocket = deny;
globalThis.fetch = deny;
