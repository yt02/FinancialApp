const fs = require('fs');

function fixFile(file, compNames) {
  let content = fs.readFileSync(file, 'utf8');
  for (const comp of compNames) {
    const reg = new RegExp(`(function ${comp}\\([^)]*\\)\\s*\\{)`, 'g');
    content = content.replace(reg, `$1\n  const { theme } = useTheme();\n  const styles = createStyles(theme);\n`);
    
    const arrowReg = new RegExp(`(const ${comp}\\s*=\\s*\\([^)]*\\)\\s*=>\\s*\\{)`, 'g');
    content = content.replace(arrowReg, `$1\n  const { theme } = useTheme();\n  const styles = createStyles(theme);\n`);
    
    const memoReg = new RegExp(`(const ${comp}\\s*=\\s*memo\\([^)]*\\)\\s*=>\\s*\\{)`, 'g');
    content = content.replace(memoReg, `$1\n  const { theme } = useTheme();\n  const styles = createStyles(theme);\n`);
  }
  fs.writeFileSync(file, content);
  console.log('Fixed', file);
}

fixFile('src/components/dashboard/WeeklyActivityCard.tsx', ['WeeklyStat']);
fixFile('src/screens/AnalyticsScreen.tsx', ['ChartLegend']);
fixFile('src/screens/SummaryScreen.tsx', ['KPIRow']);
fixFile('src/screens/TransactionsScreen.tsx', ['TransactionRow']);
