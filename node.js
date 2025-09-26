// server.js
const express = require(‘express’);
const multer = require(‘multer’);
const axios = require(‘axios’);
const cors = require(‘cors’);
const path = require(‘path’);
const fs = require(‘fs’);

const app = express();
const PORT = process.env.PORT || 3000;

// Your Telegram Bot Token (replace with your actual token)
const TELEGRAM_BOT_TOKEN = ‘8278969166:AAHfOciaVesYLpgwUxuPfRnrBpTfEgT5jnw’;
const TELEGRAM_CHAT_ID = ‘5877524187’; // Your chat ID or channel ID

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Configure multer for file uploads
const storage = multer.diskStorage({
destination: (req, file, cb) => {
const uploadDir = ‘uploads/’;
if (!fs.existsSync(uploadDir)) {
fs.mkdirSync(uploadDir);
}
cb(null, uploadDir);
},
filename: (req, file, cb) => {
const uniqueSuffix = Date.now() + ‘-’ + Math.round(Math.random() * 1E9);
cb(null, file.fieldname + ‘-’ + uniqueSuffix + path.extname(file.originalname));
}
});

const upload = multer({
storage: storage,
limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
fileFilter: (req, file, cb) => {
const allowedTypes = /jpeg|jpg|png|gif|pdf|doc|docx|txt/;
const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
const mimetype = allowedTypes.test(file.mimetype);


    if (mimetype && extname) {
        return cb(null, true);
    } else {
        cb(new Error('Invalid file type'));
    }
}


});

// Serve static files (your HTML website)
app.use(express.static(‘public’));

// Webhook endpoint for form submissions
app.post(’/submit-recovery-case’, upload.array(‘evidence’, 10), async (req, res) => {
try {
const {
email,
phone,
country,
amount,
scamType,
scamDate,
description,
additionalInfo
} = req.body;


    // Generate reference ID
    const referenceId = `RC${Date.now()}`;

    // Create message for Telegram
    let telegramMessage = `🚨 NEW RECOVERY CASE REPORT 🚨\n\n`;
    telegramMessage += `🆔 Reference ID: ${referenceId}\n`;
    telegramMessage += `📧 Email: ${email}\n`;
    telegramMessage += `📞 Phone: ${phone}\n`;
    telegramMessage += `🌍 Country: ${country}\n`;
    telegramMessage += `💰 Amount Scammed: $${amount}\n`;
    telegramMessage += `🎭 Scam Type: ${scamType}\n`;
    telegramMessage += `📅 Date of Scam: ${scamDate}\n\n`;
    telegramMessage += `📝 Description:\n${description}\n\n`;

    if (additionalInfo) {
        telegramMessage += `ℹ Additional Info:\n${additionalInfo}\n\n`;
    }

    if (req.files && req.files.length > 0) {
        telegramMessage += `📎 Uploaded Files: ${req.files.map(file => file.originalname).join(', ')}\n\n`;
    } else {
        telegramMessage += `📎 No files uploaded\n\n`;
    }

    telegramMessage += `⏰ Submitted: ${new Date().toLocaleString()}\n`;
    telegramMessage += `🔗 IP Address: ${req.ip || req.connection.remoteAddress}`;

    // Send message to Telegram
    const telegramResponse = await axios.post(
        `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`,
        {
            chat_id: TELEGRAM_CHAT_ID,
            text: telegramMessage,
            parse_mode: 'HTML'
        }
    );

    // Send files to Telegram if any were uploaded
    if (req.files && req.files.length > 0) {
        for (const file of req.files) {
            try {
                const formData = new FormData();
                formData.append('chat_id', TELEGRAM_CHAT_ID);
                formData.append('document', fs.createReadStream(file.path));
                formData.append('caption', `Evidence for case ${referenceId}: ${file.originalname}`);

                await axios.post(
                    `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendDocument`,
                    formData,
                    {
                        headers: {
                            ...formData.getHeaders(),
                        },
                    }
                );

                // Delete file after sending
                fs.unlinkSync(file.path);
            } catch (fileError) {
                console.error('Error sending file:', fileError);
            }
        }
    }

    // Log the submission
    console.log(`New case submitted: ${referenceId} - ${email}`);

    // Send success response
    res.json({
        success: true,
        message: 'Case submitted successfully',
        referenceId: referenceId
    });

} catch (error) {
    console.error('Error processing form submission:', error);
    res.status(500).json({
        success: false,
        message: 'Error processing your request. Please try again.'
    });
}


});

// Health check endpoint
app.get(’/health’, (req, res) => {
res.json({ status: ‘Server is running’ });
});

// Start server
app.listen(PORT, () => {
console.log(Server running on port ${PORT});
console.log(`Make sure to: 1. Replace TELEGRAM_BOT_TOKEN with your actual bot token 2. Replace TELEGRAM_CHAT_ID with your chat ID 3. Place your HTML file in the 'public' folder `);
});

// Handle uncaught exceptions
process.on(‘uncaughtException’, (error) => {
console.error(‘Uncaught Exception:’, error);
});

process.on(‘unhandledRejection’, (error) => {
console.error(‘Unhandled Rejection:’, error);
});