let selectedEmoji = '😊';
let currentMode = 'encode';

document.addEventListener('DOMContentLoaded', () => {
    setupModeSelector();
    setupEmojiKeyboard();
    setupActionButtons();
});

function setupModeSelector() {
    const modeBtns = document.querySelectorAll('.mode-btn');
    modeBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            modeBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentMode = btn.dataset.mode;
            
            if (currentMode === 'encode') {
                document.querySelector('.encode-section').style.display = 'block';
                document.querySelector('.decode-section').style.display = 'none';
                document.querySelector('.placeholder').textContent = 'Your encoded emoji will appear here...';
            } else {
                document.querySelector('.encode-section').style.display = 'none';
                document.querySelector('.decode-section').style.display = 'block';
                document.querySelector('.placeholder').textContent = 'Decoded message will appear here...';
            }
            
            clearOutput();
        });
    });
}

function setupEmojiKeyboard() {
    const emojiButtons = document.querySelectorAll('.emoji-keyboard .emoji-btn');
    const emojiSelector = document.querySelector('.emoji-selector .emoji-btn');
    
    emojiButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            selectedEmoji = btn.dataset.emoji;
            emojiSelector.textContent = selectedEmoji;
            
            emojiButtons.forEach(b => b.classList.remove('selected'));
            btn.classList.add('selected');
        });
    });
}

function setupActionButtons() {
    document.getElementById('encodeBtn').addEventListener('click', encode);
    document.getElementById('decodeBtn').addEventListener('click', decode);
    document.getElementById('copyBtn').addEventListener('click', copyToClipboard);
    
    document.getElementById('secretMessage').addEventListener('keydown', (e) => {
        if (e.ctrlKey && e.key === 'Enter') {
            encode();
        }
    });
    
    document.getElementById('encodedText').addEventListener('keydown', (e) => {
        if (e.ctrlKey && e.key === 'Enter') {
            decode();
        }
    });
}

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

function encode() {
    const message = document.getElementById('secretMessage').value.trim();
    if (!message) {
        showError('Please enter a message to encode');
        return;
    }
    
    try {
        const encoder = new TextEncoder();
        const bytes = encoder.encode(message);
        let result = selectedEmoji;
        
        for (const byte of bytes) {
            result += byteToVariationSelector(byte);
        }
        
        displayOutput(result);
        showHiddenMessage(`Hidden: "${message}"`);
    } catch (err) {
        showError('Failed to encode message');
    }
}

function decode() {
    const text = document.getElementById('encodedText').value.trim();
    if (!text) {
        showError('Please enter text to decode');
        return;
    }
    
    try {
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
        
        if (bytes.length === 0) {
            displayOutput('No hidden message found');
            hideHiddenMessage();
            return;
        }
        
        const decoder = new TextDecoder();
        const decoded = decoder.decode(new Uint8Array(bytes));
        
        displayOutput(decoded);
        showHiddenMessage('Successfully decoded!');
    } catch (err) {
        showError('Failed to decode message');
    }
}

function displayOutput(text) {
    const output = document.getElementById('output');
    output.innerHTML = `<div>${text}</div>`;
}

function showHiddenMessage(text) {
    const hiddenMsg = document.getElementById('hiddenMessage');
    hiddenMsg.textContent = text;
    hiddenMsg.style.display = 'block';
}

function hideHiddenMessage() {
    document.getElementById('hiddenMessage').style.display = 'none';
}

function clearOutput() {
    const output = document.getElementById('output');
    const placeholder = currentMode === 'encode' ? 
        'Your encoded emoji will appear here...' : 
        'Decoded message will appear here...';
    output.innerHTML = `<p class="placeholder">${placeholder}</p>`;
    hideHiddenMessage();
}

function showError(message) {
    displayOutput(`❌ ${message}`);
    hideHiddenMessage();
}

async function copyToClipboard() {
    const output = document.getElementById('output');
    const text = output.textContent;
    
    if (text.includes('will appear here...') || text.includes('❌')) {
        return;
    }
    
    try {
        await navigator.clipboard.writeText(text);
        const copyBtn = document.getElementById('copyBtn');
        copyBtn.textContent = 'Copied!';
        copyBtn.classList.add('copied');
        
        setTimeout(() => {
            copyBtn.textContent = 'Copy';
            copyBtn.classList.remove('copied');
        }, 2000);
    } catch (err) {
        showError('Failed to copy to clipboard');
    }
}