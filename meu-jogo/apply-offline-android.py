from pathlib import Path
import re
p=Path('android/app/src/main/AndroidManifest.xml')
if not p.exists():
    raise SystemExit('Android manifest not found. Run: npx cap add android')
s=p.read_text(encoding='utf-8')
s=re.sub(r'\s*<uses-permission[^>]*android:name="android.permission.INTERNET"[^>]*/>', '', s)
s=s.replace('<manifest ', '<manifest xmlns:tools="http://schemas.android.com/tools" ', 1) if 'xmlns:tools=' not in s else s
marker='<application'
if 'tools:node="remove"' not in s:
    i=s.find(marker)
    if i < 0: raise SystemExit('Could not locate application element in AndroidManifest.xml')
    s=s[:i]+'    <uses-permission android:name="android.permission.INTERNET" tools:node="remove" />\n    '+s[i:]
p.write_text(s,encoding='utf-8')
print('Offline Android manifest applied: INTERNET permission removed by manifest merger.')
