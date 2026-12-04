import { SMTPServer } from 'smtp-server';
import { createTransport } from 'nodemailer';
import { isOpaqueToken } from './tokens.js';

export interface ResetMailer {
  sendReset(email: string, token: string): Promise<void>;
}
export function isTestEmail(email: string): boolean {
  return email.length <= 254 && /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)*\.test$/.test(email);
}
export function resetLink(origin: string, token: string): string {
  const url = new URL(origin);
  if (url.protocol !== 'https:' || !['127.0.0.1', 'localhost'].includes(url.hostname)
    || url.origin !== origin || url.username || url.password || !isOpaqueToken(token)) throw Error('INVALID_RESET_LINK');
  return `${origin}/reset-password#token=${token}`;
}
interface CapturedMail { recipient: string; raw: Buffer; expires: number }
export const captureLimits = Object.freeze({ messageBytes: 16384, messages: 20, clients: 4, retentionMs: 15 * 60000 });

// Solo para ensayos locales: sin relay, DNS, archivos, interfaz HTTP ni transporte
// configurable. TLS implícito y CA explícita; jamás degradar a SMTP plano.
export class LocalMailCapture implements ResetMailer {
  private readonly messages: CapturedMail[] = [];
  private readonly server: SMTPServer;
  private transport?: ReturnType<typeof createTransport>;
  private accepting = true;
  private closing?: Promise<void>;
  private sweep?: NodeJS.Timeout;
  private constructor(private readonly origin: string, tls: { cert: Buffer; key: Buffer }) {
    this.server = new SMTPServer({
      ...tls, secure: true, minVersion: 'TLSv1.2', name: 'localhost', logger: false,
      authOptional: true, disabledCommands: ['AUTH', 'STARTTLS', 'VRFY'],
      disableReverseLookup: true, useProxy: false, useXClient: false, useXForward: false,
      maxClients: captureLimits.clients, size: captureLimits.messageBytes, socketTimeout: 3000, closeTimeout: 3000,
      onConnect: (session, callback) => {
        callback(this.accepting && session.remoteAddress === '127.0.0.1' ? undefined : Error('LOCAL_ONLY'));
      },
      onMailFrom: (address, _session, callback) => {
        callback(address.address === 'fincontrol@example.test' ? undefined : Error('SENDER_DENIED'));
      },
      onRcptTo: (address, session, callback) => {
        callback(isTestEmail(address.address) && session.envelope.rcptTo.length < 1 ? undefined : Error('RECIPIENT_DENIED'));
      },
      onData: (stream, session, callback) => {
        const chunks: Buffer[] = [];
        let bytes = 0;
        stream.on('data', (chunk: Buffer) => {
          bytes += chunk.length;
          if (bytes <= captureLimits.messageBytes) chunks.push(Buffer.from(chunk));
        });
        stream.once('error', () => { for (const chunk of chunks) chunk.fill(0); });
        stream.once('end', () => {
          this.purge();
          const recipient = session.envelope.rcptTo[0]?.address;
          const valid = this.accepting && bytes <= captureLimits.messageBytes && !stream.sizeExceeded
            && this.messages.length < captureLimits.messages && recipient && isTestEmail(recipient);
          if (valid) this.messages.push({ recipient, raw: Buffer.concat(chunks), expires: Date.now() + captureLimits.retentionMs });
          for (const chunk of chunks) chunk.fill(0);
          callback(valid ? undefined : Error('CAPTURE_LIMIT'), valid ? 'Captured locally' : undefined);
        });
      },
    });
    // smtp-server también emite error por handshakes rechazados de UN cliente.
    // No convertir un rechazo TLS esperado en caída global del capturador.
    this.server.on('error', () => { if (!this.server.server.listening) this.accepting = false; });
  }
  static async start(tls: { cert: Buffer; key: Buffer; ca: Buffer }, origin: string): Promise<LocalMailCapture> {
    // Validar antes de crear listener. El token sintético no se usa ni se guarda.
    resetLink(origin, 'A'.repeat(43));
    const capture = new LocalMailCapture(origin, tls);
    await new Promise<void>((resolve, reject) => {
      const failed = () => reject(Error('LOCAL_SMTP_START_FAILED'));
      capture.server.once('error', failed);
      capture.server.listen(0, '127.0.0.1', () => { capture.server.off('error', failed); resolve(); });
    });
    const address = capture.server.server.address();
    if (!address || typeof address === 'string' || address.address !== '127.0.0.1') {
      await capture.close(); throw Error('INVALID_LOCAL_SMTP_LISTENER');
    }
    capture.transport = createTransport({
      host: '127.0.0.1', port: address.port, secure: true, name: 'localhost',
      tls: { ca: tls.ca, servername: 'localhost', rejectUnauthorized: true, minVersion: 'TLSv1.2' },
      logger: false, debug: false, transactionLog: false,
      connectionTimeout: 3000, greetingTimeout: 3000, socketTimeout: 3000,
      disableFileAccess: true, disableUrlAccess: true,
    });
    capture.sweep = setInterval(() => { capture.purge(); }, 30000);
    capture.sweep.unref();
    return capture;
  }
  get port(): number {
    const address = this.server.server.address();
    if (!address || typeof address === 'string') throw Error('LOCAL_SMTP_CLOSED');
    return address.port;
  }
  async sendReset(email: string, token: string): Promise<void> {
    if (!this.accepting || !this.transport || !isTestEmail(email)) throw Error('LOCAL_SMTP_UNAVAILABLE');
    const link = resetLink(this.origin, token);
    await this.transport.sendMail({
      from: 'fincontrol@example.test', to: email,
      envelope: { from: 'fincontrol@example.test', to: [email] },
      subject: 'FinControl - recuperacion de prueba',
      text: `Ensayo local, no correo real. Enlace de un solo uso (15 minutos):\n${link}\n`,
      textEncoding: 'base64',
    });
  }
  private purge(): void {
    for (let index = this.messages.length - 1; index >= 0; index--) {
      if (this.messages[index]!.expires <= Date.now()) {
        this.messages[index]!.raw.fill(0); this.messages.splice(index, 1);
      }
    }
  }
  // Acceso solo del proceso operador/pruebas. Nunca registrar ni publicar.
  takeMessages(): CapturedMail[] { this.purge(); return this.messages.splice(0); }
  close(): Promise<void> {
    this.closing ??= (async () => {
      this.accepting = false;
      if (this.sweep) clearInterval(this.sweep);
      this.transport?.close();
      await new Promise<void>(resolve => { this.server.close(resolve); });
      for (const mail of this.messages.splice(0)) mail.raw.fill(0);
    })();
    return this.closing;
  }
}
