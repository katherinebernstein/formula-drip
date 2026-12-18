"""Package the standalone HTML for macOS with its own WebKit audio policy."""
from pathlib import Path
import plistlib
import shutil
import subprocess

root = Path(__file__).resolve().parent.parent
out = root/'output'
app = out/'Raindrop Racing.app'
exe = app/'Contents/MacOS/Raindrop Racing'
res = app/'Contents/Resources'
source = root/'tools/mac'
res.mkdir(parents=True, exist_ok=True)
exe.parent.mkdir(exist_ok=True)
info = dict(CFBundleName='Raindrop Racing', CFBundleExecutable=exe.name,
            CFBundleIdentifier='local.raindropracing.RushHourCup',
            CFBundleShortVersionString='1.0', CFBundleVersion='1',
            CFBundlePackageType='APPL', LSMinimumSystemVersion='13.0',
            NSHighResolutionCapable=True, NSPrincipalClass='NSApplication')
if (source/'Cup.icns').exists():
    shutil.copyfile(source/'Cup.icns', res/'Cup.icns')
    info['CFBundleIconFile']='Cup.icns'
(app/'Contents/Info.plist').write_bytes(plistlib.dumps(info))
shutil.copyfile(root/'tools/broadcast.html', res/'broadcast.html')
subprocess.run(['xcrun','clang','-fobjc-arc','-O2','-mmacosx-version-min=13.0','-framework','Cocoa',
                '-framework','WebKit',str(source/'Player.m'),'-o',str(exe)],check=True)
subprocess.run(['codesign','--force','--sign','-',str(app)],check=True)
