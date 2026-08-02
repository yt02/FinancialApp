const fs = require('fs');
const path = require('path');

function processFile(filePath) {
  let content = fs.readFileSync(filePath, 'utf8');
  
  if (!content.includes('theme')) return; // quick bail
  
  const themeImportRegex = /import\s*\{\s*theme\s*\}\s*from\s*["']([^"']+)theme["'];?/;
  const match = content.match(themeImportRegex);
  if (!match) return; // Only process files importing theme
  
  const originalPath = match[1];
  let newImportPath = `${originalPath}providers/ThemeProvider`;
  if (originalPath === "./") {
      newImportPath = `./providers/ThemeProvider`;
  }
  
  content = content.replace(themeImportRegex, `import { useTheme } from "${newImportPath}";`);
  
  // Wrap StyleSheet.create
  content = content.replace(/const styles = StyleSheet\.create\(\{/g, "const createStyles = (theme: any) => StyleSheet.create({");
  
  // Inject hooks into export function
  const componentRegex = /export\s+(?:default\s+)?function\s+([A-Z]\w*)\s*\([^)]*\)\s*\{/g;
  content = content.replace(componentRegex, (fullMatch) => {
    return `${fullMatch}\n  const { theme } = useTheme();\n  const styles = createStyles(theme);\n`;
  });

  // Inject hooks into export const Component = () => {
  const arrowRegex = /export\s+const\s+([A-Z]\w*)\s*=\s*(?:memo\()?(?:\([^)]*\)|[^=]*)\s*=>\s*\{/g;
  content = content.replace(arrowRegex, (fullMatch) => {
    return `${fullMatch}\n  const { theme } = useTheme();\n  const styles = createStyles(theme);\n`;
  });
  
  // If there are no createStyles, remove the injected `const styles = createStyles(theme);`
  if (!content.includes('const createStyles')) {
    content = content.replace(/  const styles = createStyles\(theme\);\n/g, '');
  }

  fs.writeFileSync(filePath, content, 'utf8');
  console.log(`Refactored ${filePath}`);
}

function walkDir(dir) {
  if (!fs.existsSync(dir)) return;
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const fullPath = path.join(dir, file);
    if (fs.statSync(fullPath).isDirectory()) {
      walkDir(fullPath);
    } else if (fullPath.endsWith('.tsx')) {
      processFile(fullPath);
    }
  }
}

walkDir(path.join(__dirname, '../src/components'));
walkDir(path.join(__dirname, '../src/screens'));
