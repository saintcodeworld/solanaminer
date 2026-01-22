/**
 * SolBridge Miner - Backend API Server
 * Handles real Solana mainnet withdrawals from treasury wallet
 */

import express from 'express';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import dotenv from 'dotenv';
import {
    Connection,
    Keypair,
    PublicKey,
    Transaction,
    SystemProgram,
    sendAndConfirmTransaction,
    LAMPORTS_PER_SOL,
} from '@solana/web3.js';

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// Validate required environment variables
if (!process.env.HELIUS_RPC_URL) {
    console.error('❌ HELIUS_RPC_URL is required in .env file');
    process.exit(1);
}

if (!process.env.TREASURY_PRIVATE_KEY) {
    console.error('❌ TREASURY_PRIVATE_KEY is required in .env file');
    process.exit(1);
}

// Initialize Solana connection
const connection = new Connection(process.env.HELIUS_RPC_URL, 'confirmed');

// Initialize Treasury Wallet
let treasuryKeypair;
try {
    const privateKeyBytes = decodeBase58(process.env.TREASURY_PRIVATE_KEY);
    treasuryKeypair = Keypair.fromSecretKey(privateKeyBytes);
    console.log(`✅ Treasury wallet loaded: ${treasuryKeypair.publicKey.toBase58()}`);
} catch (error) {
    console.error('❌ Invalid TREASURY_PRIVATE_KEY format:', error.message);
    process.exit(1);
}

// Middleware
app.use(cors());
app.use(express.json());

// Rate limiting - 5 withdrawal requests per minute per IP
const withdrawLimiter = rateLimit({
    windowMs: 60 * 1000, // 1 minute
    max: 5,
    message: { success: false, error: 'Too many withdrawal requests. Please try again later.' },
    standardHeaders: true,
    legacyHeaders: false,
});

// Constants
const MIN_WITHDRAWAL = 0.15; // Minimum SOL withdrawal
const MAX_WITHDRAWAL = 10;   // Maximum SOL per withdrawal (safety limit)

/**
 * Health check endpoint
 */
app.get('/api/health', async (req, res) => {
    try {
        const balance = await connection.getBalance(treasuryKeypair.publicKey);
        res.json({
            status: 'healthy',
            treasury: treasuryKeypair.publicKey.toBase58(),
            treasuryBalance: balance / LAMPORTS_PER_SOL,
            timestamp: new Date().toISOString(),
        });
    } catch (error) {
        res.status(500).json({
            status: 'error',
            error: error.message,
        });
    }
});

/**
 * Withdrawal endpoint
 * Sends SOL from treasury wallet to user's wallet
 */
app.post('/api/withdraw', withdrawLimiter, async (req, res) => {
    const { recipientAddress, amountSOL } = req.body;

    // Validate request body
    if (!recipientAddress || typeof recipientAddress !== 'string') {
        return res.status(400).json({
            success: false,
            error: 'Invalid recipient address',
        });
    }

    if (!amountSOL || typeof amountSOL !== 'number' || isNaN(amountSOL)) {
        return res.status(400).json({
            success: false,
            error: 'Invalid amount',
        });
    }

    // Validate withdrawal amount
    if (amountSOL < MIN_WITHDRAWAL) {
        return res.status(400).json({
            success: false,
            error: `Minimum withdrawal is ${MIN_WITHDRAWAL} SOL`,
        });
    }

    if (amountSOL > MAX_WITHDRAWAL) {
        return res.status(400).json({
            success: false,
            error: `Maximum withdrawal is ${MAX_WITHDRAWAL} SOL`,
        });
    }

    // Validate recipient address format
    let recipientPubkey;
    try {
        recipientPubkey = new PublicKey(recipientAddress);
    } catch (error) {
        return res.status(400).json({
            success: false,
            error: 'Invalid Solana address format',
        });
    }

    // Check treasury balance
    try {
        const treasuryBalance = await connection.getBalance(treasuryKeypair.publicKey);
        const requiredLamports = amountSOL * LAMPORTS_PER_SOL + 5000; // Amount + fee buffer

        if (treasuryBalance < requiredLamports) {
            console.error(`❌ Insufficient treasury balance: ${treasuryBalance / LAMPORTS_PER_SOL} SOL`);
            return res.status(503).json({
                success: false,
                error: 'Treasury temporarily unavailable. Please try again later.',
            });
        }
    } catch (error) {
        console.error('❌ Failed to check treasury balance:', error);
        return res.status(500).json({
            success: false,
            error: 'Failed to verify treasury balance',
        });
    }

    // Create and send transaction
    try {
        console.log(`📤 Sending ${amountSOL} SOL to ${recipientAddress}...`);

        const transaction = new Transaction().add(
            SystemProgram.transfer({
                fromPubkey: treasuryKeypair.publicKey,
                toPubkey: recipientPubkey,
                lamports: Math.floor(amountSOL * LAMPORTS_PER_SOL),
            })
        );

        const signature = await sendAndConfirmTransaction(
            connection,
            transaction,
            [treasuryKeypair],
            {
                commitment: 'confirmed',
                maxRetries: 3,
            }
        );

        console.log(`✅ Transaction confirmed: ${signature}`);

        return res.json({
            success: true,
            txHash: signature,
            amount: amountSOL,
            recipient: recipientAddress,
            explorerUrl: `https://solscan.io/tx/${signature}`,
        });
    } catch (error) {
        console.error('❌ Transaction failed:', error);
        return res.status(500).json({
            success: false,
            error: 'Transaction failed. Please try again.',
            details: error.message,
        });
    }
});

/**
 * Base58 decoder for private key
 */
function decodeBase58(str) {
    const ALPHABET = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
    const BASE = BigInt(58);

    if (str.length === 0) return new Uint8Array();

    let leadingZeros = 0;
    for (const char of str) {
        if (char === '1') {
            leadingZeros++;
        } else {
            break;
        }
    }

    let num = BigInt(0);
    for (const char of str) {
        const index = ALPHABET.indexOf(char);
        if (index === -1) throw new Error(`Invalid Base58 character: ${char}`);
        num = num * BASE + BigInt(index);
    }

    const bytes = [];
    while (num > 0) {
        bytes.unshift(Number(num % BigInt(256)));
        num = num / BigInt(256);
    }

    const result = new Uint8Array(leadingZeros + bytes.length);
    result.set(bytes, leadingZeros);

    return result;
}

// Start server
app.listen(PORT, () => {
    console.log(`\n🚀 SolBridge Miner API Server`);
    console.log(`   Running on http://localhost:${PORT}`);
    console.log(`   Treasury: ${treasuryKeypair.publicKey.toBase58()}`);
    console.log(`   RPC: ${process.env.HELIUS_RPC_URL.substring(0, 40)}...`);
    console.log(`\n📡 Endpoints:`);
    console.log(`   GET  /api/health   - Server health check`);
    console.log(`   POST /api/withdraw - Process withdrawal\n`);
});
