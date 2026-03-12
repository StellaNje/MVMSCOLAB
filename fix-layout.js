import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const pagesDir = path.join(__dirname, 'src', 'pages');
// We don't want to touch Login.tsx, NotFound.tsx, or non-components
const files = fs.readdirSync(pagesDir).filter(f => f.endsWith('.tsx') && !['Login.tsx', 'NotFound.tsx'].includes(f));

files.forEach(file => {
    const filePath = path.join(pagesDir, file);
    let content = fs.readFileSync(filePath, 'utf8');

    // Remove the MvmsLayout import
    content = content.replace(/import\s+MvmsLayout\s+from\s+['"]@\/components\/MvmsLayout['"];?\n?/, '');

    // Replace <MvmsLayout> with a React Fragment <>
    content = content.replace(/<MvmsLayout[^>]*>/g, '<>');
    content = content.replace(/<\/MvmsLayout>/g, '</>');

    fs.writeFileSync(filePath, content, 'utf8');
    console.log(`Refactored ${file}`);
});
console.log('Finished refactoring MvmsLayout from all pages.');
