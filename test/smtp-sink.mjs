// A fake SMTP server for tests: accepts one session at a time on 127.0.0.1, answers just enough SMTP (EHLO, AUTH,
// MAIL, RCPT, DATA, QUIT) and keeps each message it receives. Nothing is ever delivered anywhere.
import { createServer } from 'node:net';

export function smtpSink(port = 9613) {
  const messages = [];
  const server = createServer((socket) => {
    let data = false;
    let current = { from: '', to: [], body: '' };
    let buffer = '';
    const reply = (line) => socket.write(`${line}\r\n`);
    reply('220 sink.local ESMTP test sink');
    socket.on('data', (chunk) => {
      buffer += chunk.toString('utf8');
      let index;
      while ((index = buffer.indexOf('\r\n')) >= 0) {
        const line = buffer.slice(0, index);
        buffer = buffer.slice(index + 2);
        if (data) {
          if (line === '.') {
            data = false;
            messages.push(current);
            current = { from: '', to: [], body: '' };
            reply('250 2.0.0 Ok: queued');
          } else current.body += `${line.startsWith('..') ? line.slice(1) : line}\n`;
          continue;
        }
        const verb = line.split(' ')[0].toUpperCase();
        if (verb === 'EHLO') socket.write('250-sink.local\r\n250-AUTH PLAIN LOGIN\r\n250 8BITMIME\r\n');
        else if (verb === 'HELO') reply('250 sink.local');
        else if (verb === 'AUTH') reply('235 2.7.0 Authentication successful');
        else if (verb === 'MAIL') {
          current.from = line;
          reply('250 2.1.0 Ok');
        } else if (verb === 'RCPT') {
          current.to.push(line);
          reply('250 2.1.5 Ok');
        } else if (verb === 'DATA') {
          data = true;
          reply('354 End data with <CR><LF>.<CR><LF>');
        } else if (verb === 'QUIT') {
          reply('221 2.0.0 Bye');
          socket.end();
        } else if (verb === 'RSET' || verb === 'NOOP') reply('250 Ok');
        else reply('502 5.5.2 Not implemented');
      }
    });
  });
  return new Promise((resolve) => server.listen(port, '127.0.0.1', () => resolve({ messages, close: () => new Promise((done) => server.close(done)) })));
}
