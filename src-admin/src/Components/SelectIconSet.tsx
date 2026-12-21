/* eslint-disable prettier/prettier */
/* eslint-disable prefer-template */
/* eslint-disable quote-props */
import React, { useEffect, useState } from 'react';
import { I18n, type AdminConnection } from '@iobroker/gui-components';

import { useTheme } from '@mui/material/styles';

import type { SymbolDescription } from "../types";

import {
    type SelectChangeEvent,
    FormControl,
    InputLabel,
    Select,
    MenuItem,
    TextField
} from '@mui/material';

interface SettingsProps {
   
    adapterName: string;
    socket: AdminConnection;
    basepath: string;
    NoOfGalleries: number;

    IconSet?: number;
    CustomPath?: string;
    IconType?: number;
    PNGSize?: number;

    symboldescription: SymbolDescription[] | null;

    onChange: (IconSet: number,
        CustomPath: string,
        IconType: number,
        PNGSize: number) => void;
}

export default function SymbolSettings(props: SettingsProps): React.JSX.Element {
    const theme = useTheme();

    // Initiale Werte: erst aus props.native, dann aus Einzelprops, sonst Defaults
    const [IconSet, setIconSet] = useState<number>(() =>  props.IconSet ?? 1);
    const [CustomPath, setCustomPath] = useState<string>(() =>  props.CustomPath ?? '');
    const [IconType, setIconType] = useState<number>(() =>  props.IconType ?? 1);
    const [PNGSize, setPNGSize] = useState<number>(() =>  props.PNGSize ?? 1);

    // state für geladene dateien
    const [iconFiles, setIconFiles] = useState<string[]>([]);

    

    // Effekte: initial und bei Änderungen relevanter States
    useEffect(() => {
        let cancelled = false;

        let basePath = '';
        if (IconSet !== 99) {
            basePath = `${props.basepath}${IconSet}/`;
            if (IconType == 1) {
                basePath += 'png/';
                if (PNGSize === 1) {
                    basePath += '28x28';
                } else if (PNGSize === 2) {
                    basePath += '64x64';
                } else if (PNGSize === 3) {
                    basePath += '128x128';
                }
            } else {
                basePath += 'svg';
            }
        } else {
            basePath = CustomPath && CustomPath.length > 0
                ? CustomPath.replace(/\/$/, '')
                : `${props.basepath}1/svg`;
        }

        const loadIconFiles = async (): Promise<void> => {
            try {
                const entries = await props.socket.readDir(`${props.adapterName}.admin`, basePath);

                if (cancelled) {
                    return;
                }

                let ext = '.png';
                if (IconType == 1) {
                    ext = '.png';
                } else if (IconType == 2) {
                    ext = '.svg';
                } else if (IconType == 3) {
                    ext = '.gif';
                }

                const svgs = entries
                    .filter(e => !e.isDir && e.file?.endsWith(ext))
                    .sort((a, b) =>
                        a.file.localeCompare(b.file, undefined, { numeric: true, sensitivity: 'base' })
                    )
                    .map(e => `${basePath}/${e.file}`);

                // eslint-disable-next-line no-console
                console.log(`Loaded ${svgs.length} icons from ${basePath}`);
                setIconFiles(svgs);
            } catch (err) {
                if (!cancelled) {
                    // eslint-disable-next-line no-console
                    console.error(`Failed to load icons from ${basePath}`, err);
                    setIconFiles([]);
                }
            }
        };

        void loadIconFiles();

        return () => {
            cancelled = true;
        };
    }, [IconSet, CustomPath, IconType, PNGSize, props.basepath, props.adapterName, props.socket]);

    // Handler: ändern lokalen State + Parent informieren (wenn vorhanden)
    const handleChangeSymbol = (event: SelectChangeEvent<number>) : void => {
        const value = Number(event.target.value);
        setIconSet(value);

        // notify parent with full argument list
        props.onChange(value, CustomPath, IconType, PNGSize);
    };

    const handleChangeIconType = (event: SelectChangeEvent<number>) : void => {
        const value = Number(event.target.value);
        setIconType(value);

        console.log("IconType changed to " + value);

        props.onChange(IconSet, CustomPath, value, PNGSize);
    };


    const handleChangeCustomPath = (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>): void => {
        const value = event.target.value ?? '';
        setCustomPath(value);

        props.onChange(IconSet, value, IconType, PNGSize);
    };

    const handleChangePNGSize = (event: SelectChangeEvent<number>) :void => {
        const value = Number(event.target.value);
        setPNGSize(value);

        props.onChange(IconSet, CustomPath, IconType, value);
    };

    // Galerie Items
    const galleryCount = Math.max(0, props.NoOfGalleries ?? 0);
    const galleryItems = Array.from({ length: galleryCount }, (_, idx) => {
        const i = idx + 1;
        return (
            <MenuItem value={i} key={i}>
                <em>{I18n.t('gallery') + i}</em>
            </MenuItem>
        );
    });



    return (
        <div style={{ width: 'calc(100% - 8px)', minHeight: '100%' }}>
            <div style={{ marginBottom: 12 }}>
                <FormControl variant="standard" sx={{ minWidth: '20%', maxWidth: '60%' }} >
                    <InputLabel id="icon-selector-label">{I18n.t('select a icon set')}</InputLabel>
                    <Select <number>
                        labelId="icon-selector-label"
                        value={IconSet ?? 1}
                        onChange={handleChangeSymbol}
                        displayEmpty
                    >
                        {galleryItems}

                        <MenuItem value={99}>
                            <em>{I18n.t('custom')}</em>
                        </MenuItem>

                    </Select>
                </FormControl>
            </div>

            <div>
                <FormControl variant="standard" sx={{ minWidth: '20%', maxWidth: '40%' }} >
                    <InputLabel id="IconType-selector-label">{I18n.t('select a Icon type')}</InputLabel>
                    <Select
                        labelId="IconType-selector-label"
                        value={IconType ?? 1}
                        onChange={handleChangeIconType}
                        displayEmpty
                    >
                        <MenuItem value={1}>
                            <em>{'png'}</em>
                        </MenuItem>
                        <MenuItem value={2}>
                            <em>{'svg'}</em>
                        </MenuItem>
                        <MenuItem value={3}>
                            <em>{'gif'}</em>
                        </MenuItem>

                    </Select>
                </FormControl>

                {IconType==1 && IconSet !== 99 && (
                    <FormControl variant="standard" sx={{ minWidth: '20%', maxWidth: '40%' }} >
                        <InputLabel id="PNGSize-selector-label">{I18n.t('select a PNG size')}</InputLabel>
                        <Select
                            labelId="PNGSize-selector-label"
                            value={PNGSize ?? 1}
                            onChange={handleChangePNGSize}
                            displayEmpty
                        >
                            <MenuItem value={1}>
                                <em>{'28*28'}</em>
                            </MenuItem>
                            <MenuItem value={2}>
                                <em>{'64*64'}</em>
                            </MenuItem>
                            <MenuItem value={3}>
                                <em>{'128*128'}</em>
                            </MenuItem>

                        </Select>
                    </FormControl>
                )}


            </div>

            {IconSet === 99 && (
                <TextField
                    style={{ marginBottom: 16 }}
                    id='CustomPath'
                    label={I18n.t('custom_path')}
                    variant="standard"
                    value={CustomPath ? String(CustomPath) : ""}
                    onChange={handleChangeCustomPath}
                    sx={{ mb: 2, maxWidth: '30%' }}
                />
            )}

            <div style={{ marginTop: 12, display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
                {iconFiles.length === 0 ? (
                    <div style={{ color: theme.palette.text.secondary }}>{I18n.t('no_icons_found')}</div>
                ) : (
                    iconFiles.map((src) => {
                        // dateiname extrahieren (letzter Pfadteil)
                        const parts = src.split('/');
                        const fileName = parts[parts.length - 1] ?? '';

                        // dateiendung entfernen -> id (z.B. "1")
                        let id = fileName.replace(/\.[^.]+$/, '');

                        // Wenn id nur aus Ziffern besteht, entferne führende Nullen,
                        // aber lasse eine einzelne "0" intakt (z.B. "01" -> "1", "0" -> "0")
                        if (/^\d+$/.test(id)) {
                            id = id.replace(/^0+(?=\d)/, '');
                        }

                        // versuche Beschreibung zu finden; id kann number oder string sein -> stringvergleich
                        const description = props.symboldescription?.find(s => String((s as any).id) === id)?.description ?? '';

                        return (
                            <div key={src} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                                {/* Beschreibung oberhalb des Bildes anzeigen, falls vorhanden */}
                                {description ? (
                                    <div style={{ maxWidth: 120, fontSize: 12, color: theme.palette.text.primary, textAlign: 'center', wordBreak: 'break-all', marginBottom: 6 }}>
                                        {description}
                                    </div>
                                ) : (
                                    <div style={{ height: 18 }} /> // Platz für Ausrichtung, wenn keine Beschreibung vorhanden
                                )}
                                <img
                                    src={src}
                                    alt={src}
                                    style={{ width: 48, height: 48, objectFit: 'contain', border: '1px solid #ccc', padding: 4, background: '#fff' }}
                                    onError={(e) => {
                                        (e.currentTarget).style.display = 'none';
                                    }}
                                />
                                <div style={{ maxWidth: 120, fontSize: 11, color: theme.palette.text.secondary, textAlign: 'center', wordBreak: 'break-all' }}>{src}</div>
                            </div>
                        );
                    })
                )}
            </div>
        </div>
    );
}