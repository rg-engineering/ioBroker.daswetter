/* eslint-disable prettier/prettier */
/* eslint-disable prefer-template */
/* eslint-disable quote-props */
import React from 'react';
import { ThemeProvider, StyledEngineProvider } from '@mui/material/styles';

import { AppBar, Tabs, Tab, CssBaseline } from '@mui/material';
import Box from '@mui/material/Box';
import IconButton from '@mui/material/IconButton';
import Tooltip from '@mui/material/Tooltip';
import CloudUploadIcon from '@mui/icons-material/CloudUpload';
import CloudDownloadIcon from '@mui/icons-material/CloudDownload';

import {
    Loader,
    I18n,
    GenericApp,
    type IobTheme,
    type GenericAppProps,
    type GenericAppState,
    AdminConnection,
    ScrollbarStyles
} from '@iobroker/gui-components';


import TabMainSettings from './Tabs/MainSettings';
import TabSymbolSettings from './Tabs/SymbolSettings';
import TabWindSymbolSettings from './Tabs/WindSymbolSettings';
import TabMoonSymbolSettings from './Tabs/MoonSymbolSettings';

import enLang from './i18n/en.json';
import deLang from './i18n/de.json';
import ruLang from './i18n/ru.json';
import ptLang from './i18n/pt.json';
import nlLang from './i18n/nl.json';
import frLang from './i18n/fr.json';
import itLang from './i18n/it.json';
import esLang from './i18n/es.json';
import plLang from './i18n/pl.json';
import ukLang from './i18n/uk.json';
import zhCnLang from './i18n/zh-cn.json';

import type { DasWetterAdapterConfig, SymbolDescription } from "./types";
import LegacyMigrator from './MigrateData';

function isModernTheme(theme: IobTheme): boolean {
    return theme.name === 'modernLight' || theme.name === 'modernDark';
}

const styles: Record<string, any> = {
    tabContent: {
        padding: 10,
        height: 'calc(100% - 64px - 48px - 20px)',
        overflow: 'auto',
    },
    tabContentIFrame: {
        padding: 10,
        height: 'calc(100% - 64px - 48px - 20px - 38px)',
        overflow: 'auto',
    },
    tab: (theme: IobTheme): React.CSSProperties => ({
        color: isModernTheme(theme) ? theme.palette.text.secondary : theme.palette.primary.contrastText,
    }),
    selected: (theme: IobTheme): React.CSSProperties => ({
        color: isModernTheme(theme) ? theme.palette.primary.main : theme.palette.primary.contrastText,
    }),
    indicator: (theme: IobTheme): React.CSSProperties => ({
        backgroundColor: isModernTheme(theme) ? theme.palette.primary.main : theme.palette.secondary.main,
    }),
};

const tabs: {
    name: string;
    title: string;
    icon?: React.JSX.Element;
    tooltip?: string;
}[] = [
        {
            name: 'main_settings',
            title: 'Main_settings',
        },
        {
            name: 'symbol_settings',
            title: 'Symbol_settings',
        },
        {
            name: 'windsymbol_settings',
            title: 'WindSymbol_settings',
        },
        {
            name: 'moonsymbol_settings',
            title: 'MoonSymbol_settings',
        },

    ];



interface AppState extends GenericAppState {
    moreLoaded: boolean;
    rooms: Record<string, ioBroker.EnumObject> | null;
    functions: Record<string, ioBroker.EnumObject> | null;
    alive: boolean;
    systemConfig: ioBroker.SystemConfigObject | null;
}

class App extends GenericApp<GenericAppProps, AppState> {

    private uploadInputRef: React.RefObject<HTMLInputElement | null> = React.createRef<HTMLInputElement>();
    private symboldescription: SymbolDescription[] | null = null;
    constructor(props: GenericAppProps) {
        const extendedProps = { ...props };
        extendedProps.encryptedFields = ['ApiKey'];

        extendedProps.translations = {
            en: enLang,
            de: deLang,
            ru: ruLang,
            pt: ptLang,
            nl: nlLang,
            fr: frLang,
            it: itLang,
            es: esLang,
            pl: plLang,
            uk: ukLang,
            'zh-cn': zhCnLang,
        };

        // @ts-expect-error tbd
        extendedProps.Connection = AdminConnection;

        extendedProps.sentryDSN = window.sentryDSN;

        super(props, extendedProps);
        this.state = {
            ...this.state,
            moreLoaded: false,
            rooms: null,
            alive: false,
            systemConfig: null,
        };

        console.log("constructor done" );
    }


    

    

    async onConnectionReady(): Promise<void> {
        super.onConnectionReady();
        const selectedTab = window.localStorage.getItem(`daswetter.${this.instance}.selectedTab`) || 'main_settings';

        void this.socket.getEnums('rooms').then(rooms => this.setState({ moreLoaded: true, rooms }));
        void this.socket.getEnums('functions').then(functions => this.setState({ moreLoaded: true, functions }));

        const systemConfig = await this.socket.getSystemConfig();
        const aliveState = await this.socket.getState(`system.adapter.daswetter.${this.instance}.alive`);
        this.setState({ alive: !!aliveState?.val, selectedTab, systemConfig });
        await this.socket.subscribeState(`system.adapter.daswetter.${this.instance}.alive`, this.onAliveChanged);


        await this.GetSymbolDescription();

        // Migration auslagern - ruft LegacyMigrator.migrate auf
        try {
            LegacyMigrator.migrate(
                (this.state.native as any) || {},
                this.state.systemConfig,
                this.getIsChanged.bind(this),
                (partial) => this.setState(partial as any)
            );
        } catch (err) {
            console.error('Fehler beim Aufruf des LegacyMigrators:', err);
        }

        console.log("onConnectionReady done");

    }


    async GetSymbolDescription() : Promise<void> {

        const instance = `daswetter.${this.instance}`;

        //console.log("111 GetSymbolDescription called " + instance);

        try {
            const result = await this.socket.sendTo(instance, "getsysmboldescription", "getsysmboldescription");
            //console.log("222 got description : " + JSON.stringify(result));
            this.symboldescription = result;

        } catch (err) {
            console.error("Error getting symbol description: " + err);

        }
    }


    onAliveChanged = (_id: string, state: ioBroker.State | null | undefined): void => {
        if (!!state?.val !== this.state.alive) {
            this.setState({ alive: !!state?.val });
        }
    };

    // Download current native config as JSON file
    onDownloadConfig = (): void => {
        try {
            const data = this.state.native || {};
            const json = JSON.stringify(data, null, 2);
            const blob = new Blob([json], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            const fileName = `daswetter-config-instance-${this.instance}.json`;
            a.href = url;
            a.download = fileName;
            document.body.appendChild(a);
            a.click();
            a.remove();
            URL.revokeObjectURL(url);
        } catch (err) {
            console.error('Fehler beim Download der Konfiguration:', err);
            // einfache Nutzerinfo
            // eslint-disable-next-line no-alert
            alert(I18n.t('Failed to download configuration'));
        }
    };

    // Trigger hidden file input
    onUploadClick = (): void => {
        this.uploadInputRef.current?.click();
    };

    // Read uploaded JSON file and apply to native config (simple overwrite)
    onUploadChange = (e: React.ChangeEvent<HTMLInputElement>): void => {
        const file = e.target.files?.[0];
        if (!file) {
            return;
        }

        const reader = new FileReader();
        reader.onload = () => {
            try {
                const text = reader.result as string;
                const parsed = JSON.parse(text) as DasWetterAdapterConfig;
                // Set native and mark as changed
                this.setState({ native: parsed as any, changed: this.getIsChanged(parsed as any) });
                // eslint-disable-next-line no-alert
                alert(I18n.t('Configuration loaded from file'));
            } catch (err) {
                console.error('Fehler beim Einlesen der Konfigurationsdatei:', err);
                // eslint-disable-next-line no-alert
                alert(I18n.t('Invalid configuration file'));
            } finally {
                // Clear file input so same file can be selected again if needed
                if (this.uploadInputRef.current) {
                    this.uploadInputRef.current.value = '';
                }
            }
        };
        reader.onerror = (ev) => {
            console.error('FileReader error', ev);
            // eslint-disable-next-line no-alert
            alert(I18n.t('Failed to read file'));
        };
        reader.readAsText(file);
    };

    renderMainSettings(): React.JSX.Element {
        if (!this.state.systemConfig) {
            return <div>{I18n.t('Loading...')}</div>;
        }

        console.log("renderMainSettings called");

        return (
            <TabMainSettings
                alive={this.state.alive}
                common={this.common || ({} as ioBroker.InstanceCommon)}
                socket={this.socket}
                native={this.state.native as DasWetterAdapterConfig}
                instance={this.instance}
                adapterName={this.adapterName}
                changeNative={(native): void =>
                    this.setState({ native, changed: this.getIsChanged(native) })
                }
                themeType={this.state.themeType}
                theme={this.state.theme}
                themeName={this.state.themeName}
                systemConfig={this.state.systemConfig}
            />
        );
    }

    renderSymbolSettings(): React.JSX.Element {
        if (!this.state.systemConfig) {
            return <div>{I18n.t('Loading...')}</div>;
        }

        console.log("renderSymbolSettings called");

        return (
            <TabSymbolSettings
                alive={this.state.alive}
                common={this.common || ({} as ioBroker.InstanceCommon)}
                socket={this.socket}
                native={this.state.native as DasWetterAdapterConfig}
                instance={this.instance}
                adapterName={this.adapterName}
                changeNative={(native): void =>
                    this.setState({ native, changed: this.getIsChanged(native) })
                }
                themeType={this.state.themeType}
                theme={this.state.theme}
                themeName={this.state.themeName}
                systemConfig={this.state.systemConfig}
                symboldescription={this.symboldescription}
            />
        );
    }

    renderWindSymbolSettings(): React.JSX.Element {
        if (!this.state.systemConfig) {
            return <div>{I18n.t('Loading...')}</div>;
        }

        console.log("renderWindSymbolSettings called");

        return (
            <TabWindSymbolSettings
                alive={this.state.alive}
                common={this.common || ({} as ioBroker.InstanceCommon)}
                socket={this.socket}
                native={this.state.native as DasWetterAdapterConfig}
                instance={this.instance}
                adapterName={this.adapterName}
                changeNative={(native): void =>
                    this.setState({ native, changed: this.getIsChanged(native) })
                }
                themeType={this.state.themeType}
                theme={this.state.theme}
                themeName={this.state.themeName}
                systemConfig={this.state.systemConfig}
               
            />
        );
    }

    renderMoonSymbolSettings(): React.JSX.Element {
        if (!this.state.systemConfig) {
            return <div>{I18n.t('Loading...')}</div>;
        }

        console.log("renderMoonSymbolSettings called");

        return (
            <TabMoonSymbolSettings
                alive={this.state.alive}
                common={this.common || ({} as ioBroker.InstanceCommon)}
                socket={this.socket}
                native={this.state.native as DasWetterAdapterConfig}
                instance={this.instance}
                adapterName={this.adapterName}
                changeNative={(native): void =>
                    this.setState({ native, changed: this.getIsChanged(native) })
                }
                themeType={this.state.themeType}
                theme={this.state.theme}
                themeName={this.state.themeName}
                systemConfig={this.state.systemConfig}
                
            />
        );
    }


    renderTab(): React.JSX.Element {

        console.log("renderTab called");

        if (this.state.selectedTab === 'main_settings' || !this.state.selectedTab) {
            return this.renderMainSettings();
        }
        if (this.state.selectedTab === 'symbol_settings' || !this.state.selectedTab) {
            return this.renderSymbolSettings();
        }
        if (this.state.selectedTab === 'windsymbol_settings' || !this.state.selectedTab) {
            return this.renderWindSymbolSettings();
        }
        if (this.state.selectedTab === 'moonsymbol_settings' || !this.state.selectedTab) {
            return this.renderMoonSymbolSettings();
        }



        console.log("renderTab done");

        return <div>{I18n.t('Unknown tab')} {this.state.selectedTab}</div>;
    }

    render(): React.JSX.Element {

        console.log("render called");

        if (!this.state.loaded || !this.state.moreLoaded) {
            return (
                <StyledEngineProvider injectFirst>
                    <ThemeProvider theme={this.state.theme}>
                        <CssBaseline />
                        <Loader
                            themeType={this.state.themeType}
                            backgroundColor={this.state.theme.palette.background.default}
                        />
                    </ThemeProvider>
                </StyledEngineProvider>
            );
        }


        return (
            <StyledEngineProvider injectFirst>
                <ThemeProvider theme={this.state.theme}>
                    <CssBaseline />
                    <ScrollbarStyles theme={this.state.theme} />
                    <div
                        className="App"
                        style={{
                            background: this.state.theme.palette.background.default,
                            color: this.state.theme.palette.text.primary,
                        }}
                    >

                        <input
                            ref={this.uploadInputRef}
                            type="file"
                            accept=".json,application/json"
                            style={{ display: 'none' }}
                            onChange={this.onUploadChange}
                        />

                        <AppBar
                            position="static"
                            sx={{ flexDirection: 'row', alignItems: 'center' }}
                        >
                            <Tabs
                                sx={{
                                    flexGrow: 1,
                                    minWidth: 0,
                                    '& .MuiTabs-indicator': styles.indicator(this.state.theme),
                                }}
                                indicatorColor="secondary"
                                value={this.state.selectedTab || tabs[0].name}
                                onChange={(_e, value) => {
                                    this.setState({ selectedTab: value });
                                    window.localStorage.setItem(`daswetter.${this.instance}.selectedTab`, value);
                                }}
                                variant="scrollable"
                                scrollButtons="auto"
                            >
                                {tabs.map(tab => (
                                    <Tab
                                        value={tab.name}
                                        sx={{
                                            ...styles.tab(this.state.theme),
                                            '&.Mui-selected': styles.selected(this.state.theme),
                                        }}
                                        label={
                                            tab.icon ? (
                                                <>
                                                    {tab.icon}
                                                    {I18n.t(tab.title)}
                                                </>
                                            ) : (
                                                I18n.t(tab.title)
                                            )
                                        }
                                        data-name={tab.name}
                                        key={tab.name}
                                        title={tab.tooltip ? I18n.t(tab.tooltip) : undefined}
                                    />
                                ))}
                            </Tabs>

                            <Box sx={{ display: "flex", alignItems: "center", pr: 1 }}>
                                <Tooltip title={I18n.t('Download configuration')}>
                                    <IconButton
                                        color="inherit"
                                        onClick={this.onDownloadConfig}
                                        size="large"
                                        aria-label="download-config"
                                    >
                                        <CloudDownloadIcon />
                                    </IconButton>
                                </Tooltip>
                                <Tooltip title={I18n.t('Upload configuration')}>
                                    <IconButton
                                        color="inherit"
                                        onClick={this.onUploadClick}
                                        size="large"
                                        aria-label="upload-config"
                                    >
                                        <CloudUploadIcon />
                                    </IconButton>
                                </Tooltip>
                            </Box>
                      


                        </AppBar>
                        <div style={this.isIFrame ? styles.tabContentIFrame : styles.tabContent}>
                            {this.renderTab()}
                        </div>
                       
                        {this.renderError()}
                        {this.renderSaveCloseButtons()}
                    </div>
                </ThemeProvider>
            </StyledEngineProvider>
        );





    }
}

export default App;
