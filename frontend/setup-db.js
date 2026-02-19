import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import dotenv from 'dotenv';
import https from 'https';

dotenv.config();

const __dirname = dirname(fileURLToPath(import.meta.url));

const supabaseUrl = process.env.VITE_SUPABASE_URL?.replace(/\/$/, '');
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceRoleKey) {
    console.error('\n❌  Missing environment variables!\n');
    console.error('   Add these to your .env file:');
    console.error('   VITE_SUPABASE_URL=https://yourproject.supabase.co');
    console.error('   SUPABASE_SERVICE_ROLE_KEY=eyJ...\n');
    console.error('   Find the service_role key in: Supabase → Settings → API\n');
    process.exit(1);
}

const sqlFile = join(__dirname, 'supabase', 'schema.sql');
const sql = readFileSync(sqlFile, 'utf8');

function runSQLManagement(sqlText) {
    return new Promise((resolve, reject) => {
        const projectRef = supabaseUrl.match(/https:\/\/([^.]+)\.supabase\.co/)?.[1];
        if (!projectRef) return reject(new Error('Invalid VITE_SUPABASE_URL format'));

        const body = JSON.stringify({ query: sqlText });
        const options = {
            hostname: 'api.supabase.com',
            path: `/v1/projects/${projectRef}/database/query`,
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Content-Length': Buffer.byteLength(body),
                'Authorization': `Bearer ${serviceRoleKey}`,
            },
        };

        const req = https.request(options, (res) => {
            let data = '';
            res.on('data', chunk => data += chunk);
            res.on('end', () => {
                try {
                    const parsed = JSON.parse(data);
                    if (res.statusCode >= 200 && res.statusCode < 300) {
                        resolve(parsed);
                    } else {
                        reject(new Error(parsed?.message ?? `HTTP ${res.statusCode}: ${data}`));
                    }
                } catch {
                    if (res.statusCode >= 200 && res.statusCode < 300) resolve(data);
                    else reject(new Error(`HTTP ${res.statusCode}: ${data}`));
                }
            });
        });

        req.on('error', reject);
        req.write(body);
        req.end();
    });
}

async function main() {
    console.log('\n🌱  B2G — Bridge to Growth');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('🚀  Running database setup...\n');

    try {
        await runSQLManagement(sql);
        console.log('✅  All tables, triggers, and RLS policies created successfully!\n');
        console.log('🎉  Database is ready. Next steps:');
        console.log('    1. npm run dev  — start the frontend');
        console.log('    2. Sign up as a Village user and submit a need');
        console.log('    3. Sign up as a Fundraiser and browse needs\n');
    } catch (err) {
        console.error('❌  Setup failed:', err.message);
        console.error('\n💡  If this error mentions "Management API":');
        console.error('    Your service_role key may not have management API access.');
        console.error('    Try the manual fallback: node setup-db-fallback.js\n');
        process.exit(1);
    }
}

main();
