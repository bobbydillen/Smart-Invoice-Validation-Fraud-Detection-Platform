const express = require('express');
const crypto = require('crypto');
const QRCode = require('qrcode');
const path = require('path');

const app = express();
app.use(express.json());

// Serve static frontend files
app.use(express.static(path.join(__dirname, 'public')));

const PORT = process.env.PORT || 3000;

// In-memory mock database for prototyping
const invoiceDataStore = {};

// 1. API Endpoint for Billing Software Plugin (Invoice Registration)
app.post('/api/invoice/register', async (req, res) => {
    try {
        const { buyer, items, subtotal, taxes, totalAmount, isIntraState } = req.body;
        
        if (!buyer || !items || items.length === 0 || !totalAmount) {
            return res.status(400).json({ status: 'Error', message: 'Missing required invoice details' });
        }

        // Generate a unique reference number and timestamp (mocking a real DB _id)
        const referenceNumber = crypto.randomUUID();
        const invoiceId = `INV-${Math.floor(Math.random() * 10000).toString().padStart(4, '0')}`;
        const timestamp = new Date().toISOString();

        // Store invoice exactly matching the Next.js structure
        const invoiceRecord = {
            _id: referenceNumber, // Used as the primary lookup ID in the scanner
            referenceNumber,
            invoiceId,
            seller: {
              name: "ABC Company (Demo)",
              gstNumber: "GTHUJ25632512355"
            },
            buyer,
            items,
            subtotal,
            taxes,
            totalAmount,
            isIntraState,
            timestamp,
            isValid: true 
        };
        
        invoiceDataStore[referenceNumber] = invoiceRecord;

        // Generate QR Code containing the verification endpoint
        const verificationUrl = `http://localhost:${PORT}/api/invoice/verify/${referenceNumber}`;
        const qrCodeDataUri = await QRCode.toDataURL(verificationUrl);

        res.status(201).json({
            status: 'Success',
            id: referenceNumber, // Match Next.js "result.id" expectation
            referenceNumber,
            verificationUrl,
            qrCodeDataUri, 
            timestamp
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({ status: 'Error', message: 'Internal server error processing invoice' });
    }
});

// 2. API Endpoint for QR Verification Scanner Application
app.get('/api/invoice/verify/:referenceNumber', (req, res) => {
    const { referenceNumber } = req.params;

    const invoice = invoiceDataStore[referenceNumber];

    if (!invoice) {
        return res.status(404).json({
            status: 'Invalid',
            message: 'Invoice not found or potentially fraudulent/fake.',
            referenceNumber: referenceNumber
        });
    }

    res.status(200).json({
        status: 'Authentic',
        message: 'Invoice successfully verified against the centralized government database.',
        data: invoice
    });
});

app.listen(PORT, () => {
    console.log(`Smart Invoice Validation Sandbox Server running on port ${PORT}`);
});
