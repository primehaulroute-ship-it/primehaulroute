const encoder = new TextEncoder();
const decoder = new TextDecoder();

function smtpError(code, message, cause) {
  const error = new Error(message, cause ? { cause } : undefined);
  error.code = code;
  return error;
}

function encodeBase64(bytes) {
  let binary = "";
  const data = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  for (let offset = 0; offset < data.length; offset += 0x8000) {
    binary += String.fromCharCode(...data.subarray(offset, offset + 0x8000));
  }
  return btoa(binary);
}

function encodeBase64Text(value) {
  return encodeBase64(encoder.encode(String(value ?? "")));
}

function wrapBase64(value, width = 76) {
  return String(value).match(new RegExp(`.{1,${width}}`, "g"))?.join("\r\n") || "";
}

function assertSafeHeader(value, label, maxLength = 500) {
  const text = String(value ?? "").trim();
  if (!text || text.length > maxLength || /[\r\n\0]/.test(text)) {
    throw new Error(`Invalid ${label}.`);
  }
  return text;
}

function assertEmailAddress(value, label) {
  const email = assertSafeHeader(value, label, 254);
  if (!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]{2,}$/.test(email)) {
    throw new Error(`Invalid ${label}.`);
  }
  return email;
}

function createSession(socket) {
  const reader = socket.readable.getReader();
  const writer = socket.writable.getWriter();
  let buffer = "";

  async function readLine() {
    while (true) {
      const index = buffer.indexOf("\r\n");
      if (index >= 0) {
        const line = buffer.slice(0, index);
        buffer = buffer.slice(index + 2);
        return line;
      }
      if (buffer.length > 64 * 1024) throw new Error("SMTP response line is too large.");
      const chunk = await reader.read();
      if (chunk.done) throw new Error("SMTP server closed the connection unexpectedly.");
      buffer += decoder.decode(chunk.value, { stream: true });
    }
  }

  async function readReply(expectedCodes) {
    const lines = [];
    let line = await readLine();
    if (!/^\d{3}[ -]/.test(line)) throw new Error("SMTP server returned an invalid response.");
    const code = Number(line.slice(0, 3));
    lines.push(line);
    while (line[3] === "-") {
      line = await readLine();
      if (!line.startsWith(String(code))) throw new Error("SMTP server returned an incomplete response.");
      lines.push(line);
    }
    if (expectedCodes && !expectedCodes.includes(code)) {
      throw new Error(`SMTP server rejected a command (${code}).`);
    }
    return { code, lines, text: lines.join("\n") };
  }

  async function write(value) {
    await writer.write(encoder.encode(String(value)));
  }

  async function command(value, expectedCodes) {
    await write(`${value}\r\n`);
    return readReply(expectedCodes);
  }

  function release() {
    try { reader.releaseLock(); } catch { /* already released */ }
    try { writer.releaseLock(); } catch { /* already released */ }
  }

  return { readReply, write, command, release };
}

function createMimeMessage({ fromName, fromEmail, to, subject, html, heloName }) {
  const safeFromName = assertSafeHeader(fromName, "sender name");
  const safeFromEmail = assertEmailAddress(fromEmail, "sender email");
  const safeTo = assertEmailAddress(to, "recipient email");
  const safeSubject = assertSafeHeader(subject, "subject", 300);
  const safeHtml = String(html ?? "");
  if (!safeHtml || safeHtml.length > 200000) throw new Error("Invalid email content.");

  const subjectHeader = `=?UTF-8?B?${encodeBase64Text(safeSubject)}?=`;
  const senderHeader = `=?UTF-8?B?${encodeBase64Text(safeFromName)}?= <${safeFromEmail}>`;
  const body = wrapBase64(encodeBase64(encoder.encode(safeHtml)));
  const messageIdHost = String(heloName || "localhost").replace(/[^a-z0-9.-]/gi, "") || "localhost";
  const messageId = globalThis.crypto?.randomUUID
    ? globalThis.crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(16).slice(2)}`;

  const headers = [
    `From: ${senderHeader}`,
    `To: ${safeTo}`,
    `Subject: ${subjectHeader}`,
    `Date: ${new Date().toUTCString()}`,
    `Message-ID: <${messageId}@${messageIdHost}>`,
    "MIME-Version: 1.0",
    "Content-Type: text/html; charset=UTF-8",
    "Content-Transfer-Encoding: base64"
  ];

  return `${headers.join("\r\n")}\r\n\r\n${body}`;
}

/**
 * Send an HTML email through an SMTP server from a Cloudflare Worker/Pages Function.
 * Port 465 uses implicit TLS. Other supported SMTP submission ports must offer STARTTLS.
 */
export async function sendSmtpMessage(config, socketConnect) {
  if (typeof socketConnect !== "function") throw smtpError("smtp_connection_failed", "SMTP connections are unavailable.");

  const host = assertSafeHeader(config?.host, "SMTP host", 253);
  if (/[\s/?#:@]/.test(host)) throw new Error("Invalid SMTP host.");
  const port = Number(config?.port);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("Invalid SMTP port.");
  if (port === 25) throw smtpError("smtp_port_unsupported", "Use SMTP port 465 or 587.");

  const username = assertSafeHeader(config?.username, "SMTP username", 320);
  const password = String(config?.password ?? "");
  if (!password || password.length > 4096) throw new Error("SMTP password is not configured.");

  const fromEmail = assertEmailAddress(config?.fromEmail, "sender email");
  const recipient = assertEmailAddress(config?.to, "recipient email");
  const subject = assertSafeHeader(config?.subject, "subject", 300);
  const message = String(config?.message ?? "");
  const heloName = String(config?.heloName || "localhost").replace(/[^a-z0-9.-]/gi, "") || "localhost";

  let socket;
  let session;
  try {
    try {
      socket = socketConnect({ hostname: host, port }, {
        secureTransport: port === 465 ? "on" : "starttls"
      });
      await socket.opened;
    } catch (error) {
      throw smtpError("smtp_connection_failed", "Could not connect to the SMTP server.", error);
    }
    session = createSession(socket);
    await session.readReply([220]);

    let ehlo = await session.command(`EHLO ${heloName}`, [250]);
    if (port !== 465) {
      if (!/\bSTARTTLS\b/i.test(ehlo.text)) {
        throw smtpError("smtp_tls_failed", "The SMTP server does not support STARTTLS.");
      }
      try {
        await session.command("STARTTLS", [220]);
        session.release();
        socket = socket.startTls();
        await socket.opened;
      } catch (error) {
        if (error?.code === "smtp_tls_failed") throw error;
        throw smtpError("smtp_tls_failed", "The SMTP secure connection failed.", error);
      }
      session = createSession(socket);
      ehlo = await session.command(`EHLO ${heloName}`, [250]);
    }

    const capabilities = ehlo.text.toUpperCase();
    try {
      if (/\bAUTH[^\r\n]*\bPLAIN\b/.test(capabilities)) {
        const token = encodeBase64Text(`\0${username}\0${password}`);
        await session.command(`AUTH PLAIN ${token}`, [235]);
      } else if (/\bAUTH[^\r\n]*\bLOGIN\b/.test(capabilities)) {
        await session.command("AUTH LOGIN", [334]);
        await session.command(encodeBase64Text(username), [334]);
        await session.command(encodeBase64Text(password), [235]);
      } else {
        throw smtpError("smtp_auth_failed", "The SMTP server does not support a compatible login method.");
      }
    } catch (error) {
      if (error?.code === "smtp_auth_failed") throw error;
      throw smtpError("smtp_auth_failed", "SMTP login was rejected.", error);
    }

    await session.command(`MAIL FROM:<${fromEmail}>`, [250]);
    await session.command(`RCPT TO:<${recipient}>`, [250, 251]);
    await session.command("DATA", [354]);

    const mimeMessage = createMimeMessage({
      fromName: config.fromName,
      fromEmail,
      to: recipient,
      subject,
      html: message,
      heloName
    });
    const dotStuffed = mimeMessage.replace(/(^|\r\n)\./g, "$1..");
    await session.write(`${dotStuffed}\r\n.\r\n`);
    const accepted = await session.readReply([250]);
    await session.command("QUIT", [221]).catch(() => null);
    return { success: true, messageId: accepted.lines.at(-1)?.slice(4).trim() || "" };
  } finally {
    session?.release();
    if (socket) {
      try { await socket.close(); } catch { /* connection may already be closed */ }
    }
  }
}
