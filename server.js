const express = require('express');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static('public'));

function byteToVariationSelector(byte) {
    if (byte < 16) {
        return String.fromCodePoint(0xFE00 + byte);
    } else {
        return String.fromCodePoint(0xE0100 + (byte - 16));
    }
}

function variationSelectorToByte(char) {
    const codePoint = char.codePointAt(0);
    if (codePoint >= 0xFE00 && codePoint <= 0xFE0F) {
        return codePoint - 0xFE00;
    } else if (codePoint >= 0xE0100 && codePoint <= 0xE01EF) {
        return codePoint - 0xE0100 + 16;
    }
    return null;
}

function encode(baseChar, text) {
    const bytes = Buffer.from(text, 'utf8');
    let result = baseChar;
    for (const byte of bytes) {
        result += byteToVariationSelector(byte);
    }
    return result;
}

function decode(text) {
    const chars = Array.from(text);
    const bytes = [];
    let foundFirst = false;
    
    for (const char of chars) {
        const byte = variationSelectorToByte(char);
        if (byte !== null) {
            bytes.push(byte);
            foundFirst = true;
        } else if (foundFirst) {
            break;
        }
    }
    
    return Buffer.from(bytes).toString('utf8');
}

app.post('/api/encode', (req, res) => {
    const { emoji, text } = req.body;
    if (!emoji || !text) {
        return res.status(400).json({ error: 'Missing emoji or text' });
    }
    
    const encoded = encode(emoji, text);
    res.json({ encoded });
});

app.post('/api/decode', (req, res) => {
    const { text } = req.body;
    if (!text) {
        return res.status(400).json({ error: 'Missing text' });
    }
    
    const decoded = decode(text);
    res.json({ decoded });
});

app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});