import {
  toast,
  prepareChart,
  replayChart,
  setWtsLocale,
  normalizeLocale,
  parseIsoDate,
  closeDialog,
  setWtsTheme,
  normalizeTheme,
} from '../src/index.js';

const STORAGE_KEY = 'wts-ui.playground.locale';

const DEMO_I18N = {
  'pt-BR': {
    'page.title': 'wts-ui · playground',
    'page.description': 'wts-ui — playground do kit vanilla e dos tokens de design.',
    'locale.group': 'Idioma / Language',
    'theme.group': 'Tema',
    'theme.dracula': 'Tema Dracula',
    'theme.dark': 'Tema escuro',
    'theme.light': 'Tema claro',
    'theme.ubuntu': 'Tema Ubuntu escuro',
    'top.commands': 'Comandos',
    'top.commandsTip': 'Busca rápida — Ctrl+K',
    'top.menuTip': 'Abrir menu lateral',
    'hero.eyebrow': 'Playground · design tokens + vanilla web components',
    'hero.title': 'Um kit pequeno para UI local-first.',
    'hero.lead': 'Sem dependências, sem build e sem estilos inline. Este playground mostra todos os componentes em ação — feito para Firefox, mobile, PWA offline e CSP estrita.',
    'hero.toast': 'Mostrar toast',
    'hero.dialog': 'Abrir diálogo',
    'hero.palette': 'Paleta de comandos',
    'stats.sessions': 'Sessões',
    'stats.sessionsSuffix': ' sessões',
    'stats.volume': 'Volume',
    'stats.update': 'Atualizar números',
    'components.eyebrow': 'Biblioteca',
    'components.title': 'Componentes',
    'components.badge': 'zero runtime deps',
    'fields.title': 'Formulários e botões',
    'fields.searchLabel': 'Buscar exercício',
    'fields.searchPlaceholder': 'Supino, barra fixa…',
    'fields.save': 'Salvar',
    'fields.cancel': 'Cancelar',
    'fields.delete': 'Excluir',
    'fields.addTip': 'Adicionar',
    'autocomplete.title': 'Autocomplete / Combobox',
    'autocomplete.description': 'Padrão: texto livre com sugestões. Marque “Seleção estrita” para exigir um item da lista.',
    'autocomplete.exerciseLabel': 'Exercício',
    'autocomplete.strict': 'Seleção estrita (combobox)',
    'autocomplete.hint': 'Digite para filtrar, use ↑ ↓ e Enter.',
    'autocomplete.toast': 'Exercício: {label}',
    'autocomplete.invalid': 'Escolha um exercício da lista.',
    'autocomplete.itemEsteira': 'Esteira',
    'badges.strength': 'Força',
    'badges.cardio': 'Cardio',
    'badges.warmup': 'Aquecimento',
    'badges.active': 'Ativo',
    'badges.attention': 'Atenção',
    'fields2.title': 'Campos e estados',
    'fields2.muscle': 'Grupo muscular',
    'fields2.muscleChest': 'Peito',
    'fields2.muscleBack': 'Costas',
    'fields2.muscleLegs': 'Pernas',
    'fields2.notes': 'Observações',
    'fields2.notesPlaceholder': 'Como foi o treino?',
    'fields2.active': 'Ativo',
    'fields2.optionA': 'Opção A',
    'fields2.optionB': 'Opção B',
    'fields2.disabled': 'Desabilitado',
    'fields2.saving': 'Salvando…',
    'fields2.tooltip': 'Tooltip com hover e foco',
    'otp.title': 'OTP',
    'otp.description': 'Digite ou cole um código de 6 dígitos.',
    'calendar.title': 'Calendário',
    'calendar.selected': 'Selecionado',
    'dropzone.title': 'Upload',
    'sortable.title': 'Lista ordenável',
    'sortable.description': 'Arraste pela alça ou use ↑ / ↓ com o foco na alça.',
    'sortable.itemSupino': 'Supino reto com halteres',
    'sortable.itemRemada': 'Remada curvada',
    'sortable.itemAgachamento': 'Agachamento livre',
    'sortable.item.supino': 'Supino reto com halteres',
    'sortable.item.remada': 'Remada curvada',
    'sortable.item.agachamento': 'Agachamento livre',
    'muscles.chest': 'Peito',
    'muscles.back': 'Costas',
    'muscles.legs': 'Pernas',
    'chart.title': 'Gráfico animado',
    'chart.aria': 'Exemplo de gráfico de barras com linha de RPE',
    'chart.replay': 'Reproduzir gráfico',
    'chart.caption': 'Duração e RPE nas últimas 6 sessões',
    'table.title': 'Tabela ordenável',
    'table.exercise': 'Exercício',
    'table.load': 'Carga (kg)',
    'table.sets': 'Séries',
    'table.exSupino': 'Supino reto',
    'table.exAgachamento': 'Agachamento livre',
    'table.exRemada': 'Remada curvada',
    'empty.title': 'Estado vazio',
    'empty.badge': 'Vazio',
    'empty.heading': 'Nenhum treino ainda',
    'empty.body': 'Comece registrando sua primeira sessão ou importe um histórico.',
    'empty.action': 'Começar',
    'empty.toast': 'Ação do estado vazio acionada.',
    'usage.title': 'Como usar',
    'usage.notePrefix': 'Ou importe funções:',
    'carousel.title': 'Carrossel',
    'carousel.s1.title': 'Scroll-snap nativo',
    'carousel.s1.body': 'Gesto de toque, teclado e botões funcionam sem biblioteca externa.',
    'carousel.s2.title': 'Indicadores',
    'carousel.s2.body': 'Pontinhos sincronizados com o slide mais próximo.',
    'carousel.s3.title': 'Mobile primeiro',
    'carousel.s3.body': 'Setas escondem no celular e o swipe continua natural.',
    'carousel.s4.title': 'Temporal no calendário',
    'carousel.s4.body': 'Datas sem fuso e sem os bugs clássicos de Date.',
    'carousel.s5.title': 'Tema por tokens',
    'carousel.s5.body': 'Dracula por padrão, sobrescrito com CSS variables.',
    'carousel.s6.title': 'Build em linha única',
    'carousel.s6.body': 'CSS e JS minificados em um arquivo cada, sem dependências.',
    'extra.eyebrow': 'Extras',
    'extra.title': 'Mais componentes',
    'extra.badge': 'estados completos',
    'inputStates.title': 'Estados de input',
    'inputStates.email': 'E-mail',
    'inputStates.emailPlaceholder': 'voce@exemplo.com',
    'inputStates.password': 'Senha',
    'inputStates.readonly': 'Somente leitura',
    'inputStates.disabled': 'Desabilitado',
    'inputStates.invalid': 'Inválido',
    'inputStates.error': 'Informe um e-mail válido.',
    'btnVariants.title': 'Botões: formas e estados',
    'btnVariants.rounded': 'Arredondado',
    'btnVariants.sharp': 'Quadrado',
    'btnVariants.soft': 'Suave',
    'btnVariants.outline': 'Contorno',
    'btnVariants.large': 'Grande',
    'btnVariants.save': 'Salvar',
    'btnVariants.saving': 'Salvando…',
    'btnVariants.toggleDisabled': 'Alternar desabilitado',
    'btnVariants.inbox': 'Caixa de entrada',
    'btnVariants.notifications': 'Alertas',
    'btnVariants.ring': 'Clique para alternar a porcentagem externa',
    'toggles.title': 'Toggles',
    'toggles.notifications': 'Notificações',
    'toggles.offline': 'Modo offline',
    'toggles.disabled': 'Desabilitado',
    'progress.title': 'Progresso',
    'progress.aria': 'Progresso 68%',
    'progress.steps': 'Etapa 3 de 5',
    'progress.stepLabel': 'Etapa 3 de 5',
    'nav.title': 'Navegação e abas',
    'nav.breadcrumbAria': 'Trilha de navegação',
    'nav.home': 'Início',
    'nav.library': 'Biblioteca',
    'nav.extra': 'Extras',
    'tabs.overview': 'Visão',
    'tabs.activity': 'Atividade',
    'tabs.settings': 'Ajustes',
    'tabs.panelOne': 'Resumo do progresso recente.',
    'tabs.panelTwo': 'Últimas sessões e anotações.',
    'tabs.panelThree': 'Preferências locais do app.',
    'tabs.week': 'Semana',
    'tabs.month': 'Mês',
    'tabs.year': 'Ano',
    'tabs.weekBody': 'Média de 4 treinos por semana.',
    'tabs.monthBody': '14 sessões neste mês.',
    'tabs.yearBody': 'Resumo anual em andamento.',
    'controls.title': 'Sliders, cor e quantidade',
    'controls.volume': 'Volume',
    'controls.accent': 'Cor de destaque',
    'controls.accentColor': 'Cor de destaque',
    'controls.quantity': 'Quantidade',
    'controls.decrease': 'Diminuir',
    'controls.increase': 'Aumentar',
    'weather.title': 'Clima',
    'weather.aria': 'Clima em São Paulo',
    'weather.condition': 'Parcialmente nublado · São Paulo',
    'weather.wind': 'Vento',
    'weather.rain': 'Chuva',
    'weather.humidity': 'Umidade',
    'glass.title': 'Cards com efeito glass',
    'glass.c1.title': 'Camada translúcida',
    'glass.c1.body': 'Mesmo blur e borda suave da navbar.',
    'glass.c2.title': 'Conteúdo legível',
    'glass.c2.body': 'Fallback sólido para navegadores sem backdrop-filter.',
    'code.title': 'Bloco de código',
    'code.label': 'Exemplo',
    'copy.label': 'Copiar',
    'copy.copied': 'Copiado',
    'lazy.title': 'Lazy loading',
    'lazy.content': 'Conteúdo carregado sob demanda, sem rede.',
    'lazy.button': 'Simular carregamento',
    'infinite.title': 'Scroll infinito',
    'infinite.description': 'Role o quadro para carregar mais itens (simulado localmente).',
    'tooltips.title': 'Tooltips em 4 direções',
    'tooltips.description': 'Posicionamento com flip/clamp nas bordas da tela.',
    'tooltips.top': 'Tooltip acima',
    'tooltips.bottom': 'Tooltip abaixo',
    'tooltips.left': 'Tooltip à esquerda',
    'tooltips.right': 'Tooltip à direita',
    'geo.title': 'Geométricos',
    'geo.description': 'Cantos chanfrados, fita em setas e campo em polígono.',
    'geo.ribbonAria': 'Fita geométrica de exemplo',
    'geo.button': 'Ação geométrica',
    'geo.buttonAlt': 'Secundária',
    'geo.inputLabel': 'Entrada geométrica',
    'geo.placeholder': 'Digite algo…',
    'article.title': 'Artigo',
    'article.media': 'Capa',
    'article.topic': 'Tecnologia',
    'article.source': 'News Briefs',
    'article.ago': 'há 2 h',
    'article.read': '4 min de leitura',
    'article.headline': 'Temporal chega como Baseline 2026 e simplifica datas',
    'article.excerpt': 'Resumo curto e direto sobre a novidade, com fonte e tempo de leitura.',
    'article.brief': 'Resumo',
    'article.save': 'Salvar',
    'article.headline2': 'Firefox e Chromium aceleram suporte a CSS moderno',
    'article.proseHeading': 'Corpo do artigo',
    'article.proseBody': 'Texto de exemplo com tipografia confortável para leitura.',
    'article.proseQuote': 'Uma citação curta para destacar o ponto principal.',
    'motion.eyebrow': 'Movimento',
    'motion.title': 'Animação com propósito',
    'motion.replayPage': 'Repetir entrada',
    'motion.c1.title': 'Transições curtas',
    'motion.c1.body': 'Página, cartões e hover usam apenas transform e opacity. Tudo respeita prefers-reduced-motion.',
    'motion.c2.title': 'Pressão tátil',
    'motion.c2.body': 'Botões e itens do dock respondem ao toque com escala discreta e foco visível.',
    'motion.toastInfo': 'Toast informativo',
    'motion.toastDanger': 'Toast de erro',
    'motion.toastStack': 'Empilhar 3 toasts',
    'typography.title': 'Tipografia e tokens',
    'typography.sample': 'Aa — título e números',
    'typography.note': 'Uma família, hierarquia por peso e tamanho.',
    'typography.numbers': '1.234,56 kg · 57 min · RPE 8',
    'colors.title': 'Tokens de cor',
    'dock.aria': 'Atalhos da página',
    'dock.overview': 'Visão',
    'dock.components': 'Componentes',
    'dock.motion': 'Movimento',
    'dock.kit': 'Kit',
    'dock.kitToast': 'Este item demonstra uma aba inativa do dock.',
    'fab.newWorkout': 'Novo treino',
    'fab.newRoutine': 'Nova rotina',
    'fab.importFile': 'Importar arquivo',
    'fab.toast': 'Ação: {label}',
    'sidebar.heading': 'Navegação',
    'sidebar.overview': 'Visão geral',
    'sidebar.components': 'Componentes',
    'sidebar.motion': 'Movimento',
    'sidebar.complexLabel': 'Menus complexos',
    'sidebar.complexBody': 'Use sidebars para menus longos; o dock fica para 3–5 destinos principais.',
    'sidebar.theme': 'Manter tema Dracula',
    'dialog.title': 'Salvar alterações?',
    'dialog.body': 'Este é um diálogo nativo com backdrop, foco e fechamento por Esc.',
    'dialog.cancel': 'Cancelar',
    'dialog.confirm': 'Salvar',
    'dialog.close': 'Fechar diálogo',
    'dialog.toast': 'Alterações confirmadas.',
    'toast.success': 'Sessão registrada com sucesso.',
    'toast.info': 'Rascunho salvo localmente neste navegador.',
    'toast.danger': 'Não foi possível salvar o treino.',
    'otp.toast': 'Código completo: {value}',
    'calendar.toast': 'Data escolhida: {value}',
    'dropzone.toastOne': '1 arquivo selecionado.',
    'dropzone.toastMany': '{count} arquivos selecionados.',
    'sortable.toast': 'Nova ordem: {order}',
    'command.toast': 'Comando: {label}',
    'commands.group.actions': 'Ações',
    'commands.group.navigation': 'Navegação',
    'commands.group.system': 'Sistema',
    'commands.newWorkout.label': 'Novo treino',
    'commands.newWorkout.hint': 'Criar sessão',
    'commands.newRoutine.label': 'Nova rotina',
    'commands.newRoutine.hint': 'Montar sequência',
    'commands.progress.label': 'Ver progresso',
    'commands.progress.hint': 'Gráficos e calendário',
    'commands.history.label': 'Abrir histórico',
    'commands.history.hint': 'Sessões salvas',
    'commands.settings.label': 'Configurações',
    'commands.settings.hint': 'Preferências locais',
    'table.asc': 'ascendente',
    'table.desc': 'descendente',
    'table.toast': 'Tabela ordenada ({direction}).',
  },
  'en-US': {
    'page.title': 'wts-ui · playground',
    'page.description': 'wts-ui — playground for the vanilla UI kit and design tokens.',
    'locale.group': 'Idioma / Language',
    'theme.group': 'Theme',
    'theme.dracula': 'Dracula theme',
    'theme.dark': 'Dark theme',
    'theme.light': 'Light theme',
    'theme.ubuntu': 'Ubuntu dark theme',
    'top.commands': 'Commands',
    'top.commandsTip': 'Quick search — Ctrl+K',
    'top.menuTip': 'Open side menu',
    'hero.eyebrow': 'Playground · design tokens + vanilla web components',
    'hero.title': 'A small kit for local-first UI.',
    'hero.lead': 'No dependencies, no build and no inline styles. This playground shows every component in action — built for Firefox, mobile, offline PWAs and strict CSP.',
    'hero.toast': 'Show toast',
    'hero.dialog': 'Open dialog',
    'hero.palette': 'Command palette',
    'stats.sessions': 'Sessions',
    'stats.sessionsSuffix': ' sessions',
    'stats.volume': 'Volume',
    'stats.update': 'Update numbers',
    'components.eyebrow': 'Library',
    'components.title': 'Components',
    'components.badge': 'zero runtime deps',
    'fields.title': 'Forms and buttons',
    'fields.searchLabel': 'Search exercise',
    'fields.searchPlaceholder': 'Bench press, pull-up…',
    'fields.save': 'Save',
    'fields.cancel': 'Cancel',
    'fields.delete': 'Delete',
    'fields.addTip': 'Add',
    'autocomplete.title': 'Autocomplete / Combobox',
    'autocomplete.description': 'Default: free text with suggestions. Check “Strict selection” to require an item from the list.',
    'autocomplete.exerciseLabel': 'Exercise',
    'autocomplete.strict': 'Strict selection (combobox)',
    'autocomplete.hint': 'Type to filter, use ↑ ↓ and Enter.',
    'autocomplete.toast': 'Exercise: {label}',
    'autocomplete.invalid': 'Choose an exercise from the list.',
    'autocomplete.itemEsteira': 'Treadmill',
    'badges.strength': 'Strength',
    'badges.cardio': 'Cardio',
    'badges.warmup': 'Warm-up',
    'badges.active': 'Active',
    'badges.attention': 'Attention',
    'fields2.title': 'Fields and states',
    'fields2.muscle': 'Muscle group',
    'fields2.muscleChest': 'Chest',
    'fields2.muscleBack': 'Back',
    'fields2.muscleLegs': 'Legs',
    'fields2.notes': 'Notes',
    'fields2.notesPlaceholder': 'How did the workout go?',
    'fields2.active': 'Active',
    'fields2.optionA': 'Option A',
    'fields2.optionB': 'Option B',
    'fields2.disabled': 'Disabled',
    'fields2.saving': 'Saving…',
    'fields2.tooltip': 'Tooltip with hover and focus',
    'otp.title': 'OTP',
    'otp.description': 'Type or paste a 6-digit code.',
    'calendar.title': 'Calendar',
    'calendar.selected': 'Selected',
    'dropzone.title': 'Upload',
    'sortable.title': 'Sortable list',
    'sortable.description': 'Drag by the handle or use ↑ / ↓ with focus on the handle.',
    'sortable.itemSupino': 'Dumbbell bench press',
    'sortable.itemRemada': 'Bent-over row',
    'sortable.itemAgachamento': 'Barbell squat',
    'sortable.item.supino': 'Dumbbell bench press',
    'sortable.item.remada': 'Bent-over row',
    'sortable.item.agachamento': 'Barbell squat',
    'muscles.chest': 'Chest',
    'muscles.back': 'Back',
    'muscles.legs': 'Legs',
    'chart.title': 'Animated chart',
    'chart.aria': 'Example bar chart with an RPE line',
    'chart.replay': 'Replay chart',
    'chart.caption': 'Duration and RPE across the last 6 sessions',
    'table.title': 'Sortable table',
    'table.exercise': 'Exercise',
    'table.load': 'Load (kg)',
    'table.sets': 'Sets',
    'table.exSupino': 'Bench press',
    'table.exAgachamento': 'Barbell squat',
    'table.exRemada': 'Bent-over row',
    'empty.title': 'Empty state',
    'empty.badge': 'Empty',
    'empty.heading': 'No workouts yet',
    'empty.body': 'Start by logging your first session or import history.',
    'empty.action': 'Get started',
    'empty.toast': 'Empty state action triggered.',
    'usage.title': 'How to use',
    'usage.notePrefix': 'Or import functions:',
    'carousel.title': 'Carousel',
    'carousel.s1.title': 'Native scroll-snap',
    'carousel.s1.body': 'Touch gestures, keyboard and buttons work without an external library.',
    'carousel.s2.title': 'Indicators',
    'carousel.s2.body': 'Dots stay in sync with the nearest slide.',
    'carousel.s3.title': 'Mobile first',
    'carousel.s3.body': 'Arrows hide on phones and swipe stays natural.',
    'carousel.s4.title': 'Temporal in the calendar',
    'carousel.s4.body': 'Time-zone-free dates without the classic Date bugs.',
    'carousel.s5.title': 'Theme through tokens',
    'carousel.s5.body': 'Dracula by default, overridden with CSS variables.',
    'carousel.s6.title': 'Single-line build',
    'carousel.s6.body': 'CSS and JS minified into one file each, with no dependencies.',
    'extra.eyebrow': 'Extras',
    'extra.title': 'More components',
    'extra.badge': 'full states',
    'inputStates.title': 'Input states',
    'inputStates.email': 'Email',
    'inputStates.emailPlaceholder': 'you@example.com',
    'inputStates.password': 'Password',
    'inputStates.readonly': 'Read only',
    'inputStates.disabled': 'Disabled',
    'inputStates.invalid': 'Invalid',
    'inputStates.error': 'Enter a valid email.',
    'btnVariants.title': 'Buttons: shapes and states',
    'btnVariants.rounded': 'Rounded',
    'btnVariants.sharp': 'Sharp',
    'btnVariants.soft': 'Soft',
    'btnVariants.outline': 'Outline',
    'btnVariants.large': 'Large',
    'btnVariants.save': 'Save',
    'btnVariants.saving': 'Saving…',
    'btnVariants.toggleDisabled': 'Toggle disabled',
    'btnVariants.inbox': 'Inbox',
    'btnVariants.notifications': 'Alerts',
    'btnVariants.ring': 'Click to cycle the outside percentage',
    'toggles.title': 'Toggles',
    'toggles.notifications': 'Notifications',
    'toggles.offline': 'Offline mode',
    'toggles.disabled': 'Disabled',
    'progress.title': 'Progress',
    'progress.aria': 'Progress 68%',
    'progress.steps': 'Step 3 of 5',
    'progress.stepLabel': 'Step 3 of 5',
    'nav.title': 'Navigation and tabs',
    'nav.breadcrumbAria': 'Breadcrumb',
    'nav.home': 'Home',
    'nav.library': 'Library',
    'nav.extra': 'Extras',
    'tabs.overview': 'Overview',
    'tabs.activity': 'Activity',
    'tabs.settings': 'Settings',
    'tabs.panelOne': 'Recent progress summary.',
    'tabs.panelTwo': 'Latest sessions and notes.',
    'tabs.panelThree': 'Local app preferences.',
    'tabs.week': 'Week',
    'tabs.month': 'Month',
    'tabs.year': 'Year',
    'tabs.weekBody': 'Average of 4 workouts per week.',
    'tabs.monthBody': '14 sessions this month.',
    'tabs.yearBody': 'Annual summary in progress.',
    'controls.title': 'Sliders, color and quantity',
    'controls.volume': 'Volume',
    'controls.accent': 'Accent color',
    'controls.accentColor': 'Accent color',
    'controls.quantity': 'Quantity',
    'controls.decrease': 'Decrease',
    'controls.increase': 'Increase',
    'weather.title': 'Weather',
    'weather.aria': 'Weather in São Paulo',
    'weather.condition': 'Partly cloudy · São Paulo',
    'weather.wind': 'Wind',
    'weather.rain': 'Rain',
    'weather.humidity': 'Humidity',
    'glass.title': 'Glass cards',
    'glass.c1.title': 'Translucent layer',
    'glass.c1.body': 'Same blur and soft border as the navbar.',
    'glass.c2.title': 'Readable content',
    'glass.c2.body': 'Solid fallback for browsers without backdrop-filter.',
    'code.title': 'Code block',
    'code.label': 'Example',
    'copy.label': 'Copy',
    'copy.copied': 'Copied',
    'lazy.title': 'Lazy loading',
    'lazy.content': 'Content loaded on demand, without network.',
    'lazy.button': 'Simulate loading',
    'infinite.title': 'Infinite scroll',
    'infinite.description': 'Scroll the frame to load more items (simulated locally).',
    'tooltips.title': 'Tooltips in 4 directions',
    'tooltips.description': 'Positioning with flip/clamp at viewport edges.',
    'tooltips.top': 'Tooltip above',
    'tooltips.bottom': 'Tooltip below',
    'tooltips.left': 'Tooltip to the left',
    'tooltips.right': 'Tooltip to the right',
    'geo.title': 'Geometric',
    'geo.description': 'Chamfered corners, arrow ribbon and a polygon field.',
    'geo.ribbonAria': 'Sample geometric ribbon',
    'geo.button': 'Geometric action',
    'geo.buttonAlt': 'Secondary',
    'geo.inputLabel': 'Geometric input',
    'geo.placeholder': 'Type something…',
    'article.title': 'Article',
    'article.media': 'Cover',
    'article.topic': 'Technology',
    'article.source': 'News Briefs',
    'article.ago': '2 h ago',
    'article.read': '4 min read',
    'article.headline': 'Temporal becomes Baseline 2026 and simplifies dates',
    'article.excerpt': 'Short, direct summary of the update, with source and reading time.',
    'article.brief': 'Brief',
    'article.save': 'Save',
    'article.headline2': 'Firefox and Chromium speed up modern CSS support',
    'article.proseHeading': 'Article body',
    'article.proseBody': 'Sample text with comfortable reading typography.',
    'article.proseQuote': 'A short quote to highlight the main point.',
    'motion.eyebrow': 'Motion',
    'motion.title': 'Motion with purpose',
    'motion.replayPage': 'Replay entrance',
    'motion.c1.title': 'Short transitions',
    'motion.c1.body': 'Page, cards and hover use only transform and opacity. Everything respects prefers-reduced-motion.',
    'motion.c2.title': 'Tactile press',
    'motion.c2.body': 'Buttons and dock items respond to touch with a subtle scale and visible focus.',
    'motion.toastInfo': 'Info toast',
    'motion.toastDanger': 'Error toast',
    'motion.toastStack': 'Stack 3 toasts',
    'typography.title': 'Typography and tokens',
    'typography.sample': 'Aa — headings and numbers',
    'typography.note': 'One family, hierarchy by weight and size.',
    'typography.numbers': '1,234.56 kg · 57 min · RPE 8',
    'colors.title': 'Color tokens',
    'dock.aria': 'Page shortcuts',
    'dock.overview': 'Overview',
    'dock.components': 'Components',
    'dock.motion': 'Motion',
    'dock.kit': 'Kit',
    'dock.kitToast': 'This item demos an inactive dock tab.',
    'fab.newWorkout': 'New workout',
    'fab.newRoutine': 'New routine',
    'fab.importFile': 'Import file',
    'fab.toast': 'Action: {label}',
    'sidebar.heading': 'Navigation',
    'sidebar.overview': 'Overview',
    'sidebar.components': 'Components',
    'sidebar.motion': 'Motion',
    'sidebar.complexLabel': 'Complex menus',
    'sidebar.complexBody': 'Use sidebars for long menus; keep the dock for 3–5 primary destinations.',
    'sidebar.theme': 'Keep Dracula theme',
    'dialog.title': 'Save changes?',
    'dialog.body': 'This is a native dialog with backdrop, focus handling and Esc to close.',
    'dialog.cancel': 'Cancel',
    'dialog.confirm': 'Save',
    'dialog.close': 'Close dialog',
    'dialog.toast': 'Changes saved.',
    'toast.success': 'Workout saved successfully.',
    'toast.info': 'Draft saved locally in this browser.',
    'toast.danger': 'Could not save the workout.',
    'otp.toast': 'Code complete: {value}',
    'calendar.toast': 'Date selected: {value}',
    'dropzone.toastOne': '1 file selected.',
    'dropzone.toastMany': '{count} files selected.',
    'sortable.toast': 'New order: {order}',
    'command.toast': 'Command: {label}',
    'commands.group.actions': 'Actions',
    'commands.group.navigation': 'Navigation',
    'commands.group.system': 'System',
    'commands.newWorkout.label': 'New workout',
    'commands.newWorkout.hint': 'Create session',
    'commands.newRoutine.label': 'New routine',
    'commands.newRoutine.hint': 'Build sequence',
    'commands.progress.label': 'View progress',
    'commands.progress.hint': 'Charts and calendar',
    'commands.history.label': 'Open history',
    'commands.history.hint': 'Saved sessions',
    'commands.settings.label': 'Settings',
    'commands.settings.hint': 'Local preferences',
    'table.asc': 'ascending',
    'table.desc': 'descending',
    'table.toast': 'Table sorted ({direction}).',
  },
};

let currentLocale = 'pt-BR';
let numbersAlt = false;

function t(key, vars = {}) {
  const dict = DEMO_I18N[currentLocale] ?? DEMO_I18N['pt-BR'];
  const template = dict[key] ?? DEMO_I18N['pt-BR'][key] ?? key;
  return String(template).replace(/\{(\w+)\}/g, (_, name) =>
    vars[name] === undefined ? `{${name}}` : String(vars[name])
  );
}

function formatDate(iso) {
  const date = parseIsoDate(iso);
  if (!date) return iso;
  try {
    return date.toLocaleString(currentLocale, { dateStyle: 'long' });
  } catch {
    return iso;
  }
}

const calendar = document.querySelector('#demo-calendar');
const calendarValue = document.querySelector('#calendar-value');

function updateCalendarLabel() {
  if (calendarValue && calendar) {
    calendarValue.textContent = formatDate(calendar.value || '2026-12-24');
  }
}

const autocomplete = document.querySelector('#demo-autocomplete');
const demoSelect = document.querySelector('#demo-select');

function muscleItems() {
  return [
    { value: 'chest', label: t('fields2.muscleChest') },
    { value: 'back', label: t('fields2.muscleBack') },
    { value: 'legs', label: t('fields2.muscleLegs') },
  ];
}

function autocompleteItems() {
  return [
    { value: 'supino', label: t('sortable.item.supino'), hint: t('muscles.chest') },
    { value: 'remada', label: t('sortable.item.remada'), hint: t('muscles.back') },
    { value: 'agachamento', label: t('sortable.item.agachamento'), hint: t('muscles.legs') },
    { value: 'esteira', label: t('autocomplete.itemEsteira'), hint: t('badges.cardio') },
  ];
}

function commandItems() {
  const entries = [
    ['new-workout', 'newWorkout', 'actions'],
    ['new-routine', 'newRoutine', 'actions'],
    ['progress', 'progress', 'navigation'],
    ['history', 'history', 'navigation'],
    ['settings', 'settings', 'system'],
  ];
  return entries.map(([value, key, group]) => ({
    value,
    label: t(`commands.${key}.label`),
    hint: t(`commands.${key}.hint`),
    group: t(`commands.group.${group}`),
  }));
}

function applyLocale(locale, options = {}) {
  const normalized = normalizeLocale(locale) ?? 'pt-BR';
  currentLocale = normalized;
  const dict = DEMO_I18N[normalized] ?? DEMO_I18N['pt-BR'];

  for (const el of document.querySelectorAll('[data-i18n]')) {
    const key = el.getAttribute('data-i18n');
    if (key && dict[key] !== undefined) el.textContent = dict[key];
  }

  for (const el of document.querySelectorAll('*')) {
    for (const attr of [...el.attributes]) {
      if (!attr.name.startsWith('data-i18n-')) continue;
      const key = attr.value;
      if (!key || dict[key] === undefined) continue;
      const target = attr.name.slice('data-i18n-'.length);
      el.setAttribute(target, dict[key]);
    }
  }

  document.title = dict['page.title'] ?? document.title;
  const meta = document.querySelector('meta[name="description"]');
  if (meta && dict['page.description']) meta.setAttribute('content', dict['page.description']);

  for (const btn of document.querySelectorAll('[data-set-locale]')) {
    btn.setAttribute(
      'aria-pressed',
      btn.getAttribute('data-set-locale') === normalized ? 'true' : 'false'
    );
  }

  updateCalendarLabel();
  if (palette) palette.items = commandItems();
  if (autocomplete) autocomplete.items = autocompleteItems();
  if (demoSelect) demoSelect.items = muscleItems();
  setWtsLocale(normalized);
  if (options.persist) {
    try {
      localStorage.setItem(STORAGE_KEY, normalized);
    } catch {
      // Storage may be unavailable in file:// or private mode.
    }
  }
}

/* ---------- Component wiring ---------- */
document.querySelector('#demo-toast')?.addEventListener('click', () => {
  toast(t('toast.success'), { type: 'success' });
});
document.querySelector('#demo-toast-info')?.addEventListener('click', () => {
  toast(t('toast.info'), { type: 'info' });
});
document.querySelector('#demo-toast-danger')?.addEventListener('click', () => {
  toast(t('toast.danger'), { type: 'danger' });
});
document.querySelector('#demo-toast-stack')?.addEventListener('click', () => {
  const items = [
    [t('toast.info'), 'info'],
    [t('toast.success'), 'success'],
    [t('toast.danger'), 'danger'],
  ];
  items.forEach(([message, type], index) => {
    setTimeout(() => toast(message, { type, duration: 6000 }), index * 140);
  });
});
document.querySelector('#demo-empty-action')?.addEventListener('click', () => {
  toast(t('empty.toast'), { type: 'info' });
});
document.querySelector('#demo-dialog-confirm')?.addEventListener('click', (event) => {
  toast(t('dialog.toast'), { type: 'success' });
  const dialog = event.currentTarget.closest('dialog');
  if (dialog) closeDialog(dialog);
});

const sessions = document.querySelector('#stat-sessions');
const volume = document.querySelector('#stat-volume');
document.querySelector('#animate-numbers')?.addEventListener('click', () => {
  numbersAlt = !numbersAlt;
  if (sessions) sessions.value = numbersAlt ? 1302 : 1287;
  if (volume) volume.value = numbersAlt ? 54820 : 50317;
});

document.querySelector('#demo-otp')?.addEventListener('wts-complete', (event) => {
  toast(t('otp.toast', { value: event.detail.value }), { type: 'success' });
});

calendar?.addEventListener('wts-date-select', (event) => {
  updateCalendarLabel();
  toast(t('calendar.toast', { value: event.detail.value }), { type: 'info' });
});

document.querySelector('#demo-dropzone')?.addEventListener('wts-files', (event) => {
  const count = event.detail.files.length;
  const key = count === 1 ? 'dropzone.toastOne' : 'dropzone.toastMany';
  toast(t(key, { count }), { type: 'info' });
});

document.querySelector('#demo-sortable')?.addEventListener('wts-reorder', (event) => {
  const order = event.detail.ids.map((id) => t(`sortable.item.${id}`)).join(' → ');
  toast(t('sortable.toast', { order }), { type: 'info' });
});

const chart = document.querySelector('#demo-chart');
prepareChart(chart);
document.querySelector('#replay-chart')?.addEventListener('click', () => replayChart(chart));

const hero = document.querySelector('.demo-hero');
document.querySelector('#replay-page')?.addEventListener('click', () => {
  if (!hero) return;
  hero.classList.remove('wts-page-enter');
  void hero.getBoundingClientRect();
  hero.classList.add('wts-page-enter');
});

/* ---------- Autocomplete / strict combobox ---------- */
const autocompleteStrict = document.querySelector('#demo-autocomplete-strict');
if (autocomplete) {
  autocomplete.items = autocompleteItems();
  autocomplete.addEventListener('wts-select', (event) => {
    toast(t('autocomplete.toast', { label: event.detail.label }), { type: 'success' });
  });
  autocomplete.addEventListener('wts-invalid', () => {
    toast(t('autocomplete.invalid'), { type: 'danger' });
  });
  autocompleteStrict?.addEventListener('change', () => {
    if (autocompleteStrict.checked) autocomplete.setAttribute('strict', '');
    else autocomplete.removeAttribute('strict');
  });
}

/* ---------- Command palette ---------- */
const palette = document.querySelector('#demo-palette');
if (palette) {
  palette.items = commandItems();
  palette.addEventListener('wts-command', (event) => {
    toast(t('command.toast', { label: event.detail.label }), { type: 'success' });
  });
  document.querySelector('#open-command')?.addEventListener('click', () => palette.open());
  document.querySelector('#open-palette-btn')?.addEventListener('click', () => palette.open());
}

/* ---------- Dock, FAB, table ---------- */
const dockItems = [...document.querySelectorAll('.wts-dock-item')];
for (const item of dockItems) {
  item.addEventListener('click', (event) => {
    if (item.hasAttribute('data-dock-demo')) {
      event.preventDefault();
      toast(t('dock.kitToast'), { type: 'info' });
      return;
    }
    for (const other of dockItems) other.removeAttribute('aria-current');
    item.setAttribute('aria-current', 'page');
  });
}

const fab = document.querySelector('wts-fab');
fab?.addEventListener('click', (event) => {
  const action = event.target instanceof Element ? event.target.closest('.wts-fab-action') : null;
  if (!action) return;
  toast(t('fab.toast', { label: action.dataset.label ?? '' }), { type: 'info' });
  fab.close();
});

document.querySelector('#demo-table')?.addEventListener('wts-sort', (event) => {
  const direction = event.detail.direction === 'ascending' ? t('table.asc') : t('table.desc');
  toast(t('table.toast', { direction }), { type: 'info' });
});

/* ---------- Button states + ring progress button ---------- */
const saveStateBtn = document.querySelector('#demo-save-state');
let saveTimer = null;
saveStateBtn?.addEventListener('click', () => {
  if (saveStateBtn.disabled) return;
  saveStateBtn.setAttribute('aria-busy', 'true');
  saveStateBtn.disabled = true;
  saveStateBtn.textContent = t('btnVariants.saving');
  saveTimer = setTimeout(() => {
    saveTimer = null;
    saveStateBtn.removeAttribute('aria-busy');
    saveStateBtn.disabled = false;
    saveStateBtn.textContent = t('btnVariants.save');
  }, 1400);
});

const disableToggle = document.querySelector('#demo-disable-toggle');
disableToggle?.addEventListener('click', () => {
  if (!saveStateBtn || saveStateBtn.hasAttribute('aria-busy')) return;
  const next = !saveStateBtn.disabled;
  saveStateBtn.disabled = next;
  disableToggle.setAttribute('aria-pressed', next ? 'true' : 'false');
});

const ringBtn = document.querySelector('#demo-ring-btn');
const ringValue = document.querySelector('#demo-ring-value');
const ringLabel = document.querySelector('#demo-ring-label');
const ringSteps = [35, 68, 92, 100];
let ringIndex = 0;
function renderRing() {
  const value = ringSteps[ringIndex];
  if (ringLabel) ringLabel.textContent = `${value}%`;
  if (ringValue) ringValue.style.setProperty('--wts-ring-progress', String(value));
  if (ringBtn) ringBtn.setAttribute('aria-label', `${value}%`);
}
ringBtn?.addEventListener('click', () => {
  ringIndex = (ringIndex + 1) % ringSteps.length;
  renderRing();
});
renderRing();

/* ---------- Lazy loading demo ---------- */
const lazyBtn = document.querySelector('#demo-lazy-btn');
const lazySkeleton = document.querySelector('#demo-lazy-skeleton');
const lazyContent = document.querySelector('#demo-lazy-content');
let lazyTimer = null;
lazyBtn?.addEventListener('click', () => {
  if (lazyBtn.disabled) return;
  lazyBtn.disabled = true;
  lazyBtn.setAttribute('aria-busy', 'true');
  if (lazySkeleton) lazySkeleton.hidden = false;
  if (lazyContent) lazyContent.hidden = true;
  lazyTimer = setTimeout(() => {
    lazyTimer = null;
    if (lazySkeleton) lazySkeleton.hidden = true;
    if (lazyContent) lazyContent.hidden = false;
    lazyBtn.removeAttribute('aria-busy');
    lazyBtn.disabled = false;
  }, 1100);
});

/* ---------- Infinite scroll demo ---------- */
const infinite = document.querySelector('#demo-infinite');
if (infinite) {
  let itemCount = 3;
  let loadingMore = false;
  infinite.addEventListener('wts-load-more', () => {
    if (loadingMore || infinite.hasAttribute('complete')) return;
    loadingMore = true;
    infinite.setLoading(true);
    setTimeout(() => {
      for (let index = 0; index < 3; index += 1) {
        itemCount += 1;
        const item = document.createElement('div');
        item.className = 'demo-infinite-item';
        item.textContent = `Item ${itemCount}`;
        infinite.addItems(item);
      }
      loadingMore = false;
      if (itemCount >= 9) infinite.setComplete(true);
      infinite.setLoading(false);
    }, 450);
  });
  requestAnimationFrame(() => infinite.refresh());
}

/* ---------- Locale + theme boot ---------- */
for (const button of document.querySelectorAll('[data-set-locale]')) {
  button.addEventListener('click', () => {
    applyLocale(button.getAttribute('data-set-locale'), { persist: true });
  });
}

const THEME_STORAGE_KEY = 'wts-ui.playground.theme';
const THEME_COLORS = {
  dracula: '#bd93f9',
  dark: '#60a5fa',
  light: '#f5f6fa',
  ubuntu: '#e95420',
};

function applyTheme(theme, options = {}) {
  const applied = setWtsTheme(theme);
  for (const button of document.querySelectorAll('[data-set-theme]')) {
    button.setAttribute(
      'aria-pressed',
      button.getAttribute('data-set-theme') === applied ? 'true' : 'false'
    );
  }
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', THEME_COLORS[applied] ?? THEME_COLORS.dracula);
  if (options.persist) {
    try {
      localStorage.setItem(THEME_STORAGE_KEY, applied);
    } catch {
      // Storage unavailable.
    }
  }
}

for (const button of document.querySelectorAll('[data-set-theme]')) {
  button.addEventListener('click', () => {
    applyTheme(button.getAttribute('data-set-theme'), { persist: true });
  });
}

let savedLocale = null;
let savedTheme = null;
try {
  savedLocale = localStorage.getItem(STORAGE_KEY);
  savedTheme = localStorage.getItem(THEME_STORAGE_KEY);
} catch {
  // Ignore storage access failures.
}
const params = new URLSearchParams(window.location.search);
const queryLocale = normalizeLocale(params.get('lang'));
const queryTheme = normalizeTheme(params.get('theme'));
applyTheme(queryTheme ?? normalizeTheme(savedTheme) ?? 'dracula');
applyLocale(
  queryLocale ??
    normalizeLocale(savedLocale) ??
    normalizeLocale(document.documentElement.lang) ??
    'pt-BR'
);
