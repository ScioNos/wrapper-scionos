export const SUPPORTED_LANGUAGES = Object.freeze(['en', 'fr', 'de']);
export const LANGUAGE_LABELS = Object.freeze({ en: 'English', fr: 'Français', de: 'Deutsch' });
export const LANGUAGE_MENU_TITLE = 'Language / Langue / Sprache';

const TRANSLATIONS = Object.freeze({
  en: Object.freeze({
    serviceActive: ({ service }) => `Active service: ${service}`,
    serviceLlmAvailability: 'ℹ Active LLM service — available models may vary',
    compatibility: 'Compatible Windows, macOS, Linux via ',
    chooseDestination: 'Choose where you want to go:',
    chooseDesktopAction: 'Choose a Claude Desktop / Cowork action:',
    chooseAccountAction: 'Choose an account action:',
    chooseTool: 'Choose a tool:',
    selectOption: 'Select an option:',
    selectClaudeStrategy: ({ service }) => `Select Model Strategy on ${service}:`,
    selectSubagentModel: ({ service }) => `Select Subagent Model on ${service}:`,
    selectCodexFamily: ({ service }) => `Select a Codex model family on ${service}:`,
    selectCodexModel: ({ service }) => `Select a Codex model on ${service}:`,
    selectOpenCodeFamily: ({ service }) => `Select an OpenCode model family on ${service}:`,
    selectOpenCodeModel: ({ service }) => `Select an OpenCode model on ${service}:`,
    backHome: '← Back to home',
    backStrategy: '← Back to strategy',
    returnMain: 'Return to the main menu without launching Claude Code.',
    returnPrevious: 'Return to the previous menu.',
    chooseDifferentStrategy: 'Choose a different Claude Code strategy.',
    tokenWord: 'token',
    restoreOfficialConfirm: 'Restore Claude Desktop official mode now?',
    replaceInvalidProfile: ({ requested }) => `Replace the existing invalid or non-proxy Claude Desktop profile with ${requested}?`,
    replaceCurrentMapping: ({ current, requested }) => `Replace the current Claude Desktop mapping (${current}) with ${requested}?`,
    invalidOption: 'Invalid option.',
    unavailableOption: ({ value }) => `"${value}" is not an available option.`,
    helpHome: '↑↓ navigate • Enter select • key/text select • 0/b/back exit • q/quit/exit quit • Esc quit',
    helpCompact: '↑↓ navigate • Enter select • 0/b/back back • q/quit/exit quit • Esc back',
    help: {
      tagline: 'Extensible ScioNos CLI wrapper for RouterLab-backed coding assistants.',
      commandsTitle: 'Commands:',
      optionsTitle: 'Options:',
      menu: 'Open interactive app menu',
      commands: {
        'claude-code': 'Launch Claude Code through RouterLab',
        auth: 'Manage RouterLab tokens',
        doctor: 'Diagnose local setup',
        strategies: 'List RouterLab strategies',
        'claude-desktop': 'Configure Claude Desktop through the local RouterLab proxy',
        codex: 'Launch Codex CLI directly with RouterLab',
        'codex-app': 'Open Codex App with a temporary, restorable gateway configuration',
        opencode: 'Launch OpenCode through the local RouterLab proxy',
      },
      options: {
        '--service': 'Select the RouterLab service.',
        '--lang': 'Select the wrapper interface language.',
        '--strategy': 'Select a model-routing strategy.',
        '--subagent-model': 'Select a supported Claude Code subagent model.',
        '--model': 'Select the initial Codex CLI, Codex App or OpenCode model.',
        '--token': 'Override the service token for supported commands (not Claude Code). DEPRECATED: visible in process listings and shell history; prefer --token-stdin.',
        '--token-stdin': 'Read the service token from stdin (safer than --token).',
        '--host': 'Bind a local proxy to a loopback address.',
        '--port': 'Select the Claude Desktop proxy port.',
        '--allow-origin': 'Allow an exact CORS origin; repeatable.',
        '--no-prompt': 'Disable interactive prompts.',
        '--yes': 'Confirm a mutating operation.',
        '--dry-run': 'Preview a mutating operation.',
        '--json': 'Print machine-readable JSON.',
        '--help': 'Show help.',
        '--version': 'Show the wrapper version.',
      },
      notes: [
        'Global options may appear before or after a command. Arguments after -- are passed through for Claude Code, Codex launch, and OpenCode; other commands reject them.',
        'Claude Desktop: use apply-proxy; direct profiles are refused because they expose the RouterLab token.',
        'Interactive: structured terminal console; native sessions return to home. Small or redirected terminals use the linear menu.',
        'Codex App (Windows/macOS): auth login first; launch --dry-run previews, launch --yes activates until interruption; restore --yes recovers an abandoned session. Linux is unsupported.',
      ],
    },
    usageHint: 'Run "wrapper-scionos --help" for usage.',
    didYouMean: ({ suggestion }) => `Did you mean "${suggestion}"?`,
    unexpectedArgument: ({ invocation, extras }) => `Unexpected argument for ${invocation}: ${extras}`,
    unknownOptions: ({ options }) => `Unknown option(s): ${options}`,
    optionNotValid: ({ option, invocation }) => `${option} is not valid for ${invocation}.`,
    firstLaunch: 'No RouterLab token yet? Start the free trial (7 days, 1,000,000 tokens/day, no credit card): https://routerlab.ch/en/trial — then add your key under Account & access.',
    commandHelpHint: ({ command }) => `Run "wrapper-scionos ${command} --help" for this command only.`,
    servicePaused: ({ service }) => `The ${service} service is temporarily paused. Use --service routerlab instead.`,
    routes: {
      home: 'ScioNos Wrapper',
      desktop: 'Claude Desktop / Cowork',
      account: 'Account & access',
      tools: 'Tools & diagnostics',
    },
    menu: {
      home: {
        'claude-code': ['Claude Code', 'Start a coding session through RouterLab.'],
        'claude-desktop': ['Claude Desktop / Cowork', 'Configure and run the local Desktop mapping.'],
        codex: ['Codex CLI', 'Start a Codex session through RouterLab.'],
        opencode: ['OpenCode CLI', 'Start an OpenCode session through RouterLab.'],
        auth: ['Account & access', 'Manage and validate your RouterLab token.'],
        tools: ['Tools & diagnostics', 'Inspect strategies or troubleshoot this installation.'],
        quit: ['Exit', 'Close ScioNos Wrapper.'],
      },
      desktop: {
        proxy: ['Start Local Mapping', 'Configure the selected Desktop mapping and run the local proxy.'],
        'restore-official': ['Restore Official Mode', 'Return Claude Desktop to official sign-in mode.'],
        status: ['Status', 'Show Claude Desktop configuration status.'],
        back: ['← Back to home', 'Return to the main menu.'],
      },
      account: {
        status: ['Status', 'Show token storage status.'],
        login: ['Login', 'Store a RouterLab token.'],
        test: ['Test', 'Validate the current token against RouterLab.'],
        logout: ['Logout', 'Delete the stored token.'],
        back: ['← Back to home', 'Return to the main menu.'],
      },
      tools: {
        strategies: ['Available strategies', 'Show the strategies available for this service.'],
        doctor: ['Run diagnostics', 'Check the local installation and configuration.'],
        back: ['← Back to home', 'Return to the main menu.'],
      },
    },
  }),
  fr: Object.freeze({
    serviceActive: ({ service }) => `Service actif : ${service}`,
    serviceLlmAvailability: 'ℹ Service LLM actif — les modèles disponibles peuvent varier',
    compatibility: 'Compatible Windows, macOS, Linux via ',
    chooseDestination: 'Choisissez une destination :',
    chooseDesktopAction: 'Choisissez une action pour Claude Desktop / Cowork :',
    chooseAccountAction: 'Choisissez une action de compte :',
    chooseTool: 'Choisissez un outil :',
    selectOption: 'Sélectionnez une option :',
    selectClaudeStrategy: ({ service }) => `Sélectionnez la stratégie de modèle pour ${service} :`,
    selectSubagentModel: ({ service }) => `Sélectionnez le modèle du sous-agent pour ${service} :`,
    selectCodexFamily: ({ service }) => `Sélectionnez une famille de modèles Codex pour ${service} :`,
    selectCodexModel: ({ service }) => `Sélectionnez un modèle Codex pour ${service} :`,
    selectOpenCodeFamily: ({ service }) => `Sélectionnez une famille de modèles OpenCode pour ${service} :`,
    selectOpenCodeModel: ({ service }) => `Sélectionnez un modèle OpenCode pour ${service} :`,
    backHome: '← Retour à l’accueil',
    backStrategy: '← Retour à la stratégie',
    returnMain: 'Revenir au menu principal sans lancer Claude Code.',
    returnPrevious: 'Revenir au menu précédent.',
    chooseDifferentStrategy: 'Choisir une autre stratégie Claude Code.',
    tokenWord: 'jeton',
    restoreOfficialConfirm: 'Restaurer le mode officiel de Claude Desktop maintenant ?',
    replaceInvalidProfile: ({ requested }) => `Remplacer le profil Claude Desktop invalide ou non proxy existant par ${requested} ?`,
    replaceCurrentMapping: ({ current, requested }) => `Remplacer le mappage Claude Desktop actuel (${current}) par ${requested} ?`,
    invalidOption: 'Option invalide.',
    unavailableOption: ({ value }) => `"${value}" n’est pas une option disponible.`,
    helpHome: '↑↓ naviguer • Entrée sélectionner • touche/texte sélectionner • 0/b/back quitter • q/quit/exit quitter • Échap quitter',
    helpCompact: '↑↓ naviguer • Entrée sélectionner • 0/b/back retour • q/quit/exit quitter • Échap retour',
    help: {
      tagline: 'Wrapper CLI ScioNos extensible pour les assistants de code via RouterLab.',
      commandsTitle: 'Commandes :',
      optionsTitle: 'Options :',
      menu: 'Ouvrir le menu interactif',
      commands: {
        'claude-code': 'Lancer Claude Code via RouterLab',
        auth: 'Gérer les tokens RouterLab',
        doctor: 'Diagnostiquer l’installation locale',
        strategies: 'Lister les stratégies RouterLab',
        'claude-desktop': 'Configurer Claude Desktop via le proxy local RouterLab',
        codex: 'Lancer Codex CLI directement avec RouterLab',
        'codex-app': 'Ouvrir Codex App avec une configuration passerelle temporaire et restaurable',
        opencode: 'Lancer OpenCode via le proxy local RouterLab',
      },
      options: {
        '--service': 'Choisir le service RouterLab.',
        '--lang': 'Choisir la langue de l’interface du wrapper.',
        '--strategy': 'Choisir une stratégie de routage de modèle.',
        '--subagent-model': 'Choisir un modèle de sous-agent Claude Code pris en charge.',
        '--model': 'Choisir le modèle initial de Codex CLI, Codex App ou OpenCode.',
        '--token': 'Remplacer le token du service pour les commandes prises en charge (pas Claude Code). DÉPRÉCIÉ : visible dans la liste des processus et l’historique du shell ; préférez --token-stdin.',
        '--token-stdin': 'Lire le token du service depuis stdin (plus sûr que --token).',
        '--host': 'Lier un proxy local à une adresse loopback.',
        '--port': 'Choisir le port du proxy Claude Desktop.',
        '--allow-origin': 'Autoriser une origine CORS exacte ; répétable.',
        '--no-prompt': 'Désactiver les invites interactives.',
        '--yes': 'Confirmer une opération qui modifie l’état.',
        '--dry-run': 'Prévisualiser une opération qui modifie l’état.',
        '--json': 'Afficher du JSON lisible par machine.',
        '--help': 'Afficher l’aide.',
        '--version': 'Afficher la version du wrapper.',
      },
      notes: [
        'Les options globales peuvent apparaître avant ou après une commande. Les arguments après -- sont transmis à Claude Code, Codex launch et OpenCode ; les autres commandes les rejettent.',
        'Claude Desktop : utilisez apply-proxy ; les profils directs sont refusés car ils exposent le token RouterLab.',
        'Interactif : console terminal structurée ; les sessions natives reviennent à l’accueil. Les terminaux petits ou redirigés utilisent le menu linéaire.',
        'Codex App (Windows/macOS) : auth login d’abord ; launch --dry-run prévisualise, launch --yes active jusqu’à interruption ; restore --yes récupère une session abandonnée. Linux non pris en charge.',
      ],
    },
    usageHint: 'Lancez « wrapper-scionos --help » pour l’usage.',
    didYouMean: ({ suggestion }) => `Vouliez-vous dire « ${suggestion} » ?`,
    unexpectedArgument: ({ invocation, extras }) => `Argument inattendu pour ${invocation} : ${extras}`,
    unknownOptions: ({ options }) => `Option(s) inconnue(s) : ${options}`,
    optionNotValid: ({ option, invocation }) => `${option} n’est pas valable pour ${invocation}.`,
    firstLaunch: 'Pas encore de token RouterLab ? Commencez l’essai gratuit (7 jours, 1 000 000 tokens/jour, sans carte) : https://routerlab.ch/fr/trial — puis ajoutez votre clé dans Compte & accès.',
    commandHelpHint: ({ command }) => `Lancez « wrapper-scionos ${command} --help » pour cette seule commande.`,
    servicePaused: ({ service }) => `Le service ${service} est temporairement en pause. Utilisez --service routerlab à la place.`,
    routes: {
      home: 'ScioNos Wrapper',
      desktop: 'Claude Desktop / Cowork',
      account: 'Compte et accès',
      tools: 'Outils et diagnostics',
    },
    menu: {
      home: {
        'claude-code': ['Claude Code', 'Démarrer une session de code via RouterLab.'],
        'claude-desktop': ['Claude Desktop / Cowork', 'Configurer et lancer le mappage Desktop local.'],
        codex: ['Codex CLI', 'Démarrer une session Codex via RouterLab.'],
        opencode: ['OpenCode CLI', 'Démarrer une session OpenCode via RouterLab.'],
        auth: ['Compte et accès', 'Gérer et valider votre jeton RouterLab.'],
        tools: ['Outils et diagnostics', 'Consulter les stratégies ou diagnostiquer l’installation.'],
        quit: ['Quitter', 'Fermer ScioNos Wrapper.'],
      },
      desktop: {
        proxy: ['Démarrer le mappage local', 'Configurer le mappage Desktop choisi et lancer le proxy local.'],
        'restore-official': ['Restaurer le mode officiel', 'Revenir au mode de connexion officiel de Claude Desktop.'],
        status: ['État', 'Afficher l’état de la configuration de Claude Desktop.'],
        back: ['← Retour à l’accueil', 'Revenir au menu principal.'],
      },
      account: {
        status: ['État', 'Afficher l’état du stockage du jeton.'],
        login: ['Connexion', 'Enregistrer un jeton RouterLab.'],
        test: ['Tester', 'Valider le jeton actuel auprès de RouterLab.'],
        logout: ['Déconnexion', 'Supprimer le jeton enregistré.'],
        back: ['← Retour à l’accueil', 'Revenir au menu principal.'],
      },
      tools: {
        strategies: ['Stratégies disponibles', 'Afficher les stratégies disponibles pour ce service.'],
        doctor: ['Lancer les diagnostics', 'Vérifier l’installation et la configuration locales.'],
        back: ['← Retour à l’accueil', 'Revenir au menu principal.'],
      },
    },
  }),
  de: Object.freeze({
    serviceActive: ({ service }) => `Aktiver Dienst: ${service}`,
    serviceLlmAvailability: 'ℹ LLM-Dienst aktiv — verfügbare Modelle können variieren',
    compatibility: 'Kompatibel mit Windows, macOS und Linux über ',
    chooseDestination: 'Wohin möchten Sie gehen?',
    chooseDesktopAction: 'Wählen Sie eine Claude-Desktop-Aktion:',
    chooseAccountAction: 'Wählen Sie eine Kontoaktion:',
    chooseTool: 'Wählen Sie ein Werkzeug:',
    selectOption: 'Wählen Sie eine Option:',
    selectClaudeStrategy: ({ service }) => `Wählen Sie die Modellstrategie für ${service}:`,
    selectSubagentModel: ({ service }) => `Wählen Sie das Unteragentenmodell für ${service}:`,
    selectCodexFamily: ({ service }) => `Wählen Sie eine Codex-Modellfamilie für ${service}:`,
    selectCodexModel: ({ service }) => `Wählen Sie ein Codex-Modell für ${service}:`,
    selectOpenCodeFamily: ({ service }) => `Wählen Sie eine OpenCode-Modellfamilie für ${service}:`,
    selectOpenCodeModel: ({ service }) => `Wählen Sie ein OpenCode-Modell für ${service}:`,
    backHome: '← Zum Startmenü',
    backStrategy: '← Zur Strategie',
    returnMain: 'Zum Hauptmenü zurückkehren, ohne Claude Code zu starten.',
    returnPrevious: 'Zum vorherigen Menü zurückkehren.',
    chooseDifferentStrategy: 'Eine andere Claude-Code-Strategie wählen.',
    tokenWord: 'Token',
    restoreOfficialConfirm: 'Den offiziellen Claude-Desktop-Modus jetzt wiederherstellen?',
    replaceInvalidProfile: ({ requested }) => `Das vorhandene ungültige oder nicht als Proxy konfigurierte Claude-Desktop-Profil durch ${requested} ersetzen?`,
    replaceCurrentMapping: ({ current, requested }) => `Das aktuelle Claude-Desktop-Mapping (${current}) durch ${requested} ersetzen?`,
    invalidOption: 'Ungültige Option.',
    unavailableOption: ({ value }) => `„${value}“ ist keine verfügbare Option.`,
    helpHome: '↑↓ navigieren • Enter auswählen • Taste/Text auswählen • 0/b/back beenden • q/quit/exit beenden • Esc beenden',
    helpCompact: '↑↓ navigieren • Enter auswählen • 0/b/back zurück • q/quit/exit beenden • Esc zurück',
    help: {
      tagline: 'Erweiterbarer ScioNos-CLI-Wrapper für Coding-Assistenten über RouterLab.',
      commandsTitle: 'Befehle:',
      optionsTitle: 'Optionen:',
      menu: 'Interaktives App-Menü öffnen',
      commands: {
        'claude-code': 'Claude Code über RouterLab starten',
        auth: 'RouterLab-Token verwalten',
        doctor: 'Lokale Einrichtung diagnostizieren',
        strategies: 'RouterLab-Strategien auflisten',
        'claude-desktop': 'Claude Desktop über den lokalen RouterLab-Proxy konfigurieren',
        codex: 'Codex CLI direkt mit RouterLab starten',
        'codex-app': 'Codex App mit temporärer, wiederherstellbarer Gateway-Konfiguration öffnen',
        opencode: 'OpenCode über den lokalen RouterLab-Proxy starten',
      },
      options: {
        '--service': 'Den RouterLab-Dienst auswählen.',
        '--lang': 'Die Sprache der Wrapper-Oberfläche auswählen.',
        '--strategy': 'Eine Modell-Routing-Strategie auswählen.',
        '--subagent-model': 'Ein unterstütztes Claude-Code-Subagent-Modell auswählen.',
        '--model': 'Das Startmodell für Codex CLI, Codex App oder OpenCode auswählen.',
        '--token': 'Den Dienst-Token für unterstützte Befehle ersetzen (nicht Claude Code). VERALTET: in Prozesslisten und Shell-Verlauf sichtbar; --token-stdin bevorzugen.',
        '--token-stdin': 'Den Dienst-Token von stdin lesen (sicherer als --token).',
        '--host': 'Einen lokalen Proxy an eine Loopback-Adresse binden.',
        '--port': 'Den Port des Claude-Desktop-Proxys auswählen.',
        '--allow-origin': 'Eine exakte CORS-Origin erlauben; wiederholbar.',
        '--no-prompt': 'Interaktive Eingabeaufforderungen deaktivieren.',
        '--yes': 'Eine zustandsändernde Operation bestätigen.',
        '--dry-run': 'Eine zustandsändernde Operation vorab anzeigen.',
        '--json': 'Maschinenlesbares JSON ausgeben.',
        '--help': 'Hilfe anzeigen.',
        '--version': 'Die Wrapper-Version anzeigen.',
      },
      notes: [
        'Globale Optionen können vor oder nach einem Befehl stehen. Argumente nach -- werden an Claude Code, Codex launch und OpenCode durchgereicht; andere Befehle lehnen sie ab.',
        'Claude Desktop: apply-proxy verwenden; direkte Profile werden abgelehnt, da sie den RouterLab-Token offenlegen.',
        'Interaktiv: strukturierte Terminal-Konsole; native Sitzungen kehren zum Startmenü zurück. Kleine oder umgeleitete Terminals nutzen das lineare Menü.',
        'Codex App (Windows/macOS): zuerst auth login; launch --dry-run zeigt eine Vorschau, launch --yes aktiviert bis zur Unterbrechung; restore --yes stellt eine abgebrochene Sitzung wieder her. Linux wird nicht unterstützt.',
      ],
    },
    usageHint: '„wrapper-scionos --help“ zeigt die Verwendung.',
    didYouMean: ({ suggestion }) => `Meinten Sie „${suggestion}“?`,
    unexpectedArgument: ({ invocation, extras }) => `Unerwartetes Argument für ${invocation}: ${extras}`,
    unknownOptions: ({ options }) => `Unbekannte Option(en): ${options}`,
    optionNotValid: ({ option, invocation }) => `${option} ist für ${invocation} nicht gültig.`,
    firstLaunch: 'Noch kein RouterLab-Token? Starten Sie die kostenlose Testphase (7 Tage, 1.000.000 Token/Tag, ohne Kreditkarte): https://routerlab.ch/de/trial — danach den Schlüssel unter Konto & Zugang hinzufügen.',
    commandHelpHint: ({ command }) => `„wrapper-scionos ${command} --help“ zeigt nur diesen Befehl.`,
    servicePaused: ({ service }) => `Der Dienst ${service} ist vorübergehend pausiert. Verwenden Sie stattdessen --service routerlab.`,
    routes: {
      home: 'ScioNos Wrapper',
      desktop: 'Claude Desktop / Cowork',
      account: 'Konto und Zugriff',
      tools: 'Werkzeuge und Diagnose',
    },
    menu: {
      home: {
        'claude-code': ['Claude Code', 'Eine Codingsitzung über RouterLab starten.'],
        'claude-desktop': ['Claude Desktop / Cowork', 'Das lokale Desktop-Mapping konfigurieren und starten.'],
        codex: ['Codex CLI', 'Eine Codex-Sitzung über RouterLab starten.'],
        opencode: ['OpenCode CLI', 'Eine OpenCode-Sitzung über RouterLab starten.'],
        auth: ['Konto und Zugriff', 'Ihren RouterLab-Token verwalten und prüfen.'],
        tools: ['Werkzeuge und Diagnose', 'Strategien anzeigen oder die Installation prüfen.'],
        quit: ['Beenden', 'ScioNos Wrapper schließen.'],
      },
      desktop: {
        proxy: ['Lokales Mapping starten', 'Das gewählte Desktop-Mapping konfigurieren und den lokalen Proxy starten.'],
        'restore-official': ['Offiziellen Modus wiederherstellen', 'Zum offiziellen Anmeldemodus von Claude Desktop zurückkehren.'],
        status: ['Status', 'Den Konfigurationsstatus von Claude Desktop anzeigen.'],
        back: ['← Zum Startmenü', 'Zum Hauptmenü zurückkehren.'],
      },
      account: {
        status: ['Status', 'Den Status der Token-Speicherung anzeigen.'],
        login: ['Anmelden', 'Einen RouterLab-Token speichern.'],
        test: ['Testen', 'Den aktuellen Token bei RouterLab prüfen.'],
        logout: ['Abmelden', 'Den gespeicherten Token löschen.'],
        back: ['← Zum Startmenü', 'Zum Hauptmenü zurückkehren.'],
      },
      tools: {
        strategies: ['Verfügbare Strategien', 'Die für diesen Dienst verfügbaren Strategien anzeigen.'],
        doctor: ['Diagnose ausführen', 'Die lokale Installation und Konfiguration prüfen.'],
        back: ['← Zum Startmenü', 'Zum Hauptmenü zurückkehren.'],
      },
    },
  }),
});

export function normalizeLanguage(value) {
  const normalized = String(value ?? '').trim().toLowerCase().replace('_', '-');
  if (!normalized) return null;
  const language = normalized.split('-')[0];
  return SUPPORTED_LANGUAGES.includes(language) ? language : null;
}

export function resolveLanguage(explicitValue = null, env = process.env) {
  const explicit = normalizeLanguage(explicitValue);
  if (explicit) return explicit;
  const environmentValue = env?.SCIONOS_LANG ?? env?.SCIONOS_LANGUAGE ?? env?.LC_ALL ?? env?.LANG;
  return normalizeLanguage(environmentValue) ?? 'en';
}

export function translate(language, key, variables = {}) {
  const dictionary = TRANSLATIONS[resolveLanguage(language)];
  const value = dictionary[key] ?? TRANSLATIONS.en[key] ?? key;
  return typeof value === 'function' ? value(variables) : value;
}

export function translateMenuItem(language, routeId, value) {
  const dictionary = TRANSLATIONS[resolveLanguage(language)] ?? TRANSLATIONS.en;
  return dictionary.menu[routeId]?.[value] ?? TRANSLATIONS.en.menu[routeId]?.[value] ?? null;
}

export function translateRoute(language, routeId) {
  const dictionary = TRANSLATIONS[resolveLanguage(language)] ?? TRANSLATIONS.en;
  return dictionary.routes[routeId] ?? TRANSLATIONS.en.routes[routeId] ?? routeId;
}

export function translateHelp(language) {
  const dictionary = TRANSLATIONS[resolveLanguage(language)] ?? TRANSLATIONS.en;
  return dictionary.help ?? TRANSLATIONS.en.help;
}

export function getHelpText(language, mode = 'compact') {
  return translate(language, mode === 'home' || mode === 'full' ? 'helpHome' : 'helpCompact');
}
