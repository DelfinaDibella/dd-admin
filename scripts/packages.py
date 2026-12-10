from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
for shop in ('tokyo','cheepa'):
    root=Path('storefronts')/shop
    with ZipFile(Path('ui')/f'instalar-{shop}.zip','w',ZIP_DEFLATED) as archive:
        for source in sorted(root.iterdir()):
            if source.is_file():
                archive.write(source,source.name)
