"""Crea il pacchetto dello Store con PWABuilder, dai dati di store/pacchetto.json e store/app.json.

Uso: python3 strumenti/crea-pacchetto.py <cartella di uscita>
"""
import io, json, pathlib, sys, urllib.request, zipfile

radice = pathlib.Path(__file__).resolve().parent.parent
uscita = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else '.')
leggi = lambda f: json.loads((radice / f).read_text(encoding='utf-8'))
p, app = leggi('store/pacchetto.json'), leggi('store/app.json')
url, versione = p['indirizzo'], app['versione']
with urllib.request.urlopen(url + 'manifest.webmanifest', timeout=30) as r:
    manifesto = json.load(r)
richiesta = {
    'name': p['nomeApp'], 'packageId': p['nome'], 'url': url, 'version': versione, 'allowSigning': True,
    'publisher': {'displayName': p['nomeEditore'], 'commonName': p['editore']},
    'generateModernPackage': True, 'classicPackage': {'generate': False, 'version': '1.0.0', 'url': url},
    'edgeHtmlPackage': {'generate': False}, 'edgeChannel': 'stable',
    'manifestUrl': url + 'manifest.webmanifest', 'manifest': manifesto,
    'images': {'baseImage': url + 'icon-512.png', 'backgroundColor': 'transparent', 'padding': 0.0},
    'resourceLanguage': 'it-IT', 'enableWebAppWidgets': False, 'targetDeviceFamilies': ['Desktop'],
}
req = urllib.request.Request('https://pwabuilder-windows-docker.azurewebsites.net/msix/generatezip',
                             json.dumps(richiesta).encode(), {'content-type': 'application/json'})
with urllib.request.urlopen(req, timeout=240) as r:
    zip_ = zipfile.ZipFile(io.BytesIO(r.read()))
dati = zip_.read(next(n for n in zip_.namelist() if n.endswith('.msixbundle')))

# Controllo dell'identità prima di salvare: con un valore diverso lo Store rifiuta il pacchetto.
bundle = zipfile.ZipFile(io.BytesIO(dati))
interno = zipfile.ZipFile(io.BytesIO(bundle.read(next(n for n in bundle.namelist() if n.endswith(('.appx', '.msix'))))))
xml = interno.read('AppxManifest.xml').decode('utf-8')
for atteso in (f'Name="{p["nome"]}"', f'Publisher="{p["editore"]}"', f'Version="{versione}.0"',
               f'<PublisherDisplayName>{p["nomeEditore"]}</PublisherDisplayName>', f'<DisplayName>{p["nomeApp"]}</DisplayName>'):
    if atteso not in xml:
        sys.exit(f'Nel pacchetto manca: {atteso}')
uscita.mkdir(parents=True, exist_ok=True)
file = uscita / app['pacchetto'].replace('{versione}', versione)
file.write_bytes(dati)
print(f'Creato {file} ({len(dati) // 1024} KB), identità controllata')
