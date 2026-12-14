"""Build a self-contained, offline-capable desktop / WebXR game using stdlib."""
from pathlib import Path
import base64
import json
ROOT=Path(__file__).resolve().parent
def read(p): return (ROOT/p).read_text(encoding='utf-8')
sounds={p.stem:base64.b64encode(p.read_bytes()).decode() for p in sorted((ROOT/'assets/audio').glob('*.ogg'))}
music=base64.b64encode((ROOT/'assets/music/joth-bossa-nova.mp3').read_bytes()).decode()
logo=base64.b64encode((ROOT/'assets/art/xr-logo.webp').read_bytes()).decode()
licenses='\n'.join([read('assets/vendor/THREE-LICENSE.txt'),read('assets/music/LICENSE.txt')]+[p.read_text() for p in sorted((ROOT/'assets/audio').glob('*LICENSE.txt'))])
parts=[read('assets/vendor/three-r158.min.js'),'const PACKED_AUDIO='+json.dumps(sounds)+';const PACKED_BGM='+json.dumps(music)+';const PACKED_LOGO='+json.dumps(logo)+';',read('src/game.js'),read('src/room.js'),read('src/xr-ui.js'),read('src/xr.js'),read('src/app.js')]
bundle='<!--\n'+licenses.replace('--','—')+'\n-->\n'+'\n'.join('<script>\n'+part.replace('</script','<\\/script')+'\n</script>' for part in parts)
output=ROOT/'index.html'
output.write_text(read('src/page.html').replace('/* INLINE_STYLE */',read('src/scene-ui.css')).replace('<!-- BUNDLE -->',bundle),encoding='utf-8')
print(f'{output}: {output.stat().st_size:,} bytes')
