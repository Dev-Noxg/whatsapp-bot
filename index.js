const http = require('http');
const port = process.env.PORT || 3000;
http.createServer((req, res) => res.end("WhatsApp Bot is Alive!")).listen(port);const { default: makeWASocket, useMultiFileAuthState, DisconnectReason, delay } = require('@whiskeysockets/baileys');
const readline = require('readline');
const pino = require('pino');

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
const question = (text) => new Promise((resolve) => rl.question(text, resolve));

async function startBot() {
    const { state, saveCreds } = await useMultiFileAuthState('./session');

    const sock = makeWASocket({
        logger: pino({ level: 'silent' }),
        printQRInTerminal: false,
        auth: state,
        browser: ["Ubuntu", "Chrome", "20.0.04"]
    });

    sock.ev.on('creds.update', saveCreds);

    if (!sock.authState.creds.registered) {
        console.log('\n----------------------------------------');
        let phoneNumber = await question('📱 أدخل رقم الواتساب بالصيغة الدولية (مثال: 201149712084): ');
        phoneNumber = phoneNumber.replace(/[^0-9]/g, '');

        await delay(3000);
        try {
            const code = await sock.requestPairingCode(phoneNumber);
            console.log(`\n========================================`);
            console.log(`🔑 كود الإقران:  ${code}`);
            console.log(`========================================\n`);
        } catch (err) {
            console.error('❌ خطأ أثناء طلب الكود:', err);
        }
    }

    sock.ev.on('connection.update', (update) => {
        const { connection, lastDisconnect } = update;
        if (connection === 'close') {
            const shouldReconnect = (lastDisconnect?.error?.output?.statusCode !== DisconnectReason.loggedOut);
            if (shouldReconnect) startBot();
        } else if (connection === 'open') {
            console.log('\n✅ تم اتصال البوت بنجاح! تم إنشاء مجلد session.');
        }
    });
}

startBot();
