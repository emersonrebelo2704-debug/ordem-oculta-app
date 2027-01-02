/**
 * ORDEM OCULTA | PROTOCOLO DA RESPOSTA IMEDIATA
 * Motor da Aplicação: Oráculo Multimodal por Fase & Grimório dos 4 Guias
 */

document.addEventListener('DOMContentLoaded', () => {
    // Estado da Aplicação
    const state = {
        activeTab: 'tab-scanner',
        selectedPhase: 'auto', // 'auto' | 'invasao' | 'conducao' | 'extracao' | 'fechamento'
        selectedSubmode: 'story', // 'story' | 'chat'
        selectedFile: null,
        selectedBase64: null,
        oraculoText: '',
        isGuestPreview: false,
        lastOptions: [],
        isScanning: false,
        scanCount: 0,
        activeGuide: '1'
    };

    // Explicações Dinâmicas por Submodo & Fase
    const submodeExplanations = {
        story: {
            auto: "<strong>Leitura de Story / Foto:</strong> O Mestre examina a foto ou story e determina se o melhor é uma abordagem inicial, reacender a atração ou avançar.",
            invasao: "<strong>Leitura de Story / Foto:</strong> O Mestre varre o cenário da foto (comida, taça, roupas, fundo) para criar uma observação elegante e espontânea que foge dos elogios comuns.",
            conducao: "<strong>Leitura de Story:</strong> O Mestre analisa uma foto postada no meio da conversa para reacender a atração com um comentário provocante.",
            extracao: "<strong>Leitura de Story:</strong> O Mestre usa a imagem como pretexto natural para levar a conversa do Instagram para o WhatsApp.",
            fechamento: "<strong>Leitura de Story:</strong> O Mestre usa o restaurante, bebida ou evento do story dela como gancho exato para fazer o convite a dois."
        },
        chat: {
            auto: "<strong>Leitura da Conversa / Chat:</strong> O Mestre lê a conversa, avalia quem mandou a última mensagem, se houve silêncio e diagnostica o momento exato.",
            invasao: "<strong>Leitura da Conversa / Retomada:</strong> O Mestre lê a conversa anterior e gera uma mensagem de abertura magnética sem demonstrar carência.",
            conducao: "<strong>Leitura da Conversa:</strong> O Mestre analisa o tom e tamanho da última mensagem dela para calibrar o ritmo e devolver uma resposta com tensão magnética.",
            extracao: "<strong>Leitura da Conversa:</strong> O Mestre identifica o ápice do diálogo para criar a ponte orgânica para o WhatsApp no momento perfeito.",
            fechamento: "<strong>Leitura da Conversa:</strong> O Mestre analisa a receptividade do chat e formula o convite fechado (dia, local e hora) eliminando desculpas."
        }
    };

    // Dados das 4 Fases para o Oráculo
    const phaseDefinitions = {
        auto: {
            badge: "LEITURA DO MESTRE",
            title: "Modo Inteligente: Auto-Diagnóstico de Fase",
            desc: "O olhar clínico do Mestre avalia todo o contexto visual e textual do print para diagnosticar em qual fase vocês estão (Abordagem, Condução, Transição ou Convite) e entregar a resposta exata.",
            intel: { phase: "Auto-Diagnóstico", termometro: "Calculando...", gancho: "Leitura do Mestre" },
            responses: {
                opt1: '"Aguardando o print para decodificar a fase exata..."',
                opt2: '"Envie uma foto ou print de conversa para o Oráculo diagnosticar."',
                opt3: '"As respostas serão calibradas de acordo com a fase identificada."'
            },
            advice: {
                opt1: "O Oráculo lerá o print para extrair o gancho real.",
                opt2: "A quebra de padrão será formulada de acordo com o nível de resposta dela.",
                opt3: "O timing e o próximo passo serão instruídos de acordo com o print."
            },
            opt3Badge: "Auto-Calibrada"
        },
        invasao: {
            badge: "FASE I",
            title: "A Abordagem Magnética: Quebrar o Gelo nos Stories & DMs",
            desc: "O Mestre identifica detalhes sutis no cenário do print para criar uma abertura inteligente, charmosa e impossível de ser ignorada.",
            intel: { phase: "Fase I: A Abordagem Magnética", termometro: "Abertura Inicial", gancho: "Cenário & Detalhe de Fundo" },
            responses: {
                opt1: '"Você tem exatamente a cara de quem finge costume com viagens assim, mas se perde na primeira esquina."',
                opt2: '"Três detalhes me chamaram atenção no fundo desse story, mas o segundo com certeza você achou que ninguém ia notar."',
                opt3: '"O fotógrafo merece aumento pelo ângulo, mas o reflexo na taça entregou o verdadeiro contexto dessa foto."'
            },
            advice: {
                opt1: "<strong>Quando usar:</strong> Perfeita se ela estiver bancando a inacessível. O humor desconcertante obriga ela a se justificar rindo, sem você parecer emocionado.",
                opt2: "<strong>Quando usar:</strong> Excelente para se destacar dos homens comuns que só elogiam a beleza. Cria curiosidade imediata e ela vai perguntar qual é o detalhe.",
                opt3: "<strong>Quando usar:</strong> Use se houver contexto visual de restaurante/festa. Desarma a pose mostrando que você é observador e confiante."
            },
            opt3Badge: "Avanço Seguro"
        },
        conducao: {
            badge: "FASE II",
            title: "A Condução & Tensão: Ritmo Magnético e Atração",
            desc: "O Mestre avalia a velocidade de resposta dela e o tamanho das mensagens para ditar o ritmo exato, evitar a zona de amizade e criar antecipação.",
            intel: { phase: "Fase II: A Condução & Tensão", termometro: "Curiosidade Média", gancho: "Desafio & Qualificação" },
            responses: {
                opt1: '"Se você for metade do tempo tão imprevisível pessoalmente quanto é por mensagem, nossa conversa vai ser um perigo."',
                opt2: '"Geralmente quem demora para responder ou está fingindo desinteresse ou não aguenta 10 minutos de conversa afiada. Qual das duas é você?"',
                opt3: '"Acho fascinante como você consegue sustentar uma pose de durona com cara de quem pede sobremesa antes do almoço."'
            },
            advice: {
                opt1: "<strong>Quando usar:</strong> Quando a conversa estiver morna. Insinua atração e perigo com classe, deixando ela pensando em você.",
                opt2: "<strong>Quando usar:</strong> Se ela começou a demorar para responder ou mandou texto curto. Desafia o ego dela com elegância e sem desespero.",
                opt3: "<strong>Quando usar:</strong> Excelente contraste entre humor e tensão. Mostra que você enxerga através das defesas dela."
            },
            opt3Badge: "Tensão Ativa"
        },
        extracao: {
            badge: "FASE III",
            title: "A Transição pro WhatsApp: A Ponte Natural",
            desc: "Identifica o pico emocional da conversa no Instagram para transicionar para o número pessoal dela de forma fluida e natural.",
            intel: { phase: "Fase III: A Transição pro WhatsApp", termometro: "Interesse Elevado", gancho: "Transição Situacional" },
            responses: {
                opt1: '"Eu quase nunca abro a DM daqui durante a semana. Me manda um oi no WhatsApp que te conto o desfecho dessa história: (DDD) 9XXXX-XXXX."',
                opt2: '"O Instagram vai cortar o áudio desse caso. Me passa seu número que te mando por lá antes que eu entre em reunião."',
                opt3: '"Só troco ideia no WhatsApp com quem parece que vai sustentar uma conversa interessante pessoalmente. Você passou no teste preliminar."'
            },
            advice: {
                opt1: "<strong>Quando usar:</strong> No auge de um assunto curioso. Você entrega seu número e inverte o papel: agora é ela quem vai atrás de você.",
                opt2: "<strong>Quando usar:</strong> O pretexto funcional perfeito. Áudios geram muito mais conexão e intimidade que texto na DM.",
                opt3: "<strong>Quando usar:</strong> Se ela estiver muito investida na conversa. A qualificação sutil faz ela se sentir escolhida, aumentando o seu valor."
            },
            opt3Badge: "Ponte WhatsApp"
        },
        fechamento: {
            badge: "FASE IV",
            title: "O Convite a Dois: O Encontro Irrecusável",
            desc: "Prepara o terreno e formula o convite definitivo para sair a dois (barzinho, drinks, jantar), eliminando desculpas de 'vou ver na agenda'.",
            intel: { phase: "Fase IV: O Convite a Dois", termometro: "Pronta pro Encontro", gancho: "Convite a Dois" },
            responses: {
                opt1: '"Quinta-feira eu vou tomar um drink em um lugar que você provavelmente nunca foi. Às 20h30 eu passo pra te buscar ou você prefere ir direto?"',
                opt2: '"Depois de você defender aquele assunto com tanta convicção, você me deve uma avaliação gastronômica. Sábado às 20h você é minha convidada."',
                opt3: '"Sem problemas, eu também só saio com quem tem certeza da companhia. Se você conseguir vaga nessa sua agenda concorrida, me avisa até quarta."'
            },
            advice: {
                opt1: "<strong>Quando usar:</strong> O convite assertivo definitivo. Dita dia, horário e clima com escolha direcionada (buscar ou ir direto), sem dar margem para enrolação.",
                opt2: "<strong>Quando usar:</strong> Quando vocês brincaram sobre comida ou gostos. Usa a própria coerência dela como justificativa elegante para o encontro.",
                opt3: "<strong>Quando usar:</strong> Retirada elegante se ela der desculpa de 'vou ver na agenda'. Mostra desapego de alto valor e faz ela reconsiderar na hora."
            },
            opt3Badge: "Convite Cravado"
        }
    };

    // Conteúdo dos 4 Guias para o Grimório
    const grimorioGuides = {
        '1': {
            title: "Guia I: A Abordagem Magnética (Abertura de Stories)",
            rule: "Regra do Alto Valor: Nunca elogie apenas a beleza física logo na primeira mensagem.",
            desc: "Mulheres atraentes recebem dezenas de mensagens por dia dizendo 'linda', 'maravilhosa' e emojis de fogo. O cérebro dela ignora no piloto automático. A abordagem magnética funciona observando o contexto ao redor dela, nunca a pose.",
            error: "Mandar 'Oi tudo bem?', reagir com foguinho ou comentar 'Nossa que linda'. Ela visualiza e nunca responde.",
            secret: "Aponte algo curioso, engraçado ou específico no ambiente da foto (um detalhe de fundo, a bebida, o lugar). Isso desperta uma resposta imediata de curiosidade ou risada.",
            script: '"Você tem cara de quem pediu esse drink só pela cor do copo e não deu 2 goles."'
        },
        '2': {
            title: "Guia II: A Condução & Tensão (O Ritmo Magnético)",
            rule: "Regra do Espelhamento Invertido: Quem responde rápido demais parece ansioso; quem demora dias perde o timing.",
            desc: "O desejo não nasce enquanto você conversa — ele nasce no intervalo entre uma mensagem e outra. Controlar o tempo e a densidade das respostas faz você ocupar a mente dela.",
            error: "Mandar parágrafos gigantes para respostas curtas dela. Isso entrega toda a sua atenção de graça.",
            secret: "Responda sempre com 70% do tamanho da mensagem dela e adicione uma pitada de desafio leve para ela investir na conversa.",
            script: '"Geralmente quem fala pouco por mensagem ou é muito interessante pessoalmente ou é monótona. Qual das duas é você?"'
        },
        '3': {
            title: "Guia III: A Transição pro WhatsApp (A Ponte Natural)",
            rule: "Regra do Pretexto Orgânico: Nunca peça o número como se estivesse pedindo um favor.",
            desc: "O Instagram é uma vitrine pública cheia de distrações. O WhatsApp é um ambiente íntimo. A transição deve parecer a consequência natural de uma conversa que ficou boa demais para a DM.",
            error: "Dizer 'Me passa seu Whats pra gente conversar melhor?'. Soa como uma entrevista formal.",
            secret: "Use um gancho funcional (mandar a localização de um lugar, um áudio que o Instagram cortaria ou uma foto) ou entregue seu número com naturalidade.",
            script: '"Eu quase não abro o direct durante o dia. Me manda um oi no WhatsApp que te conto o resto: (DDD) 9XXXX-XXXX."'
        },
        '4': {
            title: "Guia IV: O Convite a Dois (O Fechamento)",
            rule: "Regra da Escolha Direcionada: Nunca pergunte 'quando você pode sair?'. Sugira o dia, o horário e a experiência.",
            desc: "O objetivo final de toda interação não é ser um amigo virtual. É sentar na frente dela, olho no olho, com um bom drink. O convite precisa ser natural, específico e de baixa pressão.",
            error: "Ficar semanas conversando sobre rotina sem nunca propor um encontro, até cair na zona de amizade.",
            secret: "Proponha algo que você já iria fazer e convide-a para fazer parte da experiência. Dê duas alternativas de horário e local definidos.",
            script: '"Quinta às 20h30 eu vou tomar um vinho excelente no centro. Você é minha convidada de honra. Te pego ou nos vemos lá?"'
        }
    };

    // Elementos DOM
    const elements = {
        navItems: document.querySelectorAll('.bottom-nav .nav-item'),
        tabPanes: document.querySelectorAll('.tab-pane'),

        // Scanner / Oráculo
        phaseCards: document.querySelectorAll('.phase-card-row'),
        submodeCards: document.querySelectorAll('.submode-card'),
        submodeExplText: document.getElementById('submodeExplText'),
        missionTag: document.querySelector('.mission-tag'),
        missionTitle: document.getElementById('missionTitle'),
        missionDesc: document.getElementById('missionDesc'),
        dropzone: document.getElementById('dropzone'),
        fileInput: document.getElementById('fileInput'),
        uploadPlaceholder: document.getElementById('uploadPlaceholder'),
        previewWrapper: document.getElementById('previewWrapper'),
        previewImg: document.getElementById('previewImg'),
        btnClearImage: document.getElementById('btnClearImage'),
        btnScan: document.getElementById('btnScan'),
        btnLabel: document.getElementById('btnLabel'),
        scanSpinner: document.getElementById('scanSpinner'),
        scanBlackAlert: document.getElementById('scanBlackAlert'),
        resultsContainer: document.getElementById('resultsContainer'),
        oracleRegenerateBox: document.getElementById('oracleRegenerateBox'),
        btnRegenerateOracle: document.getElementById('btnRegenerateOracle'),
        regenBtnContent: document.getElementById('regenBtnContent'),
        regenBtnLoading: document.getElementById('regenBtnLoading'),

        // Grimório
        grimorioTabs: document.querySelectorAll('.grimorio-tab-btn'),
        grimorioContent: document.getElementById('grimorioContent'),

        // Arsenal & Modal
        btnBuyList: document.querySelectorAll('.btn-buy'),
        btnAccessList: document.querySelectorAll('.btn-arsenal-access'),
        moduleModal: document.getElementById('moduleModal'),
        moduleModalOverlay: document.getElementById('moduleModalOverlay'),
        btnCloseModal: document.getElementById('btnCloseModal'),
        modalTitle: document.getElementById('modalTitle'),
        modalBody: document.getElementById('modalBody'),

        // Toast
        toast: document.getElementById('toast'),
        toastMsg: document.getElementById('toastMsg')
    };

    // Feedback Tátil (Mobile Vibration)
    function triggerHaptic(duration = 15) {
        if ('vibrate' in navigator) {
            try { navigator.vibrate(duration); } catch (e) {}
        }
    }

    function hasOraculoInput() {
        return !!(state.selectedBase64 || (state.oraculoText && state.oraculoText.trim().length >= 3));
    }

    // Inicialização
    function init() {
        setupWebViewEscapeBanners();
        setupMemberAuthGate();
        setupNavigation();
        setupHubHomeAndViews();
        setupCoachEmergency();
        setupDesfibrilador();
        setupFriendzoneEscape();
        setupProfileEvaluator();
        setupPhaseRows();
        setupSubmodeSelector();
        setupDropzone();
        setupOraculoTextFallback();
        setupOraculoAdvancedAccordion();
        setupClipboardPaste();
        setupPlansTab();
        setupArsenalAndModals();
        setupCreditRecharge();

        // Atalhos para a aba de Planos (gatilhos do Plano Anual espalhados pelo app)
        document.querySelectorAll('[data-goto-plans]').forEach(el => {
            el.addEventListener('click', () => {
                triggerHaptic(20);
                const plansNavBtn = document.querySelector('.nav-item[data-tab="tab-protocolos"]');
                if (plansNavBtn) plansNavBtn.click();
            });
        });
        setupCopyButtons();
        updatePhaseBanner('auto');
        updateSubmodeUI();
        setupFlashOfferUI();
    }

    // =========================================================================
    // PORTAL DE ACESSO DE MEMBROS & ATIVAÇÃO IMEDIATA PÓS-PAGAMENTO (?acesso=1)
    // =========================================================================
    function getAuthApiUrl(action) {
        const host = window.location.hostname || '';
        const isGithub = host.includes('github.io');
        return isGithub
            ? `https://ordemocultaclub.com/app/api.php?action=${action}`
            : `api.php?action=${action}`;
    }

    function decorateKiwifyUrlWithEmail(rawUrl) {
        if (!rawUrl || typeof rawUrl !== 'string') return rawUrl;
        if (!rawUrl.includes('pay.kiwify.com.br')) return rawUrl;
        const email = (localStorage.getItem('ordem_vip_email') || '').toLowerCase().trim();
        try {
            // Primeiro aplica decoração oficial do VeroTrack (sck, src, tracker, fbclid, utms)
            let decorated = (window.VT && typeof window.VT.decorateUrl === 'function')
                ? window.VT.decorateUrl(rawUrl)
                : rawUrl;
            const urlObj = new URL(decorated);

            // Fallback caso vt.js ainda esteja carregando: lê vt_state diretamente
            try {
                const vtS = JSON.parse(localStorage.getItem('vt_state') || '{}') || {};
                if (vtS.sid) {
                    if (!urlObj.searchParams.get('sck')) urlObj.searchParams.set('sck', vtS.sid);
                    if (!urlObj.searchParams.get('src')) urlObj.searchParams.set('src', vtS.sid);
                    if (!urlObj.searchParams.get('tracker')) urlObj.searchParams.set('tracker', vtS.sid);
                }
                if (vtS.fbclid && !urlObj.searchParams.get('fbclid')) {
                    urlObj.searchParams.set('fbclid', vtS.fbclid);
                }
                if (vtS.utm && typeof vtS.utm === 'object') {
                    ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'].forEach(k => {
                        if (vtS.utm[k] && !urlObj.searchParams.get(k)) {
                            urlObj.searchParams.set(k, vtS.utm[k]);
                        }
                    });
                }
            } catch (eVt) {}

            if (email) {
                urlObj.searchParams.set('email', email);
            }
            const phone = (localStorage.getItem('ordem_vip_phone') || '').replace(/\D+/g, '');
            if (phone && !urlObj.searchParams.get('phone')) {
                urlObj.searchParams.set('phone', phone);
            }
            return urlObj.toString();
        } catch (e) {
            if (!email) return rawUrl;
            const sep = rawUrl.includes('?') ? '&' : '?';
            return `${rawUrl}${sep}email=${encodeURIComponent(email)}`;
        }
    }

    // Identifica os 3 checkouts principais de Assinatura Oficial para envio de InitiateCheckout no VeroTrack (page='front')
    function resolveOfficialPlanMeta(url, fallbackTitle = '', fallbackPrice = null) {
        const u = String(url || '');
        if (u.includes('ZvKHa3Z')) {
            return { isMainPlan: true, name: 'Plano Anual PRO - Mestre da Ordem', price: 197.90 };
        }
        if (u.includes('Q3mXfsV')) {
            return { isMainPlan: true, name: 'Plano Trimestral - Membro Conselheiro', price: 97.90 };
        }
        if (u.includes('8X6hibI')) {
            return { isMainPlan: true, name: 'Plano Mensal - Membro Guardiao', price: 37.90 };
        }
        if (u.includes('hpRXKbX')) {
            return { isMainPlan: true, name: 'Passe 30 Dias - Promocao Inicio de 2027', price: 19.90 };
        }
        return { isMainPlan: false, name: fallbackTitle || 'Complemento Ordem Oculta', price: fallbackPrice || 0 };
    }

    function trackInitiateCheckout(url, planTitle = 'Ordem Oculta', explicitPrice = null) {
        const ownerEmails = ['emersonrebelo2704@gmail.com', 'assistente@pontoideal.online', 'suporte@ordemocultaclub.com'];
        const savedVipEmail = (localStorage.getItem('ordem_vip_email') || '').trim().toLowerCase();
        const hasIgnoreCookie = document.cookie.split('; ').some((c) => c === 'vt_ignore_owner=1');
        if (
            (window.VT && window.VT.ignored) ||
            localStorage.getItem('vt_ignore_owner') === '1' ||
            hasIgnoreCookie ||
            ownerEmails.includes(savedVipEmail)
        ) {
            return;
        }
        const meta = resolveOfficialPlanMeta(url, planTitle, explicitPrice);
        // Apenas os 3 Planos Oficiais de assinatura contam como InitiateCheckout principal no VeroTrack + Meta CAPI
        if (!meta.isMainPlan) {
            return;
        }

        const memberEmail = (localStorage.getItem('ordem_vip_email') || '').trim().toLowerCase();
        let vtS = {};
        try {
            vtS = JSON.parse(localStorage.getItem('vt_state') || '{}') || {};
        } catch (e) {}

        const sid = (window.VT && window.VT.sid) || vtS.sid || ('vt_' + Date.now().toString(36) + '0000');
        const icEventId = 'ic_front_' + sid;
        const dedupKey = 'vt_ic_front_' + sid;
        const alreadyPixelSent = localStorage.getItem(dedupKey) === '1' || !!(vtS.icSent && vtS.icSent.front);

        try {
            vtS.icSent = vtS.icSent || {};
            vtS.icSent.front = 1;
            localStorage.setItem('vt_state', JSON.stringify(vtS));
            localStorage.setItem(dedupKey, '1');
        } catch (eLs) {}

        // 1. Disparo Browser Meta Pixel (deduplicado com o mesmo eventID do CAPI)
        if (!alreadyPixelSent && typeof window.fbq === 'function') {
            try {
                window.fbq('track', 'InitiateCheckout', {
                    content_name: meta.name,
                    currency: 'BRL',
                    value: meta.price
                }, { eventID: icEventId });
            } catch (eFbq) {}
        }

        // 2. Disparo Oficial VeroTrack (/track com page='front', email do membro e schema Zod validado)
        const trackPayload = JSON.stringify({
            sid: sid,
            fbp: vtS.fbp || null,
            fbc: vtS.fbc || null,
            fbclid: vtS.fbclid || null,
            utm: vtS.utm || {},
            landing_url: vtS.landing || window.location.href,
            events: [
                {
                    id: icEventId,
                    name: 'InitiateCheckout',
                    ts: Date.now(),
                    url: 'https://ordemocultaclub.com/Ordemoculta/',
                    props: {
                        page: 'front',
                        target: url,
                        label: meta.name,
                        product: meta.name,
                        price: meta.price,
                        email: memberEmail || undefined
                    }
                }
            ]
        });

        let beaconSent = false;
        if (navigator.sendBeacon) {
            try {
                beaconSent = navigator.sendBeacon(
                    'https://api.ordemocultaclub.com/track',
                    new Blob([trackPayload], { type: 'text/plain;charset=UTF-8' })
                );
            } catch (eB) {}
        }
        if (!beaconSent) {
            try {
                fetch('https://api.ordemocultaclub.com/track', {
                    method: 'POST',
                    headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
                    body: trackPayload,
                    keepalive: true,
                    mode: 'cors',
                    credentials: 'omit'
                }).catch(() => {});
            } catch (eVt) {}
        }

        // 3. CRM VeroTrack: lead demo foi pro checkout
        if (memberEmail && localStorage.getItem('ordem_is_demo') === '1') {
            captureVeroTrackLead('initiated_checkout', {
                checkout_plan: meta.name,
                checkout_price: meta.price,
                checkout_url: url
            }, { email: memberEmail, beacon: true });
        }
    }

    function isVtOwnerIgnored() {
        const ownerEmails = ['emersonrebelo2704@gmail.com', 'assistente@pontoideal.online', 'suporte@ordemocultaclub.com'];
        const savedVipEmail = (localStorage.getItem('ordem_vip_email') || '').trim().toLowerCase();
        const hasIgnoreCookie = document.cookie.split('; ').some((c) => c === 'vt_ignore_owner=1');
        return Boolean(
            (window.VT && window.VT.ignored) ||
            localStorage.getItem('vt_ignore_owner') === '1' ||
            hasIgnoreCookie ||
            ownerEmails.includes(savedVipEmail)
        );
    }

    function getVtSessionContext() {
        let vtS = {};
        try { vtS = JSON.parse(localStorage.getItem('vt_state') || '{}') || {}; } catch (e) {}
        const sid = (window.VT && window.VT.sid) || vtS.sid || '';
        return { vtS, sid };
    }

    function sendVtDirectEvent(eventObj, useBeacon = false) {
        const { vtS, sid } = getVtSessionContext();
        const finalSid = sid || ('vt_' + Date.now().toString(36) + '0000');
        const payload = JSON.stringify({
            sid: finalSid,
            fbp: vtS.fbp || null,
            fbc: vtS.fbc || null,
            fbclid: vtS.fbclid || null,
            utm: vtS.utm || {},
            landing_url: vtS.landing || window.location.href,
            events: [eventObj]
        });
        let beaconSent = false;
        if (useBeacon && navigator.sendBeacon) {
            try {
                beaconSent = navigator.sendBeacon(
                    'https://api.ordemocultaclub.com/track',
                    new Blob([payload], { type: 'text/plain;charset=UTF-8' })
                );
            } catch (eB) {}
        }
        if (!beaconSent) {
            try {
                fetch('https://api.ordemocultaclub.com/track', {
                    method: 'POST',
                    headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
                    body: payload,
                    keepalive: true,
                    mode: 'cors',
                    credentials: 'omit'
                }).catch(() => {});
            } catch (eF) {}
        }
    }

    function trackDemoViewContent() {
        try {
            if (isVtOwnerIgnored()) return;
            const urlParams = new URLSearchParams(window.location.search || '');
            const isDemoEntry = urlParams.get('demo') === '1' || localStorage.getItem('ordem_is_demo') === '1';
            if (!isDemoEntry) return;
            const { vtS, sid } = getVtSessionContext();
            if (!sid) return;
            const vcEventId = 'vc_demo_' + sid;
            const capiKey = 'vt_vc_demo_capi_' + sid;
            if (localStorage.getItem(capiKey) === '1') return;
            try {
                localStorage.setItem(capiKey, '1');
                vtS.vcSent = vtS.vcSent || {};
                vtS.vcSent.demo = 1;
                localStorage.setItem('vt_state', JSON.stringify(vtS));
            } catch (eLs) {}
            const props = {
                page: 'demo',
                content_name: 'Ordem Oculta App Demo',
                content_category: 'demo'
            };
            if (window.VT && typeof window.VT.track === 'function') {
                window.VT.track('ViewContent', props, { id: vcEventId, immediate: true });
            } else {
                sendVtDirectEvent({
                    id: vcEventId,
                    name: 'ViewContent',
                    ts: Date.now(),
                    url: window.location.href,
                    props
                }, false);
            }
        } catch (e) {}
    }

    function trackDemoLead(method, memberData = {}) {
        try {
            if (isVtOwnerIgnored()) return;
            const { vtS, sid } = getVtSessionContext();
            if (!sid) return;
            const leadEventId = 'lead_demo_' + sid;
            const dedupKey = 'vt_lead_demo_' + sid;
            const alreadySent = localStorage.getItem(dedupKey) === '1' || !!(vtS.leadSent && vtS.leadSent.demo);
            if (alreadySent) return;
            try {
                vtS.leadSent = vtS.leadSent || {};
                vtS.leadSent.demo = 1;
                localStorage.setItem('vt_state', JSON.stringify(vtS));
                localStorage.setItem(dedupKey, '1');
            } catch (eLs) {}
            if (typeof window.fbq === 'function') {
                try {
                    window.fbq('track', 'Lead', {
                        content_name: 'Ordem Oculta App Demo',
                        method: method || 'demo'
                    }, { eventID: leadEventId });
                } catch (eFbq) {}
            }
            const props = {
                page: 'demo',
                content_name: 'Ordem Oculta App Demo',
                method: method || 'demo',
                email: memberData.email || undefined,
                phone: memberData.phone || undefined,
                name: memberData.name || undefined
            };
            if (window.VT && typeof window.VT.track === 'function') {
                window.VT.track('Lead', props, { id: leadEventId, immediate: true, beacon: true });
            } else {
                sendVtDirectEvent({
                    id: leadEventId,
                    name: 'Lead',
                    ts: Date.now(),
                    url: window.location.href,
                    props
                }, true);
            }
        } catch (e) {}
    }

    // =========================================================================
    // CRM VEROTRACK — captura de leads da prova grátis (Opção A: VT.captureLead)
    // =========================================================================
    const VT_CRM_IGNORED = ['emersonrebelo2704@gmail.com', 'assistente@pontoideal.online', 'suporte@ordemocultaclub.com'];

    function demoQuotasUsedAny(dq) {
        if (!dq || typeof dq !== 'object') return false;
        const n = (k) => parseInt(dq[k] || 0, 10) || 0;
        return (n('scan_used') + n('coach_used') + n('desfibrilador_used') + n('friendzone_used') + n('profile_eval_used')) > 0;
    }

    function captureVeroTrackLead(stage, extraMeta = {}, opts = {}) {
        try {
            const email = String(opts.email || localStorage.getItem('ordem_vip_email') || '').trim().toLowerCase();
            if (!email || !email.includes('@') || VT_CRM_IGNORED.includes(email)) return;
            const name = opts.name || localStorage.getItem('ordem_vip_name') || undefined;
            const phone = opts.phone || localStorage.getItem('ordem_vip_phone') || undefined;
            const dq = opts.demo_quotas || getStoredDemoQuotas() || null;
            const metadata = Object.assign({
                origem: 'app_demo_ordem_oculta',
                page_url: window.location.href
            }, dq ? {
                scan_used: dq.scan_used ?? null,
                coach_used: dq.coach_used ?? null,
                desfibrilador_used: dq.desfibrilador_used ?? null,
                friendzone_used: dq.friendzone_used ?? null,
                profile_eval_used: dq.profile_eval_used ?? null
            } : {}, extraMeta || {});

            // Caminho principal: VT.captureLead (vincula sessão, UTMs e campanha)
            if (window.VT && typeof window.VT.captureLead === 'function') {
                window.VT.captureLead({ email, name, phone, step: stage, beacon: !!opts.beacon, metadata });
                return;
            }

            // Fallback: vt.js ainda carregando — usa vt_state direto
            let vtS = {};
            try { vtS = JSON.parse(localStorage.getItem('vt_state') || '{}') || {}; } catch (e) {}
            const body = JSON.stringify({ email, name, phone, step: stage, sid: vtS.sid || undefined, utm: vtS.utm || undefined, metadata });
            const url = 'https://api.ordemocultaclub.com/api/leads/capture';
            if (opts.beacon && navigator.sendBeacon) {
                if (navigator.sendBeacon(url, new Blob([body], { type: 'text/plain;charset=UTF-8' }))) return;
            }
            fetch(url, {
                method: 'POST',
                headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
                body,
                keepalive: true,
                mode: 'cors',
                credentials: 'omit'
            }).catch(() => {});
        } catch (eCrm) {}
    }

    function refreshAllKiwifyCheckoutLinks() {
        document.querySelectorAll('a[href*="pay.kiwify.com.br"], a.kiwify-dynamic-link').forEach(link => {
            const baseHref = link.getAttribute('data-base-href') || link.getAttribute('href') || '';
            if (baseHref && baseHref.includes('pay.kiwify.com.br')) {
                const cleanBase = baseHref.split('?')[0];
                link.setAttribute('data-base-href', cleanBase);
                link.href = decorateKiwifyUrlWithEmail(cleanBase);
            }
        });
    }

    // =========================================================================
    // MOTOR DE COTAS DO MODO TESTE (4 FERRAMENTAS + CRONÔMETRO DE 2 MIN NO 2º SCAN)
    // =========================================================================
    let demoCooldownIntervalId = null;

    function formatMmSs(totalSeconds) {
        const s = Math.max(0, Math.floor(totalSeconds));
        const m = Math.floor(s / 60);
        const rem = s % 60;
        return String(m).padStart(2, '0') + ':' + String(rem).padStart(2, '0');
    }

    function getStoredDemoQuotas() {
        try {
            const raw = localStorage.getItem('ordem_demo_quotas');
            return raw ? JSON.parse(raw) : null;
        } catch (e) {
            return null;
        }
    }

    function getLiveScanCooldownSeconds(dq) {
        if (!dq || (dq.scan_limit || 1) <= 1 || dq.scan_used !== 1 || !dq.next_scan_unlock_at) return 0;
        const nowSec = Math.floor(Date.now() / 1000);
        return Math.max(0, dq.next_scan_unlock_at - nowSec);
    }

    function updateDemoQuotasState(dq) {
        if (!dq || typeof dq !== 'object') return;
        // Ancora next_scan_unlock_at no relógio local caso haja diferença de segundos cliente/servidor
        if (dq.scan_used === 1 && typeof dq.scan_cooldown_seconds === 'number' && dq.scan_cooldown_seconds > 0) {
            dq.next_scan_unlock_at = Math.floor(Date.now() / 1000) + dq.scan_cooldown_seconds;
        }
        localStorage.setItem('ordem_demo_quotas', JSON.stringify(dq));
        if (typeof dq.total_remaining === 'number') {
            syncGlobalCredits(dq.total_remaining);
        }
        syncDemoQuotasUI();
    }

    let paywallSelectorsBound = false;
    function initPaywallPlanSelectors() {
        if (paywallSelectorsBound) return;
        paywallSelectorsBound = true;

        function bindGroup(optionSelector, ctaId, labelId) {
            const options = document.querySelectorAll(optionSelector);
            const cta = document.getElementById(ctaId);
            const lbl = document.getElementById(labelId);
            if (!options.length || !cta) return;

            options.forEach(btn => {
                btn.addEventListener('click', () => {
                    triggerHaptic(18);
                    options.forEach(o => {
                        o.classList.remove('selected');
                        o.setAttribute('aria-checked', 'false');
                    });
                    btn.classList.add('selected');
                    btn.setAttribute('aria-checked', 'true');

                    const url = btn.dataset.checkout || '';
                    if (url) {
                        cta.setAttribute('href', url);
                        cta.setAttribute('data-base-href', url);
                    }
                    if (btn.dataset.planName) cta.setAttribute('data-plan-name', btn.dataset.planName);
                    if (btn.dataset.planPrice) cta.setAttribute('data-plan-price', btn.dataset.planPrice);
                    if (lbl && btn.dataset.cta) lbl.textContent = btn.dataset.cta;

                    refreshAllKiwifyCheckoutLinks();
                });
            });
        }

        bindGroup('.pw-plan-option', 'btnPaywallContinue', 'btnPaywallContinueLabel');
        bindGroup('.pw-recharge-option', 'btnPaywallRechargeContinue', 'btnPaywallRechargeLabel');

        const btnTryOracle = document.getElementById('btnPaywallTryOracleFirst');
        if (btnTryOracle) {
            btnTryOracle.addEventListener('click', () => {
                triggerHaptic(15);
                const pm = document.getElementById('paywallLockModal');
                if (pm) pm.classList.add('hidden');
                const homeTab = document.querySelector('.nav-item[data-tab="tab-scanner"]');
                if (homeTab) homeTab.click();
                if (typeof window.__ordemOpenToolByKey === 'function') {
                    window.__ordemOpenToolByKey('oraculo');
                }
                window.scrollTo({ top: 0, behavior: 'smooth' });
            });
        }

        document.querySelectorAll('#oracleBlurOverlay2, #oracleBlurOverlay3, .btn-oracle-unlock').forEach(el => {
            el.addEventListener('click', (e) => {
                e.stopPropagation();
                triggerHaptic(22);
                openOracleBlurredUnlockModal();
            });
        });
    }

    function openOracleBlurredUnlockModal() {
        openGlobalPaywallModal({
            isDemo: true,
            tool: 'oracle_blurred_option',
            customBadge: 'RESPOSTAS PRONTAS PARA ESTA CONVERSA',
            customTitle: 'Desbloqueie as 2 Respostas Mais Fortes Agora.',
            customDesc: 'A Quebra de Padrão e o Avanço Direto desta conversa já foram gerados pelo Mestre. Escolha seu plano abaixo para liberar na hora + Scans diários:'
        });
    }

    function applyOracleDemoBlurState() {
        const isDemo = localStorage.getItem('ordem_is_demo') === '1';
        ['2', '3'].forEach(n => {
            const card = document.getElementById('oracleCardOption' + n);
            const overlay = document.getElementById('oracleBlurOverlay' + n);
            if (card) card.classList.toggle('demo-blurred', isDemo);
            if (overlay) overlay.classList.toggle('hidden', !isDemo);
        });
    }

    function trackAppFunnelEvent(eventName, extraProps) {
        try {
            if (window.VT && typeof window.VT.track === 'function') {
                window.VT.track(eventName, Object.assign({ page: 'app' }, extraProps || {}), { immediate: true });
            }
        } catch (eVt) {}
    }

    // =========================================================================
    // OFERTA RELÂMPAGO DE INÍCIO DE 2027 (15 MINUTOS · PAGAMENTO ÚNICO NO PIX)
    // =========================================================================
    const FLASH_OFFER_CONFIG = {
        checkoutUrl: 'https://pay.kiwify.com.br/hpRXKbX', // Oferta Passe 30 Dias - Início de 2027 (R$ 19,90 · 1 cobrança única, sem renovação)
        price: '19.90',
        planName: 'Passe Inicio de 2027 - 30 Dias (Pagamento Unico)',
        durationSeconds: 900
    };
    let flashOfferIntervalId = null;
    let flashAutoOpenTimeoutId = null;
    let flashAutoShownThisSession = false;
    let pendingPostFlashCloseAction = null;
    let flashDyingWarningShown = false;

    function isFlashPreviewMode() {
        try {
            return new URLSearchParams(window.location.search).get('preview_flash') === '1';
        } catch (e) {
            return false;
        }
    }

    function isFlashOfferConfigured() {
        return Boolean(FLASH_OFFER_CONFIG.checkoutUrl && /^https?:\/\//i.test(FLASH_OFFER_CONFIG.checkoutUrl));
    }

    function getStoredFlashOfferState() {
        try {
            const raw = localStorage.getItem('ordem_flash_offer');
            return raw ? JSON.parse(raw) : null;
        } catch (e) {
            return null;
        }
    }

    function saveFlashOfferState(fo) {
        if (!fo || typeof fo !== 'object') return;
        const nowSec = Math.floor(Date.now() / 1000);
        const rem = (typeof fo.remaining_seconds === 'number')
            ? Math.max(0, Math.floor(fo.remaining_seconds))
            : (fo.expires_at ? Math.max(0, Math.floor(fo.expires_at - nowSec)) : 0);
        const anchored = {
            expires_at: nowSec + rem,
            dismissed: !!fo.dismissed,
            preview: !!fo.preview
        };
        try {
            localStorage.setItem('ordem_flash_offer', JSON.stringify(anchored));
        } catch (e) {}
    }

    function getFlashRemainingSeconds() {
        const preview = isFlashPreviewMode();
        if (!preview) {
            if (!isFlashOfferConfigured()) return 0;
            if (localStorage.getItem('ordem_is_demo') !== '1') return 0;
        }
        const fo = getStoredFlashOfferState();
        if (!fo || fo.dismissed || !fo.expires_at) return 0;
        if (!preview && fo.preview) return 0;
        const nowSec = Math.floor(Date.now() / 1000);
        return Math.max(0, Math.floor(fo.expires_at - nowSec));
    }

    function isFlashOfferActive() {
        return getFlashRemainingSeconds() > 0;
    }

    function stopFlashOfferTicker() {
        if (flashOfferIntervalId) {
            clearInterval(flashOfferIntervalId);
            flashOfferIntervalId = null;
        }
    }

    function closeFlashOfferModal(opts = {}) {
        const modal = document.getElementById('flashOfferModal');
        if (modal) modal.classList.add('hidden');
        const nextAction = pendingPostFlashCloseAction;
        pendingPostFlashCloseAction = null;
        if (!opts.skipPostCloseAction && typeof nextAction === 'function') {
            nextAction();
        }
    }

    function scheduleFlashOfferAfterCopy(triggerName) {
        if (localStorage.getItem('ordem_is_demo') === '1' && isFlashOfferActive() && !flashAutoShownThisSession) {
            if (flashAutoOpenTimeoutId) {
                clearTimeout(flashAutoOpenTimeoutId);
                flashAutoOpenTimeoutId = null;
            }
            flashAutoShownThisSession = true;
            setTimeout(() => {
                if (isFlashOfferActive()) {
                    openFlashOfferModal(triggerName);
                }
            }, 1200);
        }
    }

    function isCurrentlyInEligibleToolForFlashExit() {
        const tabScanner = document.getElementById('tab-scanner');
        const viewHub = document.getElementById('view-hub');
        const viewProfileEval = document.getElementById('view-profile-eval');
        return Boolean(
            tabScanner &&
            tabScanner.classList.contains('active') &&
            viewHub &&
            viewHub.classList.contains('hidden') &&
            (!viewProfileEval || viewProfileEval.classList.contains('hidden'))
        );
    }

    function maybeInterceptToolExitWithFlashOffer(triggerName, proceedFn) {
        if (
            isCurrentlyInEligibleToolForFlashExit() &&
            localStorage.getItem('ordem_is_demo') === '1' &&
            isFlashOfferActive() &&
            !flashAutoShownThisSession
        ) {
            if (flashAutoOpenTimeoutId) {
                clearTimeout(flashAutoOpenTimeoutId);
                flashAutoOpenTimeoutId = null;
            }
            flashAutoShownThisSession = true;
            pendingPostFlashCloseAction = proceedFn;
            openFlashOfferModal(triggerName);
            return true;
        }
        return false;
    }

    function updateFlashFireVisuals(remainingSeconds) {
        const total = Math.max(1, Number(FLASH_OFFER_CONFIG.durationSeconds) || 900);
        const ratio = Math.max(0, Math.min(1, remainingSeconds / total));
        let stage = 'blazing';
        if (ratio <= 0) stage = 'out';
        else if (ratio <= 0.08) stage = 'dying';
        else if (ratio <= 0.30) stage = 'blue';
        else if (ratio <= 0.55) stage = 'cooling';

        const pct = (ratio * 100).toFixed(2) + '%';
        const scale = (ratio <= 0 ? 0 : (0.22 + ratio * 0.78)).toFixed(3);
        const opacity = (ratio <= 0 ? 0 : Math.min(1, 0.25 + ratio * 0.9)).toFixed(3);
        const speed = (0.45 + (1 - ratio) * 0.95).toFixed(2) + 's';

        ['flashTopbarFire', 'flashModalFire'].forEach(id => {
            const el = document.getElementById(id);
            if (!el) return;
            el.setAttribute('data-fire-stage', stage);
            el.style.setProperty('--fire-pct', pct);
            el.style.setProperty('--fire-scale', scale);
            el.style.setProperty('--fire-opacity', opacity);
            el.style.setProperty('--fire-speed', speed);
        });

        const isDying = (stage === 'dying');
        const topBar = document.getElementById('flashOfferTopBar');
        const countdownBox = document.getElementById('flashOfferCountdownBox');
        const warnEl = countdownBox ? countdownBox.querySelector('.flash-countdown-warn') : null;
        const topInfoSpan = topBar ? topBar.querySelector('.flash-topbar-info span') : null;

        if (topBar) topBar.classList.toggle('flash-stage-dying', isDying);
        if (countdownBox) countdownBox.classList.toggle('flash-stage-dying', isDying);

        if (isDying) {
            if (warnEl) {
                warnEl.textContent = '⚠️ ÚLTIMO AVISO: sua promoção vai expirar agora e você não terá mais essa oportunidade!';
            }
            if (topInfoSpan) {
                topInfoSpan.innerHTML = '<strong>ÚLTIMO AVISO:</strong> sua promoção vai expirar e você não terá mais essa oportunidade!';
            }
            if (!flashDyingWarningShown && remainingSeconds >= 5) {
                flashDyingWarningShown = true;
                triggerHaptic(35);
                showToast('🔥 ÚLTIMO AVISO! Sua promoção de R$ 19,90 no Pix vai expirar agora — toque aqui para resgatar antes que acabe de vez!', 9000, 'toast-flash-urgent');
                trackAppFunnelEvent('FlashOfferFinalWarning', {
                    remaining_seconds: remainingSeconds,
                    preview: isFlashPreviewMode()
                });
            }
        } else if (ratio > 0.08) {
            if (warnEl) {
                warnEl.textContent = 'Saiu sem resgatar, volta para R$ 37,90/mês.';
            }
            if (topInfoSpan) {
                topInfoSpan.innerHTML = '<strong>INÍCIO 2027:</strong> 30 dias por R$ 19,90 no Pix (sem assinatura)';
            }
        }
    }

    function syncFlashOfferUI() {
        const topBar = document.getElementById('flashOfferTopBar');
        const topClock = document.getElementById('flashTopbarClock');
        const modalClock = document.getElementById('flashModalClock');
        const checkoutBtn = document.getElementById('btnFlashOfferCheckout');

        const rem = getFlashRemainingSeconds();
        const active = rem > 0;
        const formatted = formatMmSs(rem);

        if (topClock) topClock.textContent = formatted;
        if (modalClock) modalClock.textContent = formatted;
        updateFlashFireVisuals(rem);

        if (checkoutBtn) {
            if (isFlashOfferConfigured() && !isFlashPreviewMode()) {
                const cleanBase = FLASH_OFFER_CONFIG.checkoutUrl.split('?')[0];
                checkoutBtn.setAttribute('data-base-href', cleanBase);
                checkoutBtn.href = decorateKiwifyUrlWithEmail(cleanBase);
            } else {
                checkoutBtn.removeAttribute('data-base-href');
                checkoutBtn.setAttribute('href', '#');
            }
        }

        if (topBar) {
            topBar.classList.toggle('hidden', !active);
        }

        if (active) {
            if (!flashOfferIntervalId) {
                flashOfferIntervalId = setInterval(() => {
                    const demoAccelerated = isFlashPreviewMode() && new URLSearchParams(window.location.search).get('flash_demo') === '1';
                    if (demoAccelerated) {
                        const fo = getStoredFlashOfferState();
                        if (fo && !fo.dismissed && fo.expires_at) {
                            const curLeft = getFlashRemainingSeconds();
                            const stepBack = curLeft > 75 ? 29 : 9;
                            const nextExp = fo.expires_at - stepBack;
                            try {
                                localStorage.setItem('ordem_flash_offer', JSON.stringify(Object.assign({}, fo, { expires_at: nextExp })));
                            } catch (e) {}
                        }
                    }
                    const left = getFlashRemainingSeconds();
                    const tClock = document.getElementById('flashTopbarClock');
                    const mClock = document.getElementById('flashModalClock');
                    if (tClock) tClock.textContent = formatMmSs(left);
                    if (mClock) mClock.textContent = formatMmSs(left);
                    updateFlashFireVisuals(left);
                    if (left <= 0) {
                        stopFlashOfferTicker();
                        const tb = document.getElementById('flashOfferTopBar');
                        if (tb) tb.classList.add('hidden');
                        const md = document.getElementById('flashOfferModal');
                        const wasOpen = md && !md.classList.contains('hidden');
                        if (md) md.classList.add('hidden');
                        if (elements.toast && elements.toast.classList.contains('toast-flash-urgent')) {
                            elements.toast.classList.remove('toast-flash-urgent');
                            elements.toast.classList.add('hidden');
                            clearTimeout(elements.toastTimeout);
                        }
                        if (wasOpen) {
                            showToast('O prazo da Oferta de Início de 2027 encerrou. Os planos padrão continuam disponíveis.', 5500);
                        }
                    }
                }, 1000);
            }
        } else {
            stopFlashOfferTicker();
            closeFlashOfferModal();
        }
    }

    function openFlashOfferModal(trigger = 'manual') {
        if (flashAutoOpenTimeoutId) {
            clearTimeout(flashAutoOpenTimeoutId);
            flashAutoOpenTimeoutId = null;
        }
        if (!isFlashOfferActive()) return;
        if (isFlashPreviewMode()) {
            const appContainer = document.getElementById('app');
            const gateOverlay = document.getElementById('authGateOverlay');
            document.documentElement.classList.remove('auth-pre-check');
            if (appContainer) appContainer.classList.remove('auth-locked');
            if (gateOverlay) gateOverlay.classList.add('hidden');
        }
        const paywallModal = document.getElementById('paywallLockModal');
        if (paywallModal) paywallModal.classList.add('hidden');
        syncFlashOfferUI();
        const modal = document.getElementById('flashOfferModal');
        if (modal) modal.classList.remove('hidden');
        flashAutoShownThisSession = true;
        trackAppFunnelEvent('FlashOfferOpen', {
            trigger,
            remaining_seconds: getFlashRemainingSeconds(),
            preview: isFlashPreviewMode()
        });
    }

    function declineFlashOfferPermanently() {
        if (flashAutoOpenTimeoutId) {
            clearTimeout(flashAutoOpenTimeoutId);
            flashAutoOpenTimeoutId = null;
        }
        try {
            localStorage.setItem('ordem_flash_offer', JSON.stringify({
                expires_at: 0,
                dismissed: true,
                preview: isFlashPreviewMode()
            }));
        } catch (e) {}
        trackAppFunnelEvent('FlashOfferDecline', { preview: isFlashPreviewMode() });
        if (!isFlashPreviewMode() && localStorage.getItem('ordem_auth_token')) {
            callOrdemEndpoint('flash-offer-dismiss', {}).catch(() => {});
        }
        if (elements.toast && elements.toast.classList.contains('toast-flash-urgent')) {
            elements.toast.classList.remove('toast-flash-urgent');
            elements.toast.classList.add('hidden');
            clearTimeout(elements.toastTimeout);
        }
        syncFlashOfferUI();
        showToast('Oferta de Início de 2027 dispensada. Os planos padrão continuam disponíveis na aba Planos.', 5000);
    }

    function setupFlashOfferUI() {
        const topBtn = document.getElementById('btnFlashTopbarOpen');
        const closeBtn = document.getElementById('btnCloseFlashModal');
        const overlay = document.getElementById('flashOfferOverlay');
        const checkoutBtn = document.getElementById('btnFlashOfferCheckout');
        const otherPlansBtn = document.getElementById('btnFlashSeeOtherPlans');
        const declineBtn = document.getElementById('btnFlashDecline');

        if (topBtn) {
            topBtn.addEventListener('click', () => {
                triggerHaptic(18);
                openFlashOfferModal('topbar');
            });
        }
        if (elements.toast) {
            elements.toast.addEventListener('click', () => {
                if (elements.toast.classList.contains('toast-flash-urgent') && isFlashOfferActive()) {
                    triggerHaptic(18);
                    elements.toast.classList.remove('toast-flash-urgent');
                    elements.toast.classList.add('hidden');
                    clearTimeout(elements.toastTimeout);
                    openFlashOfferModal('urgent_toast_click');
                }
            });
        }
        if (closeBtn) {
            closeBtn.addEventListener('click', () => {
                triggerHaptic(12);
                closeFlashOfferModal();
            });
        }
        if (overlay) {
            overlay.addEventListener('click', () => closeFlashOfferModal());
        }
        if (otherPlansBtn) {
            otherPlansBtn.addEventListener('click', () => {
                triggerHaptic(15);
                closeFlashOfferModal({ skipPostCloseAction: true });
                openGlobalPaywallModal({ isDemo: true, forceStandardPlans: true, tool: 'flash_to_all_plans' });
            });
        }
        if (declineBtn) {
            declineBtn.addEventListener('click', () => {
                triggerHaptic(12);
                declineFlashOfferPermanently();
            });
        }
        if (checkoutBtn) {
            checkoutBtn.addEventListener('click', (e) => {
                if (isFlashPreviewMode() || !isFlashOfferConfigured()) {
                    e.preventDefault();
                    e.stopPropagation();
                    showToast('Modo prévia: assim que você criar o link de R$ 19,90 na Kiwify e me mandar, ativamos este botão em 10 segundos!', 5500);
                    return;
                }
                trackAppFunnelEvent('FlashOfferCheckoutClick', {
                    remaining_seconds: getFlashRemainingSeconds(),
                    price: FLASH_OFFER_CONFIG.price
                });
            }, true);
        }

        if (isFlashPreviewMode()) {
            flashDyingWarningShown = false;
            const p = new URLSearchParams(window.location.search);
            const rawSec = parseInt(p.get('flash_sec') || '', 10);
            const startSec = (!isNaN(rawSec) && rawSec > 0)
                ? Math.min(FLASH_OFFER_CONFIG.durationSeconds, rawSec)
                : FLASH_OFFER_CONFIG.durationSeconds;
            saveFlashOfferState({
                remaining_seconds: startSec,
                dismissed: false,
                preview: true
            });
            syncFlashOfferUI();
            setTimeout(() => openFlashOfferModal('preview_load'), 400);
        } else {
            syncFlashOfferUI();
        }

        const previewParams = new URLSearchParams(window.location.search);
        if (previewParams.get('preview_daily_limit') === '1') {
            const rawLim = parseInt(previewParams.get('limit') || '', 10);
            const previewLim = (!isNaN(rawLim) && rawLim > 0) ? rawLim : 8;
            setTimeout(() => {
                openGlobalPaywallModal({
                    isDemo: false,
                    tool: 'scan',
                    dailyLimitReached: true,
                    customBadge: 'LIMITE DIÁRIO ATINGIDO',
                    customTitle: 'Seus ' + previewLim + ' scans de hoje acabaram.',
                    customDesc: 'Você atingiu seus ' + previewLim + ' scans diários do Oráculo (renova automaticamente à meia-noite). Recarregue Créditos Táticos abaixo (cada crédito libera +1 scan na hora) ou faça upgrade para continuar agora!'
                });
            }, 400);
        }
        if (previewParams.get('preview_use_credit') === '1') {
            const rawLim = parseInt(previewParams.get('limit') || '', 10);
            const rawCr = parseInt(previewParams.get('credits') || '', 10);
            const lim = (!isNaN(rawLim) && rawLim > 0) ? rawLim : 8;
            const cr = (!isNaN(rawCr) && rawCr >= 0) ? rawCr : 8;
            setTimeout(() => {
                openExtraCreditScanModal(
                    { used: lim, limit: lim, remaining: 0 },
                    { total: cr },
                    null,
                    true
                );
            }, 400);
        }
    }

    let pendingExtraCreditScanFn = null;
    let extraCreditModalPreview = false;
    let extraCreditModalBound = false;

    function closeExtraCreditScanModal() {
        const modal = document.getElementById('extraCreditScanModal');
        if (modal) modal.classList.add('hidden');
        pendingExtraCreditScanFn = null;
        extraCreditModalPreview = false;
    }

    function bindExtraCreditScanModal() {
        if (extraCreditModalBound) return;
        extraCreditModalBound = true;
        const btnConfirm = document.getElementById('btnConfirmExtraCreditScan');
        const btnUpgrade = document.getElementById('btnExtraCreditUpgrade');
        const btnCancel = document.getElementById('btnCancelExtraCreditScan');
        const btnClose = document.getElementById('btnCloseExtraCreditModal');
        const overlay = document.getElementById('extraCreditOverlay');

        if (btnConfirm) {
            btnConfirm.addEventListener('click', () => {
                triggerHaptic(20);
                const cb = pendingExtraCreditScanFn;
                const isPrev = extraCreditModalPreview;
                closeExtraCreditScanModal();
                if (isPrev) {
                    showToast('⚡ Pré-visualização: no uso real, isso desconta 1 crédito e conclui o scan na hora!', 4500);
                } else if (typeof cb === 'function') {
                    cb();
                }
            });
        }
        if (btnUpgrade) {
            btnUpgrade.addEventListener('click', () => {
                triggerHaptic(10);
                const isPrev = extraCreditModalPreview;
                closeExtraCreditScanModal();
                const isGuest = !localStorage.getItem('ordem_auth_token');
                const isDemo = localStorage.getItem('ordem_is_demo') === '1';
                if (isPrev || isGuest || isDemo) {
                    openGlobalPaywallModal({ isDemo: true, forceStandardPlans: true });
                } else {
                    const plansTab = document.querySelector('.nav-item[data-tab="tab-protocolos"]');
                    if (plansTab) plansTab.click();
                    else openGlobalPaywallModal({ isDemo: true, forceStandardPlans: true });
                }
            });
        }
        [btnCancel, btnClose, overlay].forEach((el) => {
            if (el) el.addEventListener('click', () => closeExtraCreditScanModal());
        });
    }

    function openExtraCreditScanModal(dailyScans, creditsObj, onConfirm, isPreview = false) {
        bindExtraCreditScanModal();
        const modal = document.getElementById('extraCreditScanModal');
        if (!modal) return;
        const badgeEl = document.getElementById('extraCreditBadge');
        const descEl = document.getElementById('extraCreditDesc');
        const lim = (dailyScans && typeof dailyScans.limit === 'number') ? dailyScans.limit : 8;
        const used = (dailyScans && typeof dailyScans.used === 'number') ? dailyScans.used : lim;
        const cr = (creditsObj && typeof creditsObj.total === 'number') ? creditsObj.total : 0;

        if (badgeEl) {
            badgeEl.innerHTML = `<i class="fa-solid fa-bolt"></i> LIMITE DIÁRIO ATINGIDO (${used}/${lim})`;
        }
        if (descEl) {
            const label = cr === 1 ? '1 Crédito Tático' : `${cr} Créditos Táticos`;
            descEl.innerHTML = `Seus <strong>${lim} scans diários</strong> do Oráculo renovam à meia-noite. Você tem <strong style="color:#fde68a;">${label}</strong> ${cr === 1 ? 'disponível' : 'disponíveis'} — quer usar 1 crédito para decodificar agora?`;
        }
        pendingExtraCreditScanFn = onConfirm || null;
        extraCreditModalPreview = !!isPreview;
        modal.classList.remove('hidden');
    }

    function openGlobalPaywallModal(opts = {}) {
        initPaywallPlanSelectors();
        const paywallModal = document.getElementById('paywallLockModal');
        if (!paywallModal) return;

        refreshAllKiwifyCheckoutLinks();
        const isDemo = (typeof opts.isDemo === 'boolean') ? opts.isDemo : (localStorage.getItem('ordem_is_demo') === '1');
        const cooldownSec = opts.cooldownSeconds || 0;

        if (!opts.forceStandardPlans && isDemo && cooldownSec <= 0 && isFlashOfferActive()) {
            openFlashOfferModal(opts.tool || 'paywall_intercept');
            return;
        }

        const iconEl = document.getElementById('lockHeaderIcon');
        const badgeEl = document.getElementById('lockBadgeText');
        const titleEl = document.getElementById('lockTitleText');
        const descEl = document.getElementById('lockDescText');
        const cooldownBox = document.getElementById('lockCooldownTimerBox');
        const clockEl = document.getElementById('lockCooldownClock');
        const demoPlansBox = document.getElementById('lockDemoPlansBox');
        const subRechargeBox = document.getElementById('lockSubscriberRechargeBox');

        if (cooldownSec > 0) {
            if (iconEl) iconEl.className = 'fa-solid fa-hourglass-half';
            if (badgeEl) badgeEl.textContent = 'AGUARDANDO A RESPOSTA DELA';
            if (titleEl) titleEl.textContent = 'Seu 2º Scan Gratuito já está engatilhado!';
            if (descEl) descEl.innerHTML = 'Após <strong>2 minutos</strong> você já pode usar o Scan novamente. Enquanto o relógio zera, aproveite seu teste gratuito nas outras ferramentas — como <strong>O Mestre da Sedução</strong> ou o <strong>Anti-Vácuo</strong>!';
            if (cooldownBox) cooldownBox.classList.remove('hidden');
            if (clockEl) clockEl.textContent = formatMmSs(cooldownSec);
            if (demoPlansBox) demoPlansBox.classList.remove('hidden');
            if (subRechargeBox) subRechargeBox.classList.add('hidden');
        } else if (isDemo) {
            if (iconEl) iconEl.className = 'fa-solid fa-crown';
            if (badgeEl) badgeEl.textContent = opts.customBadge || 'ACESSO EXCLUSIVO DE MEMBROS';
            if (titleEl) titleEl.textContent = opts.customTitle || 'Suba de Patente na Ordem Oculta.';
            if (descEl) {
                descEl.innerHTML = opts.customDesc
                    ? escapeHtml(opts.customDesc)
                    : 'Você já comprovou o poder do Mestre na prática. Escolha seu plano oficial abaixo para liberar <strong>Scans diários no Oráculo</strong> e acesso total às 5 ferramentas:';
            }
            if (cooldownBox) cooldownBox.classList.add('hidden');
            if (demoPlansBox) demoPlansBox.classList.remove('hidden');
            if (subRechargeBox) subRechargeBox.classList.add('hidden');
        } else if (opts.dailyLimitReached) {
            if (iconEl) iconEl.className = 'fa-solid fa-bolt';
            if (badgeEl) badgeEl.textContent = opts.customBadge || 'LIMITE DIÁRIO ATINGIDO';
            if (titleEl) titleEl.textContent = opts.customTitle || 'Seus scans de hoje acabaram.';
            if (descEl) {
                descEl.innerHTML = opts.customDesc
                    ? escapeHtml(opts.customDesc)
                    : 'Seus scans renovam automaticamente à meia-noite. Recarregue <strong>Créditos Táticos</strong> abaixo ou faça upgrade para continuar agora:';
            }
            if (cooldownBox) cooldownBox.classList.add('hidden');
            if (demoPlansBox) demoPlansBox.classList.add('hidden');
            if (subRechargeBox) subRechargeBox.classList.remove('hidden');
        } else {
            if (iconEl) iconEl.className = 'fa-solid fa-lock';
            if (badgeEl) badgeEl.textContent = opts.customBadge || 'SEUS CRÉDITOS ACABARAM';
            if (titleEl) titleEl.textContent = opts.customTitle || 'Ela está esperando a sua resposta.';
            if (descEl) {
                descEl.innerHTML = opts.customDesc
                    ? escapeHtml(opts.customDesc)
                    : 'Cada minuto de demora esfria a conversa. Recarregue seus <strong>Créditos Táticos</strong> (eles nunca expiram na virada do mês) e continue exatamente de onde parou:';
            }
            if (cooldownBox) cooldownBox.classList.add('hidden');
            if (demoPlansBox) demoPlansBox.classList.add('hidden');
            if (subRechargeBox) subRechargeBox.classList.remove('hidden');
        }

        const btnTryOracle = document.getElementById('btnPaywallTryOracleFirst');
        if (btnTryOracle) {
            const isGuest = !localStorage.getItem('ordem_auth_token');
            btnTryOracle.classList.toggle('hidden', !(isGuest && opts.tool !== 'oracle_blurred_option'));
        }

        paywallModal.classList.remove('hidden');
        trackAppFunnelEvent('OfferModalOpen', {
            source: opts.tool || (cooldownSec > 0 ? 'oraculo_cooldown' : 'paywall_modal'),
            is_demo: isDemo
        });
    }

    function syncDemoQuotasUI() {
        const isDemo = localStorage.getItem('ordem_is_demo') === '1';
        const dq = getStoredDemoQuotas();

        const hubTagOraculo = document.getElementById('hubTagOraculo');
        const hubTagCoach = document.getElementById('hubTagCoach');
        const hubTagDesf = document.getElementById('hubTagDesf');
        const hubTagFz = document.getElementById('hubTagFz');
        const hubTagProfileEval = document.getElementById('hubTagProfileEval');
        const peDemoBanner = document.getElementById('peDemoBanner');
        const oraculoStrip = document.getElementById('oraculoDemoStatusStrip');
        const oraculoStripIcon = document.getElementById('oraculoDemoStripIcon');
        const oraculoStripTitle = document.getElementById('oraculoDemoStripTitle');
        const oraculoStripSub = document.getElementById('oraculoDemoStripSub');
        const oraculoStripBtn = document.getElementById('oraculoDemoStripBtn');
        const rechargeCard = document.getElementById('card-credit-recharge');
        const arsenalPromoStrip = document.getElementById('arsenalAnnualPromoStrip');
        const postScanUpgradeCard = document.getElementById('oraculoPostScanUpgradeCard');
        const coachPostCard = document.getElementById('coachPostDemoUpgradeCard');
        const desfPostCard = document.getElementById('desfPostDemoUpgradeCard');
        const fzPostCard = document.getElementById('fzPostDemoUpgradeCard');
        const postScanBadgeEl = document.getElementById('postScanCooldownBadge');
        const postScanTitleEl = document.getElementById('postScanUpgradeTitle');
        const postScanSubEl = document.getElementById('postScanUpgradeSub');

        const profileDemoList = document.getElementById('profileDemoQuotasList');
        const profilePaidBreakdown = document.getElementById('profilePaidBreakdown');
        const profileTotalEl = document.getElementById('profileDrawerTotalCredits');
        const profileMainLbl = document.getElementById('profileDrawerCreditsMainLbl');
        const profileSubLbl = document.getElementById('profileDrawerCreditsSub');

        if (!isDemo || !dq) {
            if (demoCooldownIntervalId) {
                clearInterval(demoCooldownIntervalId);
                demoCooldownIntervalId = null;
            }
            const isGuest = !localStorage.getItem('ordem_auth_token');
            if (isGuest) {
                if (hubTagOraculo) hubTagOraculo.innerHTML = '<i class="fa-solid fa-bolt"></i> 1 LEITURA GRÁTIS';
                if (hubTagCoach) hubTagCoach.innerHTML = '<i class="fa-solid fa-bolt"></i> 1 TESTE GRÁTIS';
                if (hubTagDesf) hubTagDesf.innerHTML = '<i class="fa-solid fa-bolt"></i> 1 TESTE GRÁTIS';
                if (hubTagFz) hubTagFz.innerHTML = '<i class="fa-solid fa-bolt"></i> 1 TESTE GRÁTIS';
            } else {
                if (hubTagOraculo) syncDailyScansBadge();
                if (hubTagCoach) hubTagCoach.innerHTML = '<i class="fa-solid fa-crown"></i> MENTOR DE BOLSO';
                if (hubTagDesf) hubTagDesf.innerHTML = '<i class="fa-solid fa-bolt"></i> ANTI-GHOSTING';
                if (hubTagFz) hubTagFz.innerHTML = '<i class="fa-solid fa-door-open"></i> ANTI-FRIENDZONE';
            }
            applyOracleDemoBlurState();
            if (hubTagProfileEval) hubTagProfileEval.innerHTML = '<i class="fa-solid fa-star"></i> 2 CRÉDITOS · INSTA & TINDER';
            if (peDemoBanner) peDemoBanner.classList.add('hidden');
            if (oraculoStrip) oraculoStrip.classList.add('hidden');
            if (postScanUpgradeCard) postScanUpgradeCard.classList.add('hidden');
            if (coachPostCard) coachPostCard.classList.add('hidden');
            if (desfPostCard) desfPostCard.classList.add('hidden');
            if (fzPostCard) fzPostCard.classList.add('hidden');
            if (rechargeCard) rechargeCard.classList.remove('hidden');
            if (arsenalPromoStrip) {
                const vipPlan = (localStorage.getItem('ordem_vip_plan') || '').toLowerCase();
                let unlockedMods = [];
                try { unlockedMods = JSON.parse(localStorage.getItem('ordem_unlocked_modules') || '[]'); } catch {}
                const hasAllBonuses = Array.isArray(unlockedMods)
                    && unlockedMods.includes('perfil-magnetico')
                    && unlockedMods.includes('mente-feminina')
                    && unlockedMods.includes('formula-seducao');
                arsenalPromoStrip.classList.toggle('hidden', vipPlan === 'anual' || hasAllBonuses);
            }
            if (profileDemoList) profileDemoList.classList.add('hidden');
            if (profilePaidBreakdown) profilePaidBreakdown.classList.remove('hidden');
            if (profileMainLbl) profileMainLbl.textContent = 'Consultas Disponíveis';
            return;
        }

        // Oculta pacote avulso de R$ 9,90 no Arsenal para contas Demo (foco 100% nos 3 Planos Oficiais)
        if (rechargeCard) rechargeCard.classList.add('hidden');
        if (arsenalPromoStrip) arsenalPromoStrip.classList.remove('hidden');
        if (profileDemoList) profileDemoList.classList.remove('hidden');
        if (profilePaidBreakdown) profilePaidBreakdown.classList.add('hidden');
        if (profileMainLbl) profileMainLbl.textContent = 'Testes Gratuitos Restantes';

        const cooldownSec = getLiveScanCooldownSeconds(dq);
        const mmss = formatMmSs(cooldownSec);

        // 1. Tags nos 5 Cards da Home
        if (hubTagOraculo) {
            if (dq.scan_used === 0) {
                hubTagOraculo.innerHTML = '<i class="fa-solid fa-bolt"></i> 1 LEITURA GRÁTIS';
            } else {
                hubTagOraculo.innerHTML = '<i class="fa-solid fa-lock"></i> 2 RESPOSTAS BLOQUEADAS';
            }
        }
        if (hubTagCoach) {
            const coachRem = typeof dq.coach_remaining === 'number' ? dq.coach_remaining : ((dq.coach_used || 0) > 0 ? 0 : 1);
            hubTagCoach.innerHTML = coachRem > 0
                ? '<i class="fa-solid fa-bolt"></i> 1 TESTE GRÁTIS'
                : '<i class="fa-solid fa-lock"></i> TESTE CONCLUÍDO';
        }
        if (hubTagDesf) {
            const desfRem = typeof dq.desfibrilador_remaining === 'number' ? dq.desfibrilador_remaining : ((dq.desfibrilador_used || 0) > 0 ? 0 : 1);
            hubTagDesf.innerHTML = desfRem > 0
                ? '<i class="fa-solid fa-bolt"></i> 1 TESTE GRÁTIS'
                : '<i class="fa-solid fa-lock"></i> TESTE CONCLUÍDO';
        }
        if (hubTagFz) {
            const fzRem = typeof dq.friendzone_remaining === 'number' ? dq.friendzone_remaining : ((dq.friendzone_used || 0) > 0 ? 0 : 1);
            hubTagFz.innerHTML = fzRem > 0
                ? '<i class="fa-solid fa-bolt"></i> 1 TESTE GRÁTIS'
                : '<i class="fa-solid fa-lock"></i> TESTE CONCLUÍDO';
        }
        if (hubTagProfileEval) {
            const peRem = typeof dq.profile_eval_remaining === 'number' ? dq.profile_eval_remaining : 1;
            hubTagProfileEval.innerHTML = peRem > 0
                ? '<i class="fa-solid fa-bolt"></i> 1 TESTE GRÁTIS (2 TOKENS)'
                : '<i class="fa-solid fa-lock"></i> TESTE CONCLUÍDO';
        }
        const peRemCount = typeof dq.profile_eval_remaining === 'number' ? dq.profile_eval_remaining : 1;
        document.querySelectorAll('.pe-credits-count').forEach(el => {
            el.textContent = peRemCount > 0 ? '2' : '0';
        });
        if (peDemoBanner) {
            peDemoBanner.classList.remove('hidden');
            const peTitle = document.getElementById('peDemoBannerTitle');
            const peDesc = document.getElementById('peDemoBannerDesc');
            const peBtn = document.getElementById('btnPeDemoUpgrade');
            if (peRemCount > 0) {
                if (peTitle) peTitle.textContent = '2 Tokens Grátis Liberados na Demo!';
                if (peDesc) peDesc.textContent = 'Faça 1 avaliação completa do seu Instagram ou Tinder agora para descobrir se o seu perfil atrai mulheres ou assusta elas.';
                if (peBtn) peBtn.classList.add('hidden');
            } else {
                if (peTitle) peTitle.textContent = 'Você já usou seus 2 tokens gratuitos';
                if (peDesc) peDesc.textContent = 'Assine um plano oficial para reavaliar seu perfil sempre que atualizar suas fotos ou Bio.';
                if (peBtn) peBtn.classList.remove('hidden');
            }
        }

        // 2. Faixa ao vivo dentro do Oráculo
        if (oraculoStrip) {
            oraculoStrip.classList.remove('hidden', 'cooldown-active', 'ready-unlocked');
            if (dq.scan_used === 0) {
                if (oraculoStripIcon) oraculoStripIcon.className = 'fa-solid fa-bolt';
                if (oraculoStripTitle) oraculoStripTitle.textContent = 'Iniciação no Oráculo: 1 Leitura Gratuita';
                if (oraculoStripSub) oraculoStripSub.textContent = 'Diagnóstico completo + Opção 1 liberada na hora · Desbloqueie as 2 respostas mais fortes no plano oficial';
                if (oraculoStripBtn) oraculoStripBtn.classList.add('hidden');
            } else {
                if (oraculoStripIcon) oraculoStripIcon.className = 'fa-solid fa-lock';
                if (oraculoStripTitle) oraculoStripTitle.textContent = 'Leitura Gratuita Concluída · 2 Respostas Bloqueadas';
                if (oraculoStripSub) oraculoStripSub.textContent = 'Desbloqueie as 2 respostas mais fortes + Scans diários a partir de R$ 37,90/mês';
                if (oraculoStripBtn) {
                    oraculoStripBtn.textContent = 'Desbloquear Agora';
                    oraculoStripBtn.classList.remove('hidden');
                }
            }
        }

        // 3. Atualiza relógio do modal de paywall, modal de remoção e card pós-scan
        const lockClockEl = document.getElementById('lockCooldownClock');
        const lockCooldownBox = document.getElementById('lockCooldownTimerBox');
        if (lockClockEl && lockCooldownBox && !lockCooldownBox.classList.contains('hidden')) {
            if (cooldownSec > 0) {
                lockClockEl.textContent = mmss;
            } else {
                lockCooldownBox.classList.add('hidden');
                const paywallModal = document.getElementById('paywallLockModal');
                if (paywallModal) paywallModal.classList.add('hidden');
                showToast('🔥 Seu 2º Scan Gratuito acabou de liberar!');
            }
        }

        const clearWarnModal = document.getElementById('clearImageCooldownModal');
        const clearWarnClock = document.getElementById('clearWarnClock');
        if (clearWarnClock && cooldownSec > 0) {
            clearWarnClock.textContent = mmss;
        }
        if (clearWarnModal && !clearWarnModal.classList.contains('hidden') && cooldownSec <= 0) {
            clearWarnModal.classList.add('hidden');
        }

        if (postScanUpgradeCard) {
            if (dq.scan_used === 0) {
                postScanUpgradeCard.classList.add('hidden');
            } else {
                postScanUpgradeCard.classList.remove('hidden');
                if (postScanBadgeEl) postScanBadgeEl.textContent = '2 RESPOSTAS MAIS FORTES BLOQUEADAS';
                if (postScanTitleEl) postScanTitleEl.textContent = 'Quer destravar as 2 respostas borradas + Scans diários?';
                if (postScanSubEl) postScanSubEl.innerHTML = 'Libere agora a Quebra de Padrão, o Avanço Direto e todas as 5 ferramentas a partir de <strong>R$&nbsp;37,90/mês</strong>.';
            }
        }
        applyOracleDemoBlurState();
        if (coachPostCard) coachPostCard.classList.toggle('hidden', (dq.coach_used || 0) <= 0);
        if (desfPostCard) desfPostCard.classList.toggle('hidden', (dq.desfibrilador_used || 0) <= 0);
        if (fzPostCard) fzPostCard.classList.toggle('hidden', (dq.friendzone_used || 0) <= 0);

        // 4. Atualiza Checklist no Drawer de Perfil + contadores internos de Coach e Friendzone
        const dqScanEl = document.getElementById('dqStatusScan');
        const dqCoachEl = document.getElementById('dqStatusCoach');
        const dqDesfEl = document.getElementById('dqStatusDesf');
        const dqFzEl = document.getElementById('dqStatusFz');

        if (dqScanEl) {
            dqScanEl.className = dq.scan_used === 0 ? '' : 'quota-used';
            dqScanEl.textContent = dq.scan_used === 0 ? '1/1 disponível' : 'Concluído (1/1)';
        }
        if (dqCoachEl) {
            const coachUsed = (dq.coach_used || 0) > 0;
            dqCoachEl.className = coachUsed ? 'quota-used' : '';
            dqCoachEl.textContent = coachUsed ? 'Concluído (1/1)' : '1/1 disponível';
        }
        if (dqDesfEl) {
            const desfUsed = (dq.desfibrilador_used || 0) > 0;
            dqDesfEl.className = desfUsed ? 'quota-used' : '';
            dqDesfEl.textContent = desfUsed ? 'Concluído (1/1)' : '1/1 disponível';
        }
        if (dqFzEl) {
            const fzUsed = (dq.friendzone_used || 0) > 0;
            dqFzEl.className = fzUsed ? 'quota-used' : '';
            dqFzEl.textContent = fzUsed ? 'Concluído (1/1)' : '1/1 disponível';
        }

        if (profileTotalEl) profileTotalEl.textContent = String(dq.total_remaining ?? 0);
        if (profileSubLbl) {
            profileSubLbl.textContent = (dq.total_remaining || 0) > 0
                ? '1 teste grátis em cada ferramenta do app'
                : 'Iniciação concluída · Suba para Membro Oficial';
        }

        // Atualiza contadores individuais dentro das telas de Coach e Rota de Fuga
        document.querySelectorAll('#coachCreditsLeft, .coach-credits-count').forEach(el => {
            el.textContent = String(dq.coach_remaining ?? 0);
        });
        document.querySelectorAll('#fzCreditsLeft, .fz-credits-count').forEach(el => {
            el.textContent = String(dq.friendzone_remaining ?? 0);
        });

        // Liga ou desliga o ticker de 1 segundo
        if (cooldownSec > 0 && !demoCooldownIntervalId) {
            demoCooldownIntervalId = setInterval(() => {
                if (member.daily_scans) {
                syncDailyScansBadge(member.daily_scans);
            } else {
                syncDailyScansBadge();
            }
            syncDemoQuotasUI();
            }, 1000);
        } else if (cooldownSec <= 0 && demoCooldownIntervalId) {
            clearInterval(demoCooldownIntervalId);
            demoCooldownIntervalId = null;
        }
    }

    function syncArsenalModulesUI(modulesOverride = null) {
        let unlockedModules = [];
        try {
            unlockedModules = Array.isArray(modulesOverride)
                ? modulesOverride
                : JSON.parse(localStorage.getItem('ordem_unlocked_modules') || '[]');
        } catch (e) {
            unlockedModules = [];
        }

        const allBuyBtns = document.querySelectorAll('.btn-buy');
        allBuyBtns.forEach(buyBtn => {
            const modId = buyBtn.dataset.module;
            const accessBtn = document.querySelector(`.btn-arsenal-access[data-module="${modId}"]`);
            if (unlockedModules.includes(modId)) {
                buyBtn.classList.add('hidden');
                if (accessBtn) accessBtn.classList.remove('hidden');
            } else {
                buyBtn.classList.remove('hidden');
                if (accessBtn) accessBtn.classList.add('hidden');
            }
        });
    }

    function applyMemberEntitlements(member) {
        if (!member || typeof member !== 'object') return;
        const email = (member.email || '').toLowerCase().trim();
        const prevEmail = (localStorage.getItem('ordem_vip_email') || '').toLowerCase().trim();

        // Se trocou de conta neste navegador, limpa históricos antigos da conta anterior
        if (email && prevEmail && email !== prevEmail) {
            localStorage.removeItem('ordem_coach_history');
            localStorage.removeItem('ordem_fz_history');
            localStorage.removeItem('ordem_activity_history');
            localStorage.removeItem('ordem_demo_quotas');
            localStorage.removeItem('ordem_flash_offer');
        }

        if (email) {
            localStorage.setItem('ordem_vip_email', email);
            if (email === 'emersonrebelo2704@gmail.com' || email === 'assistente@pontoideal.online' || email === 'suporte@ordemocultaclub.com') {
                try {
                    localStorage.setItem('vt_ignore_owner', '1');
                    const host = location.hostname || '';
                    const dom = (host === 'ordemocultaclub.com' || host.endsWith('.ordemocultaclub.com')) ? '; domain=.ordemocultaclub.com' : '';
                    const sec = location.protocol === 'https:' ? '; Secure' : '';
                    document.cookie = `vt_ignore_owner=1; path=/; max-age=31536000; SameSite=Lax${dom}${sec}`;
                } catch {}
            }
        }
        if (member.phone) {
            localStorage.setItem('ordem_vip_phone', String(member.phone).trim());
        }
        if (member.name) {
            localStorage.setItem('ordem_vip_name', member.name);
        }
        if (member.rank) {
            localStorage.setItem('ordem_vip_rank', member.rank);
        }
        if (member.plan) {
            localStorage.setItem('ordem_vip_plan', member.plan);
        }
        const plan = member.plan || (member.is_demo ? 'demo' : 'mensal');
        const isDemo = !!(member.is_demo || plan === 'demo');
        localStorage.setItem('ordem_is_demo', isDemo ? '1' : '0');

        if (Array.isArray(member.modules)) {
            const serverModules = Array.from(new Set(member.modules.filter(Boolean)));
            localStorage.setItem('ordem_unlocked_modules', JSON.stringify(serverModules));
            syncArsenalModulesUI(serverModules);
        }

        let totalCr = 10;
        let planCr = 10;
        let extraCr = 0;

        if (isDemo && member.demo_quotas) {
            totalCr = Math.max(0, parseInt(member.demo_quotas.total_remaining ?? 0, 10) || 0);
            planCr = totalCr;
            extraCr = 0;
            localStorage.setItem('ordem_creditos_plano', planCr.toString());
            localStorage.setItem('ordem_creditos_avulsos', '0');
            syncGlobalCredits(totalCr);
            updateDemoQuotasState(member.demo_quotas);
            if (member.flash_offer) {
                saveFlashOfferState(member.flash_offer);
            }
            syncFlashOfferUI();
        } else {
            localStorage.removeItem('ordem_demo_quotas');
            if (!isDemo && !isFlashPreviewMode()) {
                localStorage.removeItem('ordem_flash_offer');
            }
            syncFlashOfferUI();
            const hasSplitFields = (typeof member.creditos_plano !== 'undefined' || typeof member.creditos_avulsos !== 'undefined');
            if (hasSplitFields) {
                planCr = Math.max(0, parseInt(member.creditos_plano ?? 0, 10) || 0);
                extraCr = Math.max(0, parseInt(member.creditos_avulsos ?? 0, 10) || 0);
                totalCr = (typeof member.total_credits !== 'undefined')
                    ? Math.max(0, parseInt(member.total_credits, 10) || 0)
                    : (planCr + extraCr);
                localStorage.setItem('ordem_creditos_plano', planCr.toString());
                localStorage.setItem('ordem_creditos_avulsos', extraCr.toString());
                syncGlobalCredits(totalCr);
            } else {
                const creditsAdded = parseInt(member.credits_added || '10', 10);
                syncGlobalCredits(creditsAdded > 0 ? creditsAdded : 10);
                totalCr = creditsAdded;
            }
            if (member.daily_scans) {
                syncDailyScansBadge(member.daily_scans);
            } else {
                syncDailyScansBadge();
            }
            syncDemoQuotasUI();
        }

        // Atualiza elementos de UI da Patente e Perfil
        const rank = member.rank || (isDemo ? 'Iniciado da Ordem' : 'Membro Guardião');
        const headerRankEl = document.getElementById('headerRankLabel');
        if (headerRankEl) {
            headerRankEl.textContent = isDemo ? 'Iniciado' : (plan === 'anual' ? 'Mestre' : (plan === 'trimestral' ? 'Conselheiro' : 'Guardião'));
        }

        const profileRankTitleEl = document.getElementById('profileDrawerRank');
        const profileBadgeEl = document.getElementById('profileDrawerBadge');
        const profileNameEl = document.getElementById('profileDrawerName');
        const profileEmailEl = document.getElementById('profileDrawerEmail');
        const profilePlanNameEl = document.getElementById('profileDrawerPlanName');
        const profileTotalCreditsEl = document.getElementById('profileDrawerTotalCredits');
        const profilePlanCreditsEl = document.getElementById('profileDrawerPlanCredits');
        const profileExtraCreditsEl = document.getElementById('profileDrawerExtraCredits');
        const profileUpgradeLabelEl = document.getElementById('profileDrawerUpgradeLabel');
        const profileCreditsSubEl = document.getElementById('profileDrawerCreditsSub');

        if (profileRankTitleEl) profileRankTitleEl.textContent = rank;
        if (profileBadgeEl) {
            if (isDemo) profileBadgeEl.textContent = '[ ACESSO PROVISÓRIO · 4 FERRAMENTAS ]';
            else if (plan === 'anual') profileBadgeEl.textContent = '[ CHAVE MESTRE VITALÍCIA · 40 CRÉDITOS/MÊS ]';
            else if (plan === 'trimestral') profileBadgeEl.textContent = '[ ALTO VALOR SOCIAL · 20 CRÉDITOS/MÊS ]';
            else profileBadgeEl.textContent = '[ MEMBRO OFICIAL ATIVO · 10 CRÉDITOS/MÊS ]';
        }
        if (profileNameEl) profileNameEl.textContent = member.name || (isDemo ? 'Iniciado' : 'Membro da Ordem');
        if (profileEmailEl) profileEmailEl.textContent = email;
        if (profilePlanNameEl) {
            if (isDemo) profilePlanNameEl.textContent = 'Iniciação Gratuita (4 Ferramentas)';
            else if (plan === 'anual') profilePlanNameEl.textContent = 'Plano Anual PRO (Mestre)';
            else if (plan === 'trimestral') profilePlanNameEl.textContent = 'Plano Trimestral (Conselheiro)';
            else profilePlanNameEl.textContent = 'Plano Mensal (Guardião)';
        }
        if (profileTotalCreditsEl) profileTotalCreditsEl.textContent = totalCr.toString();
        if (profilePlanCreditsEl) profilePlanCreditsEl.textContent = planCr.toString();
        if (profileExtraCreditsEl) profileExtraCreditsEl.textContent = extraCr.toString();
        if (!isDemo && profileCreditsSubEl) {
            profileCreditsSubEl.textContent = 'Oráculo Diário + Créditos para Mestre & Rota de Fuga';
        }
        if (profileUpgradeLabelEl) {
            profileUpgradeLabelEl.textContent = isDemo
                ? 'SUBIR DE PATENTE · DESBLOQUEAR ACESSO'
                : 'SUBIR DE PATENTE / VER RECARGAS';
        }

        // Vincula botão da faixa do Oráculo para abrir planos
        const stripBtn = document.getElementById('oraculoDemoStripBtn');
        if (stripBtn && !stripBtn.dataset.bound) {
            stripBtn.dataset.bound = '1';
            stripBtn.addEventListener('click', () => {
                openGlobalPaywallModal({ isDemo: true, customTitle: 'Desbloqueie o Oráculo Completo Agora!' });
            });
        }

        refreshAllKiwifyCheckoutLinks();
    }

    let pendingPostAuthAction = null;

    function syncGuestHeaderUI(isGuest) {
        const guestLoginBtn = document.getElementById('btnHeaderGuestLogin');
        const creditsBadge = document.getElementById('headerCreditsBadge');
        const profileBtn = document.getElementById('btnOpenProfileDrawer');
        const logoutBtn = document.getElementById('btnMemberLogout');
        if (guestLoginBtn) guestLoginBtn.classList.toggle('hidden', !isGuest);
        if (creditsBadge) creditsBadge.classList.toggle('hidden', isGuest);
        if (profileBtn) profileBtn.classList.toggle('hidden', isGuest);
        if (logoutBtn) logoutBtn.classList.toggle('hidden', isGuest);
    }

    function enterGuestPreviewMode() {
        state.isGuestPreview = true;
        document.documentElement.classList.remove('auth-pre-check');
        const appContainer = document.getElementById('app');
        const gateOverlay = document.getElementById('authGateOverlay');
        if (gateOverlay) gateOverlay.classList.add('hidden');
        if (appContainer) appContainer.classList.remove('auth-locked');
        syncGuestHeaderUI(true);
        const guestRechargeCard = document.getElementById('card-credit-recharge');
        const guestArsenalPromo = document.getElementById('arsenalAnnualPromoStrip');
        if (guestRechargeCard) guestRechargeCard.classList.add('hidden');
        if (guestArsenalPromo) guestArsenalPromo.classList.remove('hidden');

        const strip = document.getElementById('oraculoDemoStatusStrip');
        const stripTitle = document.getElementById('oraculoDemoStripTitle');
        const stripSub = document.getElementById('oraculoDemoStripSub');
        const stripBtn = document.getElementById('oraculoDemoStripBtn');
        if (strip) strip.classList.remove('hidden');
        if (stripTitle) stripTitle.textContent = 'Teste Grátis Liberado · 100% Sigiloso';
        if (stripSub) stripSub.textContent = 'Envie seu print ou digite a conversa agora · Sem cartão';
        if (stripBtn) stripBtn.classList.add('hidden');

        const targetViewKey = pendingOpenView || 'oraculo';
        pendingOpenView = '';
        setTimeout(() => {
            if (typeof window.__ordemOpenToolByKey === 'function') {
                window.__ordemOpenToolByKey(targetViewKey);
            }
        }, 0);
    }

    function openAuthGateForUnlock(opts = {}) {
        trackAppFunnelEvent('AuthGateOpen', { source: opts.source || 'unlock_tool' });
        pendingPostAuthAction = typeof opts.onUnlocked === 'function' ? opts.onUnlocked : null;
        lockAppWithAuthGate('demo', {
            allowGuestClose: state.isGuestPreview,
            customKicker: opts.kicker,
            customTitle: opts.title,
            customSubtitle: opts.subtitle,
            customBtnLabel: opts.btnLabel
        });
    }

    function lockAppWithAuthGate(targetView = 'demo', opts = null) {
        document.documentElement.classList.remove('auth-pre-check');
        const appContainer = document.getElementById('app');
        const gateOverlay = document.getElementById('authGateOverlay');
        const authCard = gateOverlay ? gateOverlay.querySelector('.auth-gate-card') : null;
        const viewDemo = document.getElementById('authViewDemo');
        const viewLogin = document.getElementById('authViewLogin');
        const viewActivate = document.getElementById('authViewActivate');
        const emailNotice = document.getElementById('authEmailNotice');

        const tabDemo = document.getElementById('btnAuthTabDemo');
        const tabLogin = document.getElementById('btnAuthTabLogin');
        const tabActivate = document.getElementById('btnAuthTabActivate');
        const navTabs = document.getElementById('authNavTabs');
        const gateKicker = document.getElementById('authGateKicker');
        const gateTitle = document.getElementById('authGateTitle');
        const btnCloseGuest = document.getElementById('btnCloseGuestGate');
        const demoSubtitle = document.querySelector('#authViewDemo .auth-subtitle');
        const demoSubmitSpan = document.querySelector('#btnAuthDemoSubmit span');

        const hasExplicitAllow = !!(opts && typeof opts.allowGuestClose === 'boolean');
        const allowClose = hasExplicitAllow
            ? (opts.allowGuestClose && state.isGuestPreview)
            : !!state.isGuestPreview;
        if (hasExplicitAllow && !opts.allowGuestClose) state.isGuestPreview = false;
        if (btnCloseGuest) btnCloseGuest.classList.toggle('hidden', !allowClose);

        document.documentElement.classList.remove('auth-pre-check');
        if (appContainer) appContainer.classList.add('auth-locked');
        if (gateOverlay) {
            gateOverlay.classList.remove('hidden');
            gateOverlay.scrollTop = 0;
        }

        let viewName = 'demo';
        if (targetView === true || targetView === 'activate') viewName = 'activate';
        else if (targetView === false || targetView === 'login') viewName = 'login';
        else if (targetView === 'demo') viewName = 'demo';

        if (viewDemo) viewDemo.classList.add('hidden');
        if (viewLogin) viewLogin.classList.add('hidden');
        if (viewActivate) viewActivate.classList.add('hidden');

        [tabDemo, tabLogin, tabActivate].forEach(t => t && t.classList.remove('active'));

        if (viewName === 'activate') {
            if (authCard) authCard.classList.remove('auth-mode-demo');
            if (navTabs) navTabs.classList.remove('hidden');
            if (viewActivate) viewActivate.classList.remove('hidden');
            if (tabActivate) tabActivate.classList.add('active');
            if (emailNotice) emailNotice.classList.remove('hidden');
            if (gateKicker) gateKicker.innerHTML = '<i class="fa-solid fa-shield-halved"></i> PORTAL OFICIAL DA ORDEM';
            if (gateTitle) gateTitle.textContent = 'Acesso à Ordem Oculta';
        } else if (viewName === 'login') {
            if (authCard) authCard.classList.remove('auth-mode-demo');
            if (navTabs) navTabs.classList.remove('hidden');
            if (viewLogin) viewLogin.classList.remove('hidden');
            if (tabLogin) tabLogin.classList.add('active');
            if (emailNotice) emailNotice.classList.remove('hidden');
            if (gateKicker) gateKicker.innerHTML = '<i class="fa-solid fa-shield-halved"></i> PORTAL OFICIAL DA ORDEM';
            if (gateTitle) gateTitle.textContent = 'Acesso à Ordem Oculta';
        } else {
            if (authCard) authCard.classList.add('auth-mode-demo');
            if (navTabs) navTabs.classList.add('hidden');
            if (viewDemo) viewDemo.classList.remove('hidden');
            if (tabDemo) tabDemo.classList.add('active');
            if (emailNotice) emailNotice.classList.add('hidden');
            if (gateKicker) {
                gateKicker.innerHTML = (opts && opts.customKicker)
                    ? `<i class="fa-solid fa-bolt"></i> ${escapeHtml(opts.customKicker)}`
                    : '<i class="fa-solid fa-bolt"></i> ACESSO GRATUITO LIBERADO';
            }
            if (gateTitle) {
                gateTitle.textContent = (opts && opts.customTitle)
                    ? opts.customTitle
                    : 'Libere Sua Leitura Grátis do Oráculo';
            }
            if (demoSubtitle) {
                demoSubtitle.textContent = (opts && opts.customSubtitle)
                    ? opts.customSubtitle
                    : 'Digite seu e-mail e WhatsApp para testar grátis agora (sem senha e sem cartão):';
            }
            if (demoSubmitSpan) {
                demoSubmitSpan.textContent = (opts && opts.customBtnLabel)
                    ? opts.customBtnLabel
                    : 'ABRIR APP E TESTAR GRÁTIS ⚡';
            }
        }
    }

    let pendingOpenView = '';

    function isInAppWebView() {
        const ua = navigator.userAgent || navigator.vendor || window.opera || '';
        return /Instagram|FBAN|FBAV|FB_IAB|FBIOS|Messenger|Line\/|TikTok|BytedanceWebview|Musical_ly|Snapchat|Twitter|wv\)/i.test(ua);
    }

    function isAndroidDevice() {
        return /Android/i.test(navigator.userAgent || '');
    }

    function isIOSDevice() {
        return /iPhone|iPad|iPod/i.test(navigator.userAgent || '');
    }

    function buildChromeIntentUrl(viewKey) {
        const dest = new URL(window.location.href);
        dest.hash = '';
        dest.searchParams.delete('ht');
        dest.searchParams.delete('open_view');
        if (viewKey) dest.searchParams.set('open_view', viewKey);
        const tok = (localStorage.getItem('ordem_auth_token') || '').trim();
        if (tok.length >= 16) dest.searchParams.set('ht', tok);
        try {
            const vtS = JSON.parse(localStorage.getItem('vt_state') || 'null') || {};
            const getCk = (n) => {
                const hit = document.cookie.split('; ').find((c) => c.startsWith(n + '='));
                return hit ? decodeURIComponent(hit.slice(n.length + 1)) : '';
            };
            const sid = (window.VT && window.VT.sid) || vtS.sid || getCk('vt_sid') || '';
            if (/^vt_[a-zA-Z0-9_-]{6,64}$/.test(sid)) dest.searchParams.set('vt_sid', sid);
            const fbp = (window.VT && window.VT.fbp) || vtS.fbp || getCk('_fbp') || '';
            if (/^fb\.1\.\d+\.\d+$/.test(fbp)) dest.searchParams.set('vt_fbp', fbp);
        } catch (eVt) {}
        return (
            'intent://' + dest.host + dest.pathname + dest.search +
            '#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=' +
            encodeURIComponent(dest.toString()) + ';end;'
        );
    }

    function setupWebViewEscapeBanners() {
        if (!isInAppWebView()) return;
        const banners = [
            document.getElementById('webviewProfileEvalBanner'),
            document.getElementById('webviewDesfBanner')
        ].filter(Boolean);

        const android = isAndroidDevice();
        banners.forEach((banner) => {
            const viewKey = banner.dataset.webviewView || '';
            const isCompact = banner.classList.contains('webview-escape-compact');
            const isSubtle = banner.classList.contains('webview-escape-subtle');

            if (android) {
                if (isSubtle) {
                    banner.innerHTML = `
                        <div class="webview-subtle-row">
                            <span class="webview-subtle-text"><i class="fa-brands fa-chrome"></i> Galeria travou no Instagram?</span>
                            <button type="button" class="webview-chrome-btn webview-chrome-link" data-hm-label="Abrir no Chrome (Upload)">Abrir no Chrome</button>
                        </div>
                    `;
                } else if (isCompact) {
                    banner.innerHTML = `
                        <p class="webview-escape-body">Navegador interno do Instagram detectado. Abra no Chrome para liberar o login Google (1 clique) e enviar prints sem travar:</p>
                        <button type="button" class="webview-chrome-btn" data-hm-label="Abrir no Chrome (Auth)">
                            <i class="fa-brands fa-chrome"></i>
                            <span>Abrir no Chrome (Recomendado)</span>
                        </button>
                    `;
                } else {
                    banner.innerHTML = `
                        <div class="webview-escape-head">
                            <i class="fa-solid fa-triangle-exclamation"></i>
                            <strong>Galeria travou ou marcou dezenas de fotos?</strong>
                        </div>
                        <p class="webview-escape-body">O navegador interno do Instagram limita a galeria do Android. Abra no Chrome em 1 toque para enviar seu print normal (você continua logado):</p>
                        <button type="button" class="webview-chrome-btn" data-hm-label="Abrir no Chrome (Upload)">
                            <i class="fa-brands fa-chrome"></i>
                            <span>Abrir no Chrome e enviar print</span>
                        </button>
                        <p class="webview-escape-tip">Ou, se preferir ficar aqui, toque em «Permitir todas» quando o Instagram pedir acesso às fotos.</p>
                    `;
                }
                const btn = banner.querySelector('.webview-chrome-btn');
                if (btn) {
                    btn.addEventListener('click', () => {
                        triggerHaptic(20);
                        window.location.href = buildChromeIntentUrl(viewKey);
                    });
                }
            } else {
                const iosHint = isIOSDevice() ? 'iPhone' : 'navegador';
                if (isSubtle) {
                    banner.innerHTML = `
                        <div class="webview-subtle-row">
                            <span class="webview-subtle-text"><i class="fa-solid fa-compass"></i> Galeria travou? Toque nos <strong>3 pontinhos (⋯)</strong> → <strong>Abrir no navegador</strong>.</span>
                        </div>
                    `;
                } else {
                    banner.innerHTML = `
                        <div class="webview-escape-head">
                            <i class="fa-solid fa-compass"></i>
                            <strong>Dica para enviar prints sem travar</strong>
                        </div>
                        <p class="webview-escape-body">No navegador do Instagram (${iosHint}) a galeria pode falhar. Toque nos <strong>3 pontinhos (⋯)</strong> no canto superior direito e escolha <strong>«Abrir no navegador»</strong>.</p>
                    `;
                }
            }

            banner.classList.remove('hidden');
        });
    }

    function unlockAppForMember(token, member) {
        if (token) {
            localStorage.setItem('ordem_auth_token', token);
        }
        if (member) {
            applyMemberEntitlements(member);
        }
        state.isGuestPreview = false;
        syncGuestHeaderUI(false);
        const btnCloseGuest = document.getElementById('btnCloseGuestGate');
        if (btnCloseGuest) btnCloseGuest.classList.add('hidden');

        document.documentElement.classList.remove('auth-pre-check');
        const appContainer = document.getElementById('app');
        const gateOverlay = document.getElementById('authGateOverlay');
        if (gateOverlay) gateOverlay.classList.add('hidden');
        if (appContainer) appContainer.classList.remove('auth-locked');
        if (typeof updateRestoreLastScanBar === 'function') updateRestoreLastScanBar();

        if (typeof pendingPostAuthAction === 'function') {
            const fn = pendingPostAuthAction;
            pendingPostAuthAction = null;
            pendingOpenView = '';
            setTimeout(() => fn(), 120);
            return;
        }
        if (pendingOpenView) {
            const targetViewKey = pendingOpenView;
            pendingOpenView = '';
            setTimeout(() => {
                if (typeof window.__ordemOpenToolByKey === 'function') {
                    window.__ordemOpenToolByKey(targetViewKey);
                }
            }, 0);
        }
    }

    function setupMemberAuthGate() {
        const gateOverlay = document.getElementById('authGateOverlay');
        const tabDemo = document.getElementById('btnAuthTabDemo');
        const tabLogin = document.getElementById('btnAuthTabLogin');
        const tabActivate = document.getElementById('btnAuthTabActivate');

        const demoForm = document.getElementById('authDemoForm');
        const btnToggleManualDemo = document.getElementById('btnToggleManualDemo');
        const iconToggleManualDemo = document.getElementById('iconToggleManualDemo');
        const loginForm = document.getElementById('authLoginForm');

        if (btnToggleManualDemo && demoForm) {
            btnToggleManualDemo.addEventListener('click', () => {
                const isHidden = demoForm.classList.contains('hidden');
                demoForm.classList.toggle('hidden', !isHidden);
                btnToggleManualDemo.setAttribute('aria-expanded', isHidden ? 'true' : 'false');
                if (iconToggleManualDemo) {
                    iconToggleManualDemo.style.transform = isHidden ? 'rotate(180deg)' : 'rotate(0deg)';
                }
                if (isHidden) {
                    const emailInput = document.getElementById('authDemoEmail');
                    if (emailInput) setTimeout(() => emailInput.focus(), 60);
                }
            });
        }
        const activateForm = document.getElementById('authActivateForm');

        const btnGotoActivate = document.getElementById('btnGotoActivate');
        const btnBackToLogin = document.getElementById('btnBackToLogin');
        const btnDemoGotoLogin = document.getElementById('btnDemoGotoLogin');
        const btnLogout = document.getElementById('btnMemberLogout');
        const btnHeaderGuestLogin = document.getElementById('btnHeaderGuestLogin');
        const btnCloseGuestGate = document.getElementById('btnCloseGuestGate');

        if (btnHeaderGuestLogin) {
            btnHeaderGuestLogin.addEventListener('click', () => {
                triggerHaptic(15);
                pendingPostAuthAction = null;
                lockAppWithAuthGate('login', { allowGuestClose: true });
            });
        }
        if (btnCloseGuestGate) {
            btnCloseGuestGate.addEventListener('click', () => {
                triggerHaptic(12);
                stopPolling();
                pendingPostAuthAction = null;
                document.documentElement.classList.remove('auth-pre-check');
                const appContainer = document.getElementById('app');
                if (gateOverlay) gateOverlay.classList.add('hidden');
                if (appContainer) appContainer.classList.remove('auth-locked');
            });
        }
        if (gateOverlay) {
            gateOverlay.addEventListener('click', (e) => {
                if (e.target === gateOverlay && state.isGuestPreview && btnCloseGuestGate && !btnCloseGuestGate.classList.contains('hidden')) {
                    btnCloseGuestGate.click();
                }
            });
        }

        const demoErrBox = document.getElementById('authDemoError');
        const loginErrBox = document.getElementById('authLoginError');
        const actErrBox = document.getElementById('authActivateError');
        const pollingBox = document.getElementById('authPollingBox');
        const pollingTimerEl = document.getElementById('authPollingTimer');

        // Drawer de Perfil
        const btnOpenProfile = document.getElementById('btnOpenProfileDrawer');
        const drawerModal = document.getElementById('profileDrawerModal');
        const btnCloseProfile = document.getElementById('btnCloseProfileDrawer');
        const overlayProfile = document.getElementById('profileDrawerOverlay');
        const btnProfileUpgrade = document.getElementById('profileDrawerBtnUpgrade');
        const btnProfileLogout = document.getElementById('profileDrawerBtnLogout');

        function openProfileDrawer() {
            if (drawerModal) drawerModal.classList.remove('hidden');
        }
        function closeProfileDrawer() {
            if (drawerModal) drawerModal.classList.add('hidden');
        }

        if (btnOpenProfile) btnOpenProfile.addEventListener('click', openProfileDrawer);
        if (btnCloseProfile) btnCloseProfile.addEventListener('click', closeProfileDrawer);
        if (overlayProfile) overlayProfile.addEventListener('click', closeProfileDrawer);

        if (btnProfileUpgrade) {
            btnProfileUpgrade.addEventListener('click', () => {
                closeProfileDrawer();
                const planosNavBtn = document.querySelector('.bottom-nav .nav-item[data-tab="tab-protocolos"]');
                if (planosNavBtn) {
                    planosNavBtn.click();
                } else {
                    const paywallModal = document.getElementById('paywallLockModal');
                    if (paywallModal) paywallModal.classList.remove('hidden');
                }
            });
        }

        if (btnProfileLogout) {
            btnProfileLogout.addEventListener('click', () => {
                closeProfileDrawer();
                localStorage.removeItem('ordem_auth_token');
                lockAppWithAuthGate('login');
                showToast('Sessão encerrada com segurança.');
            });
        }

        let pollingTimerId = null;
        let countdownIntervalId = null;

        function stopPolling() {
            if (pollingTimerId) {
                clearTimeout(pollingTimerId);
                pollingTimerId = null;
            }
            if (countdownIntervalId) {
                clearInterval(countdownIntervalId);
                countdownIntervalId = null;
            }
            if (pollingBox) pollingBox.classList.add('hidden');
        }

        function showAuthError(box, msg) {
            if (!box) return;
            if (!msg) {
                box.textContent = '';
                box.classList.add('hidden');
            } else {
                box.textContent = msg;
                box.classList.remove('hidden');
            }
        }

        // =====================================================================
        // GOOGLE ONE-TAP & SIGN-IN (1 CLIQUE) + DETECÇÃO DE WEBVIEW (IG/FB)
        // =====================================================================
        function hideGoogleAuthWrappers() {
            const gLoginWrap = document.getElementById('authGoogleLoginWrap');
            const gActWrap = document.getElementById('authGoogleActivateWrap');
            if (gLoginWrap) gLoginWrap.classList.add('hidden');
            if (gActWrap) gActWrap.classList.add('hidden');
        }

        function setupGoogleAuth() {
            if (isInAppWebView()) {
                hideGoogleAuthWrappers();
                return;
            }

            const clientId = '24987514921-tvlgolv7ommioi52qhobg693bpgq10dc.apps.googleusercontent.com';

            async function handleGoogleCredential(response) {
                if (!response || !response.credential) return;
                showToast('Autenticando com o Google...');
                try {
                    const res = await fetch(getAuthApiUrl('auth-google'), {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ credential: response.credential })
                    });
                    const data = await res.json().catch(() => ({}));
                    if (res.ok && data.success && data.token) {
                        unlockAppForMember(data.token, data.member);
                        if (data.member && (data.member.is_demo || data.member.plan === 'demo')) {
                            const dqG = data.member.demo_quotas || null;
                            captureVeroTrackLead(demoQuotasUsedAny(dqG) ? 'tested_app' : 'captured', { auth_method: 'google' }, { email: data.member.email, name: data.member.name, demo_quotas: dqG });
                            trackDemoLead('google', { email: data.member.email, name: data.member.name });
                        }
                        showToast('⚡ Acesso liberado via Google! Bem-vindo à Ordem.');
                    } else if (data.demo_expired) {
                        const errMsg = data.error || 'Sua consulta de degustação com esta conta Google já foi concluída.';
                        showAuthError(demoErrBox, errMsg);
                        showAuthError(loginErrBox, errMsg);
                        showAuthError(actErrBox, errMsg);
                    } else {
                        const errMsg = data.error || 'Não foi possível entrar com o Google.';
                        showAuthError(demoErrBox, errMsg);
                        showAuthError(loginErrBox, errMsg);
                        showAuthError(actErrBox, errMsg);
                    }
                } catch (e) {
                    const errMsg = 'Falha de conexão com o servidor.';
                    showAuthError(demoErrBox, errMsg);
                    showAuthError(loginErrBox, errMsg);
                    showAuthError(actErrBox, errMsg);
                }
            }

            let gsiAttempts = 0;
            function tryRenderGoogle() {
                if (!window.google || !window.google.accounts || !window.google.accounts.id) {
                    gsiAttempts++;
                    if (gsiAttempts >= 20) {
                        hideGoogleAuthWrappers();
                        return;
                    }
                    setTimeout(tryRenderGoogle, 300);
                    return;
                }
                try {
                    window.google.accounts.id.initialize({
                        client_id: clientId,
                        callback: handleGoogleCredential,
                        auto_select: false,
                        cancel_on_tap_outside: true
                    });

                    const slotLogin = document.getElementById('googleSignInBtnLogin');
                    if (slotLogin) {
                        const loginW = Math.min(310, Math.max(220, (slotLogin.parentElement?.clientWidth || 300) - 8));
                        slotLogin.innerHTML = '';
                        window.google.accounts.id.renderButton(slotLogin, {
                            theme: 'filled_black',
                            size: 'large',
                            text: 'signin_with',
                            shape: 'pill',
                            width: loginW,
                            logo_alignment: 'left'
                        });
                    }

                    const slotActivate = document.getElementById('googleSignInBtnActivate');
                    if (slotActivate) {
                        const actW = Math.min(310, Math.max(220, (slotActivate.parentElement?.clientWidth || 300) - 8));
                        slotActivate.innerHTML = '';
                        window.google.accounts.id.renderButton(slotActivate, {
                            theme: 'filled_black',
                            size: 'large',
                            text: 'continue_with',
                            shape: 'pill',
                            width: actW,
                            logo_alignment: 'left'
                        });
                    }
                } catch (err) {
                    console.warn('Google GSI render error:', err);
                    hideGoogleAuthWrappers();
                }
            }

            tryRenderGoogle();
        }

        setupGoogleAuth();

        // Navegação das Abas Superiores
        if (tabDemo) {
            tabDemo.addEventListener('click', () => {
                stopPolling();
                showAuthError(demoErrBox, '');
                showAuthError(loginErrBox, '');
                showAuthError(actErrBox, '');
                lockAppWithAuthGate('demo');
            });
        }
        if (tabLogin) {
            tabLogin.addEventListener('click', () => {
                stopPolling();
                showAuthError(demoErrBox, '');
                showAuthError(loginErrBox, '');
                showAuthError(actErrBox, '');
                lockAppWithAuthGate('login');
            });
        }
        if (tabActivate) {
            tabActivate.addEventListener('click', () => {
                stopPolling();
                showAuthError(demoErrBox, '');
                showAuthError(loginErrBox, '');
                showAuthError(actErrBox, '');
                lockAppWithAuthGate('activate');
            });
        }

        const urlParams = new URLSearchParams(window.location.search);
        const didExplicitReset = urlParams.get('sair') === '1' || urlParams.get('reset') === '1' || urlParams.get('logout') === '1';
        if (didExplicitReset) {
            try {
                Object.keys(localStorage).forEach(k => {
                    if (k.startsWith('ordem_')) localStorage.removeItem(k);
                });
            } catch (eReset) {}
        }
        const handoffToken = didExplicitReset ? '' : (urlParams.get('ht') || '').trim();
        pendingOpenView = (urlParams.get('open_view') || '').trim();
        if (handoffToken.length >= 16) {
            try { localStorage.setItem('ordem_auth_token', handoffToken); } catch (e) {}
        }
        if (didExplicitReset || urlParams.has('ht') || urlParams.has('open_view') || urlParams.has('vt_sid') || urlParams.has('vt_fbp') || urlParams.has('from_sales')) {
            try {
                const cleanUrl = new URL(window.location.href);
                ['sair', 'reset', 'logout', 'ht', 'open_view', 'vt_sid', 'vt_fbp', 'from_sales'].forEach(p => cleanUrl.searchParams.delete(p));
                window.history.replaceState({}, document.title, cleanUrl.pathname + cleanUrl.search + cleanUrl.hash);
            } catch (e) {}
        }
        const refLower = (document.referrer || '').toLowerCase();
        const fromSalesPage = refLower.includes('/ordem');
        const isDemoUrl = urlParams.get('demo') === '1' || urlParams.get('teste') === '1' || fromSalesPage;
        const isFirstAccessUrl = urlParams.get('acesso') === '1' || urlParams.get('primeiro_acesso') === '1';
        const prefillEmail = (urlParams.get('email') || '').trim();

        if (prefillEmail) {
            const loginEmailEl = document.getElementById('authLoginEmail');
            const actEmailEl = document.getElementById('authActivateEmail');
            const demoEmailEl = document.getElementById('authDemoEmail');
            if (loginEmailEl) loginEmailEl.value = prefillEmail;
            if (actEmailEl) actEmailEl.value = prefillEmail;
            if (demoEmailEl) demoEmailEl.value = prefillEmail;
            if (demoForm) demoForm.classList.remove('hidden');
        }

        if (btnGotoActivate) {
            btnGotoActivate.addEventListener('click', () => {
                stopPolling();
                showAuthError(loginErrBox, '');
                showAuthError(actErrBox, '');
                const loginEmailVal = (document.getElementById('authLoginEmail')?.value || '').trim();
                const actEmailEl = document.getElementById('authActivateEmail');
                if (loginEmailVal && actEmailEl && !actEmailEl.value) {
                    actEmailEl.value = loginEmailVal;
                }
                lockAppWithAuthGate('activate');
            });
        }

        if (btnBackToLogin) {
            btnBackToLogin.addEventListener('click', () => {
                stopPolling();
                showAuthError(loginErrBox, '');
                showAuthError(actErrBox, '');
                lockAppWithAuthGate('login');
            });
        }

        if (btnDemoGotoLogin) {
            btnDemoGotoLogin.addEventListener('click', () => {
                stopPolling();
                showAuthError(demoErrBox, '');
                showAuthError(loginErrBox, '');
                showAuthError(actErrBox, '');
                const demoEmailVal = (document.getElementById('authDemoEmail')?.value || '').trim();
                const loginEmailEl = document.getElementById('authLoginEmail');
                if (demoEmailVal && loginEmailEl && !loginEmailEl.value) {
                    loginEmailEl.value = demoEmailVal;
                }
                lockAppWithAuthGate('login');
            });
        }

        if (btnLogout) {
            btnLogout.addEventListener('click', () => {
                stopPolling();
                localStorage.removeItem('ordem_auth_token');
                lockAppWithAuthGate('login');
                showToast('Sessão encerrada com segurança.');
            });
        }

        // Submissão do Cadastro Demo (Acesso Instantâneo Só com E-mail)
        if (demoForm) {
            demoForm.addEventListener('submit', async (e) => {
                e.preventDefault();
                showAuthError(demoErrBox, '');
                const email = (document.getElementById('authDemoEmail')?.value || '').trim().toLowerCase();
                const phone = (document.getElementById('authDemoPhone')?.value || '').replace(/\D+/g, '');
                const submitBtn = document.getElementById('btnAuthDemoSubmit');
                const submitSpan = submitBtn ? submitBtn.querySelector('span') : null;
                const origLabel = submitSpan ? submitSpan.textContent : '';

                if (!email || !email.includes('@')) {
                    showAuthError(demoErrBox, 'Digite um e-mail válido para iniciar seu teste gratuito.');
                    return;
                }

                if (phone) {
                    localStorage.setItem('ordem_vip_phone', phone);
                }

                if (submitBtn) submitBtn.disabled = true;
                if (submitSpan) submitSpan.textContent = 'Liberando seu acesso...';
                try {
                    const res = await fetch(getAuthApiUrl('auth-register-demo'), {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ email, phone: phone || undefined, quick_email: true })
                    });
                    const data = await res.json().catch(() => ({}));
                    if (res.ok && data.success && data.token) {
                        unlockAppForMember(data.token, data.member);
                        if (data.member && (data.member.is_demo || data.member.plan === 'demo')) {
                            const dqM = data.member.demo_quotas || null;
                            captureVeroTrackLead(demoQuotasUsedAny(dqM) ? 'tested_app' : 'captured', { auth_method: 'quick_email' }, { email: data.member.email || email, name: data.member.name || '', phone: phone || data.member.phone || '', demo_quotas: dqM });
                            trackDemoLead('quick_email', { email: data.member.email || email, name: data.member.name || '', phone: phone || data.member.phone || '' });
                        }
                        showToast('⚡ Acesso liberado! Sua leitura gratuita no Oráculo está pronta.');
                    } else if (data.demo_expired) {
                        showAuthError(demoErrBox, data.error || 'Sua consulta de Iniciação Gratuita já foi utilizada.');
                        setTimeout(() => {
                            const loginEmailEl = document.getElementById('authLoginEmail');
                            if (loginEmailEl) loginEmailEl.value = email;
                            lockAppWithAuthGate('login');
                        }, 2200);
                    } else if (data.is_paid_member) {
                        showAuthError(demoErrBox, data.error || 'Este e-mail já é um Membro Oficial! Redirecionando...');
                        setTimeout(() => {
                            const loginEmailEl = document.getElementById('authLoginEmail');
                            if (loginEmailEl) loginEmailEl.value = email;
                            lockAppWithAuthGate('login');
                        }, 1800);
                    } else {
                        showAuthError(demoErrBox, data.error || 'Não foi possível iniciar o teste gratuito. Tente novamente.');
                    }
                } catch (err) {
                    showAuthError(demoErrBox, 'Erro de conexão com o servidor. Tente novamente.');
                } finally {
                    if (submitBtn) submitBtn.disabled = false;
                    if (submitSpan && origLabel) submitSpan.textContent = origLabel;
                }
            });
        }

        // Submissão do Login (E-mail + Senha)
        if (loginForm) {
            loginForm.addEventListener('submit', async (e) => {
                e.preventDefault();
                showAuthError(loginErrBox, '');
                const email = (document.getElementById('authLoginEmail')?.value || '').trim().toLowerCase();
                const password = (document.getElementById('authLoginPassword')?.value || '').trim();
                const submitBtn = document.getElementById('btnAuthLoginSubmit');

                if (!email || !password) {
                    showAuthError(loginErrBox, 'Preencha seu e-mail e sua senha.');
                    return;
                }

                if (submitBtn) submitBtn.disabled = true;
                try {
                    const res = await fetch(getAuthApiUrl('auth-login'), {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ email, password })
                    });
                    const data = await res.json().catch(() => ({}));
                    if (res.ok && data.success && data.token) {
                        unlockAppForMember(data.token, data.member);
                        showToast('Bem-vindo de volta à Ordem Oculta!');
                    } else {
                        showAuthError(loginErrBox, data.error || 'Não foi possível entrar. Verifique seu e-mail e senha.');
                    }
                } catch (err) {
                    showAuthError(loginErrBox, 'Erro de conexão com o servidor. Tente novamente.');
                } finally {
                    if (submitBtn) submitBtn.disabled = false;
                }
            });
        }

        // Submissão da Ativação Pós-Compra (?acesso=1) com Polling Automático de até 30s
        if (activateForm) {
            activateForm.addEventListener('submit', async (e) => {
                e.preventDefault();
                stopPolling();
                showAuthError(actErrBox, '');

                const email = (document.getElementById('authActivateEmail')?.value || '').trim().toLowerCase();
                const password = (document.getElementById('authActivatePassword')?.value || '').trim();
                const submitBtn = document.getElementById('btnAuthActivateSubmit');

                if (!email || !email.includes('@')) {
                    showAuthError(actErrBox, 'Digite o e-mail válido usado na compra da Kiwify.');
                    return;
                }
                if (password.length < 4) {
                    showAuthError(actErrBox, 'Crie uma senha com pelo menos 4 caracteres.');
                    return;
                }

                if (submitBtn) submitBtn.disabled = true;

                let attempts = 0;
                const maxAttempts = 10; // 10 tentativas x 3s = 30 segundos
                let secondsLeft = 30;

                async function attemptActivation() {
                    attempts++;
                    try {
                        const res = await fetch(getAuthApiUrl('auth-activate'), {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ email, password })
                        });
                        const data = await res.json().catch(() => ({}));

                        if (res.ok && data.success && data.token) {
                            stopPolling();
                            if (submitBtn) submitBtn.disabled = false;
                            // Limpa ?acesso=1 da URL após ativar
                            try {
                                const cleanUrl = window.location.pathname;
                                window.history.replaceState({}, document.title, cleanUrl);
                            } catch (eUrl) {}
                            unlockAppForMember(data.token, data.member);
                            showToast('Pagamento confirmado! Seu acesso e créditos foram liberados.');
                            return;
                        }

                        if (data.pending_webhook) {
                            if (attempts === 1) {
                                if (pollingBox) pollingBox.classList.remove('hidden');
                                if (pollingTimerEl) pollingTimerEl.textContent = String(secondsLeft);
                                countdownIntervalId = setInterval(() => {
                                    secondsLeft = Math.max(0, secondsLeft - 1);
                                    if (pollingTimerEl) pollingTimerEl.textContent = String(secondsLeft);
                                }, 1000);
                            }

                            if (attempts <= maxAttempts) {
                                pollingTimerId = setTimeout(attemptActivation, 3000);
                                return;
                            } else {
                                stopPolling();
                                if (submitBtn) submitBtn.disabled = false;
                                showAuthError(
                                    actErrBox,
                                    'Ainda não localizamos um pagamento aprovado para "' + email + '" na Kiwify. Verifique se digitou exatamente o mesmo e-mail da compra e tente novamente.'
                                );
                                return;
                            }
                        }

                        // Outro erro (ex: já ativado com outra senha ou assinatura revogada)
                        stopPolling();
                        if (submitBtn) submitBtn.disabled = false;
                        showAuthError(actErrBox, data.error || 'Não foi possível ativar o acesso.');
                    } catch (err) {
                        stopPolling();
                        if (submitBtn) submitBtn.disabled = false;
                        showAuthError(actErrBox, 'Falha de conexão ao verificar na Kiwify. Toque em Ativar novamente.');
                    }
                }

                await attemptActivation();
            });
        }

        let initialView = 'demo';
        if (isFirstAccessUrl) initialView = 'activate';
        else if (urlParams.get('login') === '1') initialView = 'login';

        // Verifica sessão existente ao abrir o app
        const savedToken = localStorage.getItem('ordem_auth_token') || '';
        if (!savedToken) {
            if (initialView === 'demo') enterGuestPreviewMode();
            else lockAppWithAuthGate(initialView);
            return;
        }

        // Se tiver token salvo, valida no backend se a assinatura continua ativa
        (async () => {
            try {
                const res = await fetch(getAuthApiUrl('auth-session'), {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${savedToken}`
                    },
                    body: JSON.stringify({ auth_token: savedToken })
                });
                const data = await res.json().catch(() => ({}));
                if (res.ok && data.success && data.authenticated) {
                    unlockAppForMember(savedToken, data.member);
                } else {
                    ['ordem_auth_token', 'ordem_vip_email', 'ordem_vip_name', 'ordem_vip_phone', 'ordem_vip_rank', 'ordem_is_demo', 'ordem_demo_quotas', 'ordem_flash_offer', 'ordem_last_oracle_scan', 'ordem_activity_history'].forEach((k) => {
                        try { localStorage.removeItem(k); } catch (eLs) {}
                    });
                    if (initialView === 'demo') enterGuestPreviewMode();
                    else lockAppWithAuthGate(initialView);
                }
            } catch (err) {
                if (initialView === 'demo') enterGuestPreviewMode();
                else lockAppWithAuthGate(initialView);
            }
        })();
    }

    // Setup da Home (Hub) e Navegação entre as 3 Ferramentas
    function setupHubHomeAndViews() {
        const hubTabBtns = document.querySelectorAll('.hub-tab-btn');
        const toolsList = document.getElementById('hubToolsList');
        const historyList = document.getElementById('hubHistoryList');
        const viewHub = document.getElementById('view-hub');
        const viewOraculo = document.getElementById('view-oraculo');
        const viewCoach = document.getElementById('view-coach');
        const viewDesfibrilador = document.getElementById('view-desfibrilador');
        const viewFriendzone = document.getElementById('view-friendzone');
        const viewProfileEval = document.getElementById('view-profile-eval');
        const toolViews = [viewHub, viewOraculo, viewCoach, viewDesfibrilador, viewFriendzone, viewProfileEval];

        function trackAppToolEvent(eventName, toolKey, extraProps) {
            try {
                if (window.VT && typeof window.VT.track === 'function') {
                    window.VT.track(eventName, Object.assign({ page: 'app', tool: toolKey }, extraProps || {}), { immediate: true });
                }
            } catch (e) {}
        }

        const VIEW_TO_TOOL_KEY = {
            'view-oraculo': 'oraculo',
            'view-coach': 'coach',
            'view-desfibrilador': 'desfibrilador',
            'view-friendzone': 'friendzone',
            'view-profile-eval': 'profile_eval'
        };

        function switchToolView(activePane) {
            triggerHaptic(20);
            toolViews.forEach(v => {
                if (v) v.classList.add('hidden');
            });
            if (activePane) activePane.classList.remove('hidden');
            window.scrollTo({ top: 0, behavior: 'smooth' });

            const paneId = activePane && activePane.id ? activePane.id : '';
            if (window.VT && typeof window.VT.setHeatmapPage === 'function') {
                window.VT.setHeatmapPage(paneId === 'view-profile-eval' ? 'profile_eval' : 'app');
            }
            const toolKey = VIEW_TO_TOOL_KEY[paneId];
            if (toolKey) {
                trackAppToolEvent('AppToolOpen', toolKey);
                if (toolKey === 'profile_eval') {
                    captureVeroTrackLead('captured', { opened_profile_eval: true, last_opened_tool: 'profile_eval' });
                }
            }
        }

        // Renderiza o histórico consolidado na aba "Histórico" do Hub
        function renderHubHistory() {
            if (!historyList) return;
            let items = [];
            try {
                items = JSON.parse(localStorage.getItem('ordem_activity_history') || '[]');
            } catch (e) {
                items = [];
            }

            if (!Array.isArray(items) || items.length === 0) {
                historyList.innerHTML = `
                    <div class="history-empty">
                        <i class="fa-regular fa-folder-open"></i>
                        <p>Nenhuma análise salva no histórico recente.</p>
                    </div>
                `;
                return;
            }

            let html = `
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px; padding:0 4px;">
                    <span style="font-size:12px; color:#94a3b8; font-weight:700; letter-spacing:0.5px;">ÚLTIMAS CONSULTAS SALVAS (${items.length})</span>
                    <button id="btnClearHubHistory" style="background:none; border:none; color:#ef4444; font-size:12px; font-weight:700; cursor:pointer;">
                        <i class="fa-solid fa-trash-can"></i> Limpar
                    </button>
                </div>
                <div style="display:flex; flex-direction:column; gap:10px;">
            `;

            items.forEach((item) => {
                html += `
                    <div class="hub-history-card" data-target-view="${item.viewId || 'view-coach'}" style="background:rgba(17,17,22,0.92); border:1px solid rgba(255,255,255,0.08); border-radius:14px; padding:14px 16px; cursor:pointer; transition:all 0.2s ease;">
                        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px;">
                            <span style="font-size:10px; font-weight:800; padding:3px 8px; border-radius:99px; background:rgba(245,158,11,0.15); color:#fbbf24; letter-spacing:0.6px;">${escapeHtml(item.tool || 'CONSULTA')}</span>
                            <span style="font-size:11px; color:#64748b;">${escapeHtml(item.time || 'Recente')}</span>
                        </div>
                        <p style="font-size:13px; color:#e2e8f0; font-weight:600; margin:0 0 4px; line-height:1.4;">${escapeHtml(item.prompt || '')}</p>
                        <p style="font-size:12px; color:#94a3b8; margin:0; line-height:1.4; display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden;">${escapeHtml(item.reply || '')}</p>
                    </div>
                `;
            });

            html += `</div>`;
            historyList.innerHTML = html;

            const btnClear = historyList.querySelector('#btnClearHubHistory');
            if (btnClear) {
                btnClear.addEventListener('click', (e) => {
                    e.stopPropagation();
                    localStorage.removeItem('ordem_activity_history');
                    renderHubHistory();
                    showToast('Histórico de atividades limpo.');
                });
            }

            historyList.querySelectorAll('.hub-history-card').forEach(card => {
                card.addEventListener('click', () => {
                    const targetId = card.dataset.targetView;
                    const pane = document.getElementById(targetId);
                    if (pane) switchToolView(pane);
                });
            });
        }

        window.saveActivityHistory = function(tool, promptText, replyText, viewId) {
            try {
                const list = JSON.parse(localStorage.getItem('ordem_activity_history') || '[]');
                const now = new Date();
                const timeStr = now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
                list.unshift({
                    tool,
                    prompt: (promptText || '').slice(0, 120),
                    reply: (replyText || '').slice(0, 180),
                    viewId,
                    time: `Hoje às ${timeStr}`
                });
                localStorage.setItem('ordem_activity_history', JSON.stringify(list.slice(0, 20)));
            } catch (e) {}
        };

        // Tabs Ferramentas vs Histórico na Home
        hubTabBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                triggerHaptic();
                hubTabBtns.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                const tab = btn.dataset.hubTab;
                if (tab === 'history') {
                    renderHubHistory();
                    if (toolsList) toolsList.classList.add('hidden');
                    if (historyList) historyList.removeAttribute('class');
                    if (historyList) historyList.className = 'hub-history-container';
                } else {
                    if (toolsList) toolsList.classList.remove('hidden');
                    if (historyList) historyList.classList.add('hidden');
                }
            });
        });

        // Abertura dos 3 Cards
        document.querySelectorAll('[data-action="open-oraculo"]').forEach(el => {
            el.addEventListener('click', (e) => {
                e.stopPropagation();
                switchToolView(viewOraculo);
            });
        });

        document.querySelectorAll('[data-action="open-coach"]').forEach(el => {
            el.addEventListener('click', (e) => {
                e.stopPropagation();
                switchToolView(viewCoach);
            });
        });

        document.querySelectorAll('[data-action="open-desfibrilador"]').forEach(el => {
            el.addEventListener('click', (e) => {
                e.stopPropagation();
                switchToolView(viewDesfibrilador);
            });
        });

        document.querySelectorAll('[data-action="open-friendzone"]').forEach(el => {
            el.addEventListener('click', (e) => {
                e.stopPropagation();
                switchToolView(viewFriendzone);
            });
        });

        document.querySelectorAll('[data-action="open-profile-eval"]').forEach(el => {
            el.addEventListener('click', (e) => {
                e.stopPropagation();
                switchToolView(viewProfileEval);
            });
        });

        // Botões de Voltar para a Home
        document.querySelectorAll('[data-action="back-hub"]').forEach(btn => {
            btn.addEventListener('click', () => {
                if (!maybeInterceptToolExitWithFlashOffer('leave_tool_back_hub', () => switchToolView(viewHub))) {
                    switchToolView(viewHub);
                }
            });
        });

        window.__ordemOpenToolByKey = function(key) {
            const map = {
                oraculo: viewOraculo,
                profile_eval: viewProfileEval,
                desfibrilador: viewDesfibrilador,
                coach: viewCoach,
                friendzone: viewFriendzone
            };
            if (map[key]) switchToolView(map[key]);
        };
    }

    // Helper Global para Escape de HTML
    function escapeHtml(str) {
        if (!str) return '';
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;');
    }

    // =========================================================================
    // MOTOR BLINDADO ORDEM OCULTA (100% Server-Side em api.php sem chaves no cliente)
    // =========================================================================
    async function callOrdemEndpoint(apiType, payload) {
        const authToken = localStorage.getItem('ordem_auth_token') || '';
        if (!authToken) {
            openAuthGateForUnlock({
                kicker: '⚡ ANÁLISE PRONTA PARA LIBERAR',
                title: 'Onde liberamos sua resposta do Mestre?',
                subtitle: 'Informe seu melhor e-mail e WhatsApp abaixo para destravar sua análise gratuita na hora (sem cartão):',
                btnLabel: 'DESTRAVAR ANÁLISE GRÁTIS ⚡'
            });
            return {
                success: false,
                auth_required: true,
                error: 'Entre na sua conta para utilizar as ferramentas da Ordem.'
            };
        }

        const host = window.location.hostname || '';
        const isLocalNode = host === 'localhost' || host === '127.0.0.1' || window.location.protocol === 'file:';
        const isGithub = host.includes('github.io');

        const serverEndpoints = isLocalNode
            ? [`api.php?action=${apiType}`, `http://localhost:3000/api/${apiType}`]
            : isGithub
                ? [`https://ordemocultaclub.com/app/api.php?action=${apiType}`]
                : [`api.php?action=${apiType}`];

        const payloadWithAuth = Object.assign({}, payload, { auth_token: authToken });

        for (const endpoint of serverEndpoints) {
            try {
                const res = await fetch(endpoint, {
                    method: 'POST',
                    cache: 'no-store',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${authToken}`
                    },
                    body: JSON.stringify(payloadWithAuth)
                });
                const result = await res.json().catch(() => null);

                // Sessão inválida ou assinatura revogada
                if (res.status === 401 || res.status === 403 || (result && (result.auth_required || result.revoked))) {
                    localStorage.removeItem('ordem_auth_token');
                    const pErr = new URLSearchParams(window.location.search);
                    const refErr = (document.referrer || '').toLowerCase();
                    const fallbackView = (pErr.get('demo') === '1' || pErr.get('teste') === '1' || refErr.includes('/ordem')) ? 'demo' : 'login';
                    lockAppWithAuthGate(fallbackView);
                    return {
                        success: false,
                        auth_required: true,
                        error: (result && result.error) ? result.error : 'Sessão expirada. Entre novamente na sua conta.'
                    };
                }

                // Cooldown de 2 Minutos para o 2º Scan no Modo Demo
                if (res.status === 429 || (result && result.scan_cooldown)) {
                    if (result && result.demo_quotas) {
                        updateDemoQuotasState(result.demo_quotas);
                    }
                    const remSec = (result && typeof result.remaining_seconds === 'number')
                        ? result.remaining_seconds
                        : getLiveScanCooldownSeconds(getStoredDemoQuotas());
                    openGlobalPaywallModal({
                        isDemo: true,
                        cooldownSeconds: remSec
                    });
                    return {
                        success: false,
                        scan_cooldown: true,
                        remaining_seconds: remSec,
                        error: (result && result.error) ? result.error : 'Seu 2º Scan Gratuito libera em instantes.'
                    };
                }

                // Limite de teste da ferramenta atingido (Demo) ou fim de créditos (Assinante)
                if (res.status === 402 || (result && result.no_credits)) {
                    const isDemo = !!(result && result.is_demo) || localStorage.getItem('ordem_is_demo') === '1';
                    if (isDemo && result && result.demo_quotas) {
                        updateDemoQuotasState(result.demo_quotas);
                    } else if (!isDemo) {
                        if (result && result.daily_scans) {
                            syncDailyScansBadge(result.daily_scans);
                        }
                        const crTotal = (result && result.credits && typeof result.credits.total === 'number') ? result.credits.total : 0;
                        syncGlobalCredits(crTotal);
                    }
                    openGlobalPaywallModal({
                        isDemo: isDemo,
                        tool: result ? result.tool_locked : apiType,
                        dailyLimitReached: Boolean(result && result.daily_scan_limit_reached),
                        customBadge: (result && result.daily_scan_limit_reached) ? 'LIMITE DIÁRIO ATINGIDO' : undefined,
                        customTitle: (result && result.daily_scan_limit_reached)
                            ? ('Seus ' + ((result.daily_scans && result.daily_scans.limit) || '') + ' scans de hoje acabaram.').replace(/\s+/g, ' ')
                            : undefined,
                        customDesc: result ? result.error : ''
                    });
                    return {
                        success: false,
                        no_credits: true,
                        is_demo: isDemo,
                        error: (result && result.error) ? result.error : 'Limite atingido.'
                    };
                }

                // Imagem preta ou ilegível (não desconta scan!)
                if (result && (result.is_black_image || result.is_unreadable_image)) {
                    return result;
                }

                // Limite diário atingido, mas o cliente ainda possui Créditos Táticos: pedir confirmação antes de descontar
                if (result && result.confirm_extra_credit_required) {
                    if (result.daily_scans) syncDailyScansBadge(result.daily_scans);
                    if (result.credits && typeof result.credits.total === 'number') syncGlobalCredits(result.credits.total);
                    return result;
                }

                // Sucesso
                if (res.ok && result && result.success && result.data) {
                    const API_TYPE_TO_TOOL_KEY = {
                        scan: 'oraculo',
                        coach: 'coach',
                        desfibrilador: 'desfibrilador',
                        friendzone: 'friendzone',
                        'profile-evaluator': 'profile_eval'
                    };
                    const toolKey = API_TYPE_TO_TOOL_KEY[apiType] || apiType;
                    const isDemoUser = !!(result.demo_quotas || localStorage.getItem('ordem_is_demo') === '1');
                    const evalScore = (result.data && typeof result.data.overallScore === 'number')
                        ? result.data.overallScore
                        : (result.data && result.data.overallScore !== undefined ? parseFloat(result.data.overallScore) : null);
                    const evalPlat = result.platform || (payload && payload.platform) || null;
                    const useProps = apiType === 'profile-evaluator'
                        ? {
                            platform: evalPlat || 'instagram',
                            score: Number.isFinite(evalScore) ? evalScore : null,
                            grid_count: result.grid_count ?? null,
                            is_demo: isDemoUser
                        }
                        : { is_demo: isDemoUser };
                    try {
                        if (window.VT && typeof window.VT.track === 'function') {
                            window.VT.track('AppToolUse', Object.assign({ page: 'app', tool: toolKey }, useProps), { immediate: true });
                        }
                    } catch (eVt) {}

                    if (isDemoUser) {
                        const crmExtraMeta = apiType === 'profile-evaluator'
                            ? {
                                last_tool: apiType,
                                profile_eval_platform: evalPlat || 'instagram',
                                profile_eval_score: Number.isFinite(evalScore) ? evalScore : null,
                                profile_eval_grid_count: result.grid_count ?? null
                            }
                            : { last_tool: apiType };
                        captureVeroTrackLead('tested_app', crmExtraMeta, { demo_quotas: result.demo_quotas || getStoredDemoQuotas() });
                    }
                    if (result.demo_quotas) {
                        updateDemoQuotasState(result.demo_quotas);
                    } else if (result.credits && typeof result.credits.total !== 'undefined') {
                        localStorage.setItem('ordem_creditos_plano', (result.credits.creditos_plano ?? 0).toString());
                        localStorage.setItem('ordem_creditos_avulsos', (result.credits.creditos_avulsos ?? 0).toString());
                        syncGlobalCredits(result.credits.total);
                    }
                    if (isDemoUser && result.flash_offer && apiType !== 'scan' && apiType !== 'profile-evaluator') {
                        saveFlashOfferState(result.flash_offer);
                        syncFlashOfferUI();
                        if (isFlashOfferActive() && !flashAutoShownThisSession) {
                            if (flashAutoOpenTimeoutId) clearTimeout(flashAutoOpenTimeoutId);
                            flashAutoOpenTimeoutId = setTimeout(() => {
                                if (isFlashOfferActive() && !flashAutoShownThisSession) {
                                    flashAutoShownThisSession = true;
                                    openFlashOfferModal(`post_${toolKey}_12s`);
                                }
                            }, 12000);
                        }
                    }
                    return result;
                }
            } catch (err) {
                console.warn(`Falha de rede em ${endpoint}:`, err);
            }
        }

        return {
            success: false,
            network_error: true,
            error: 'Falha momentânea de conexão com o servidor. Verifique sua internet e tente novamente.'
        };
    }

    // Helper Global para Sincronização de Créditos
    function getGlobalCredits() {
        return parseInt(localStorage.getItem('ordem_user_credits') || '10', 10);
    }

    function syncDailyScansBadge(dailyScans = null) {
        try {
            let ds = dailyScans;
            if (ds && typeof ds === 'object') {
                localStorage.setItem('ordem_daily_scans', JSON.stringify(ds));
            } else {
                const raw = localStorage.getItem('ordem_daily_scans');
                ds = raw ? JSON.parse(raw) : null;
            }
            const tag = document.getElementById('hubTagOraculo');
            if (!tag) return;
            if (localStorage.getItem('ordem_is_demo') === '1') return;
            if (ds && typeof ds.remaining === 'number' && typeof ds.limit === 'number') {
                if (ds.limit >= 500) {
                    tag.innerHTML = '<i class="fa-solid fa-crown"></i> VIP';
                } else {
                    tag.innerHTML = `<i class="fa-solid fa-bolt"></i> ${Math.max(0, ds.remaining)}/${ds.limit} HOJE`;
                }
            } else {
                tag.innerHTML = '<i class="fa-solid fa-bolt"></i> SCANS/DIA';
            }
        } catch (e) {}
    }

    function syncGlobalCredits(newCount) {
        localStorage.setItem('ordem_user_credits', newCount.toString());
        const isDemo = localStorage.getItem('ordem_is_demo') === '1';
        if (isDemo) {
            const topEl = document.getElementById('userCreditsCount');
            if (topEl) topEl.textContent = newCount;
        } else {
            document.querySelectorAll('#userCreditsCount, #coachCreditsLeft, #fzCreditsLeft, .fz-credits-count, .coach-credits-count, .pe-credits-count, .credits-count-live').forEach(el => {
                el.textContent = newCount;
            });
        }
    }

    // Helper para criar Card de Carregamento na Linha do Tempo
    function createThreadLoadingCard(container, message, isFz = false) {
        const loadingDiv = document.createElement('div');
        loadingDiv.className = `turn-loading-card ${isFz ? 'fz-loading' : ''}`;
        loadingDiv.innerHTML = `
            <i class="fa-solid fa-spinner fa-spin loading-spinner-circle"></i>
            <span>${message}</span>
        `;
        container.appendChild(loadingDiv);
        loadingDiv.scrollIntoView({ behavior: 'smooth', block: 'end' });
        return loadingDiv;
    }

    // Helper para renderizar turno do Coach de Cima Para Baixo
    function appendCoachTurn(container, userText, botData, round) {
        // 1. Balão do Usuário
        const userBubble = document.createElement('div');
        userBubble.className = 'turn-user-bubble';
        const headerTitle = round === 1 ? 'VOCÊ RELATOU:' : `O QUE ELA RESPONDEU (ETAPA ${round}):`;
        const icon = round === 1 ? 'fa-user' : 'fa-reply';
        userBubble.innerHTML = `
            <div class="bubble-header"><i class="fa-solid ${icon}"></i> ${headerTitle}</div>
            <p class="bubble-text">"${escapeHtml(userText)}"</p>
        `;
        container.appendChild(userBubble);

        // 2. Card Completo de Resposta do Coach
        const responseCard = document.createElement('div');
        responseCard.className = 'turn-response-card';
        responseCard.id = `coach-turn-${round}`;
        responseCard.innerHTML = `
            <div class="coach-response-header">
                <div class="coach-header-left">
                    <span class="coach-status-dot"></span>
                    <span class="coach-name">PARECER DO MESTRE (ETAPA ${round})</span>
                </div>
                <span class="coach-badge-tactic">LEITURA PSICOLÓGICA</span>
            </div>

            <div class="coach-diagnosis-box">
                <div class="coach-diagnosis-title"><i class="fa-solid fa-crosshairs"></i> O QUE ESTÁ ACONTECENDO:</div>
                <p class="coach-diagnosis-text">${escapeHtml(botData.diagnosis || '')}</p>
            </div>

            <div class="coach-script-box">
                <div class="coach-script-title"><i class="fa-solid fa-quote-left"></i> SUA PRÓXIMA MENSAGEM:</div>
                <p class="coach-script-text">${escapeHtml(botData.script || '')}</p>
                <button class="btn-copy-coach">
                    <i class="fa-regular fa-copy"></i>
                    <span>Copiar Resposta</span>
                </button>
            </div>

            <div class="coach-action-guide">
                <div class="guide-title"><i class="fa-solid fa-lightbulb"></i> ATITUDE RECOMENDADA:</div>
                <p class="guide-desc">${escapeHtml(botData.actionGuide || '')}</p>
            </div>
        `;

        const copyBtn = responseCard.querySelector('.btn-copy-coach');
        if (copyBtn) {
            copyBtn.addEventListener('click', () => {
                navigator.clipboard.writeText((botData.script || '').replace(/"/g, ''));
                showToast('Resposta do Coach copiada!');
                scheduleFlashOfferAfterCopy('copy_coach');
            });
        }

        container.appendChild(responseCard);
        evaluateAbundanceTip('coachAbundanceTip', round, [userText, botData.diagnosis, botData.actionGuide], 3);
        return responseCard;
    }

    // ==========================================================================
    // LEI DA ABUNDÂNCIA: detecta quando ela está em joguinho / sem interesse
    // e recomenda abrir novas conversas com o Oráculo (uso cruzado de ferramentas)
    // ==========================================================================
    const ABUNDANCE_SIGNALS = [
        'joguinho', 'jogo dela', 'desinteress', 'sem interesse', 'não quer', 'nao quer', 'não está interessad',
        'namorado', 'ficante', 'outro cara', 'bloqueou', 'bloqueio', 'só amigo', 'so amigo', 'só amizade',
        'nunca ficaria', 'não rola', 'nao rola', 'não tô afim', 'nao to afim', 'sumiu de novo', 'visualizou e não',
        'recue', 'recuar', 'desapego', 'pare de investir', 'parar de investir', 'seguir em frente', 'abundância'
    ];

    function evaluateAbundanceTip(tipId, round, texts, minRound) {
        const tip = document.getElementById(tipId);
        if (!tip) return;
        const haystack = (texts || []).join(' ').toLowerCase();
        const hasSignal = ABUNDANCE_SIGNALS.some(s => haystack.includes(s));
        if (round >= minRound || (round >= 2 && hasSignal)) {
            tip.classList.remove('hidden');
        }
    }

    function hideAbundanceTip(tipId) {
        const tip = document.getElementById(tipId);
        if (tip) tip.classList.add('hidden');
    }

    // Setup do Coach de Emergência (Linha do Tempo 100% Sequencial De Cima Para Baixo & Persistência)
    function setupCoachEmergency() {
        const initialInputContainer = document.getElementById('coachInitialInputContainer');
        const situationInput = document.getElementById('coachSituationInput');
        const btnAskCoach = document.getElementById('btnAskCoach');
        const responseContainer = document.getElementById('coachResponseContainer');
        const coachThreadFeed = document.getElementById('coachThreadFeed');
        const coachContinuationBox = document.getElementById('coachContinuationBox');
        const coachFollowupInput = document.getElementById('coachFollowupInput');
        const btnCoachFollowup = document.getElementById('btnCoachFollowup');
        const btnResetCoach = document.getElementById('btnResetCoachThread');

        // Modal de Bloqueio (Paywall)
        const paywallLockModal = document.getElementById('paywallLockModal');
        const paywallLockOverlay = document.getElementById('paywallLockOverlay');
        const btnCloseLockModal = document.getElementById('btnCloseLockModal');
        const btnLockViewPlans = document.getElementById('btnLockViewPlans');

        let coachHistory = [];

        syncGlobalCredits(getGlobalCredits());

        // Limpa cache de layout antigo do Coach uma única vez na v11 para exibir a caixa limpa igual ao Anti-Friendzone
        if (localStorage.getItem('ordem_coach_layout_v11') !== '1') {
            localStorage.removeItem('ordem_coach_history');
            localStorage.setItem('ordem_coach_layout_v11', '1');
        }

        // Restaura histórico persistido do Coach no localStorage
        function restoreCoachHistory() {
            try {
                const saved = localStorage.getItem('ordem_coach_history');
                if (saved) {
                    const parsed = JSON.parse(saved);
                    if (Array.isArray(parsed) && parsed.length > 0) {
                        coachHistory = parsed;
                        if (initialInputContainer) initialInputContainer.classList.add('hidden');
                        if (responseContainer) responseContainer.classList.remove('hidden');
                        if (coachThreadFeed) {
                            coachThreadFeed.innerHTML = '';
                            coachHistory.forEach(item => {
                                appendCoachTurn(coachThreadFeed, item.userText, item.botData, item.round);
                            });
                        }
                    }
                }
            } catch (err) {
                console.error('Erro ao restaurar histórico do coach:', err);
            }
        }
        restoreCoachHistory();

        function showPaywallLock(customDesc = '') {
            triggerHaptic(40);
            openGlobalPaywallModal({ customDesc });
        }

        function hidePaywallLock() {
            if (paywallLockModal) paywallLockModal.classList.add('hidden');
        }

        if (btnCloseLockModal) btnCloseLockModal.addEventListener('click', hidePaywallLock);
        if (paywallLockOverlay) paywallLockOverlay.addEventListener('click', hidePaywallLock);

        if (btnLockViewPlans) {
            btnLockViewPlans.addEventListener('click', () => {
                hidePaywallLock();
                const plansNavBtn = document.querySelector('.nav-item[data-tab="tab-protocolos"]');
                if (plansNavBtn) plansNavBtn.click();
            });
        }

        // Clique no contador de créditos do cabeçalho abre o Drawer de Perfil do Membro
        const headerCreditsBadge = document.getElementById('headerCreditsBadge');
        if (headerCreditsBadge) {
            headerCreditsBadge.style.cursor = 'pointer';
            headerCreditsBadge.title = 'Ver meu saldo e patente na Ordem';
            headerCreditsBadge.addEventListener('click', () => {
                const drawerModal = document.getElementById('profileDrawerModal');
                if (drawerModal) drawerModal.classList.remove('hidden');
            });
        }

        function canRunCoachClientCheck() {
            const isDemo = localStorage.getItem('ordem_is_demo') === '1';
            if (isDemo) {
                openGlobalPaywallModal({
                    isDemo: true,
                    tool: 'coach_locked',
                    customBadge: 'FERRAMENTA EXCLUSIVA DE MEMBROS',
                    customTitle: 'Desbloqueie O Mestre da Sedução.',
                    customDesc: 'O Mestre da Sedução é exclusivo para Membros Oficiais. Escolha seu plano abaixo (a partir de R$ 37,90/mês) para destravar agora:'
                });
                return false;
            }
            if (getGlobalCredits() <= 0) {
                openGlobalPaywallModal({ isDemo: false });
                return false;
            }
            return true;
        }

        // Primeiro envio do Coach (Etapa 1)
        if (btnAskCoach) {
            btnAskCoach.addEventListener('click', async () => {
                const situation = situationInput ? situationInput.value.trim() : '';

                if (!situation) {
                    showToast('Descreva o que está acontecendo com ela antes de enviar.');
                    return;
                }

                if (!localStorage.getItem('ordem_auth_token') || localStorage.getItem('ordem_is_demo') === '1') {
                    openGlobalPaywallModal({
                        isDemo: true,
                        tool: 'coach_locked',
                        customBadge: 'FERRAMENTA EXCLUSIVA DE MEMBROS',
                        customTitle: 'Desbloqueie O Mestre da Sedução.',
                        customDesc: 'O Mestre da Sedução é exclusivo para Membros Oficiais. Escolha seu plano abaixo (a partir de R$ 37,90/mês) para destravar agora:'
                    });
                    return;
                }

                if (!canRunCoachClientCheck()) {
                    return;
                }

                btnAskCoach.disabled = true;
                btnAskCoach.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i><span>Consultando o Mestre...</span>';
                triggerHaptic(30);

                if (initialInputContainer) initialInputContainer.classList.add('hidden');
                if (responseContainer) responseContainer.classList.remove('hidden');
                if (coachThreadFeed) coachThreadFeed.innerHTML = '';

                const loadingCard = createThreadLoadingCard(coachThreadFeed, 'O Mestre está lendo a mente dela e traçando o contra-ataque...');

                try {
                    const result = await callOrdemEndpoint('coach', { situation, history: [] });

                    loadingCard.remove();

                    if (result.success && result.data) {
                        let credits = getGlobalCredits();
                        if (result.credits && typeof result.credits.total !== 'undefined') {
                            credits = result.credits.total;
                        }
                        syncGlobalCredits(credits);

                        coachHistory = [{
                            userText: situation,
                            botData: result.data,
                            round: 1
                        }];
                        localStorage.setItem('ordem_coach_history', JSON.stringify(coachHistory));

                        const cardEl = appendCoachTurn(coachThreadFeed, situation, result.data, 1);
                        cardEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
                        if (window.saveActivityHistory) {
                            window.saveActivityHistory('O MESTRE DA SEDUÇÃO', situation, result.data.script || result.data.diagnosis, 'view-coach');
                        }
                        showToast('⚡ Parecer do Mestre entregue!');
                    } else {
                        // Se não havia histórico anterior (ex: no_credits ou falha de rede), restaura o formulário
                        if (coachHistory.length === 0) {
                            if (responseContainer) responseContainer.classList.add('hidden');
                            if (initialInputContainer) initialInputContainer.classList.remove('hidden');
                        }
                        if (!result.no_credits && !result.auth_required) {
                            showToast(result.error || 'Erro ao consultar o Mestre. Tente novamente.');
                        }
                    }
                } catch (e) {
                    loadingCard.remove();
                    if (coachHistory.length === 0) {
                        if (responseContainer) responseContainer.classList.add('hidden');
                        if (initialInputContainer) initialInputContainer.classList.remove('hidden');
                    }
                    showToast('Falha de conexão. Verifique sua internet e tente novamente.');
                } finally {
                    btnAskCoach.disabled = false;
                    btnAskCoach.innerHTML = '<span>Pedir Conselho</span><i class="fa-solid fa-paper-plane"></i>';
                }
            });
        }

        // CONTINUAÇÃO DO COACH (Etapa 2, 3, etc. - SEMPRE DESCENDO PARA BAIXO)
        if (btnCoachFollowup) {
            btnCoachFollowup.addEventListener('click', async () => {
                const followupText = coachFollowupInput ? coachFollowupInput.value.trim() : '';

                if (!followupText) {
                    showToast('Descreva a reação dela ou o que aconteceu para continuar.');
                    return;
                }

                if (!canRunCoachClientCheck()) {
                    return;
                }

                btnCoachFollowup.disabled = true;
                btnCoachFollowup.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i><span>Consultando o Mestre...</span>';
                triggerHaptic(30);

                if (coachFollowupInput) coachFollowupInput.value = '';

                const roundNumber = coachHistory.length + 1;
                const loadingCard = createThreadLoadingCard(coachThreadFeed, `O Mestre está formulando o próximo passo da Etapa ${roundNumber}...`);

                const historyPayload = coachHistory.slice(-8).map(item => ({
                    situation: item.userText,
                    diagnosis: item.botData ? item.botData.diagnosis : '',
                    script: item.botData ? item.botData.script : ''
                }));

                try {
                    const result = await callOrdemEndpoint('coach', {
                        situation: followupText,
                        history: historyPayload
                    });

                    loadingCard.remove();

                    if (result.success && result.data) {
                        let credits = getGlobalCredits();
                        if (result.credits && typeof result.credits.total !== 'undefined') {
                            credits = result.credits.total;
                        }
                        syncGlobalCredits(credits);

                        coachHistory.push({
                            userText: followupText,
                            botData: result.data,
                            round: roundNumber
                        });
                        localStorage.setItem('ordem_coach_history', JSON.stringify(coachHistory));

                        const newCard = appendCoachTurn(coachThreadFeed, followupText, result.data, roundNumber);
                        newCard.scrollIntoView({ behavior: 'smooth', block: 'start' });
                        showToast('⚡ Próximo passo liberado!');
                    } else {
                        if (coachFollowupInput) coachFollowupInput.value = followupText;
                        if (!result.no_credits && !result.auth_required) {
                            showToast(result.error || 'Erro ao continuar. Tente novamente.');
                        }
                    }
                } catch (e) {
                    loadingCard.remove();
                    if (coachFollowupInput) coachFollowupInput.value = followupText;
                    showToast('Falha de conexão. Tente novamente.');
                } finally {
                    btnCoachFollowup.disabled = false;
                    btnCoachFollowup.innerHTML = '<span>Pedir Próximo Passo</span><i class="fa-solid fa-arrow-right"></i>';
                }
            });
        }

        // Resetar histórico do Coach (Iniciar Novo Caso)
        if (btnResetCoach) {
            btnResetCoach.addEventListener('click', () => {
                localStorage.removeItem('ordem_coach_history');
                coachHistory = [];
                hideAbundanceTip('coachAbundanceTip');
                if (coachThreadFeed) coachThreadFeed.innerHTML = '';
                if (responseContainer) responseContainer.classList.add('hidden');
                if (initialInputContainer) initialInputContainer.classList.remove('hidden');
                if (situationInput) situationInput.value = '';
                if (coachFollowupInput) coachFollowupInput.value = '';
                document.getElementById('view-coach')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                showToast('Novo caso iniciado.');
            });
        }
    }

    // Setup d'O Desfibrilador 2.0 (Protocolo Anti-Vácuo & Ghosting)
    function setupDesfibrilador() {
        const timeBtns = document.querySelectorAll('.desf-time-btn');
        const typeBtns = document.querySelectorAll('.desf-type-btn');
        const lastBtns = document.querySelectorAll('.desf-last-btn');
        const topicInput = document.getElementById('desfTopicInput');
        const fileInput = document.getElementById('desfFileInput');
        const printTrigger = document.getElementById('desfPrintTrigger');
        const printPreviewRow = document.getElementById('desfPrintPreviewRow');
        const printThumb = document.getElementById('desfPrintThumb');
        const btnClearPrint = document.getElementById('btnClearDesfPrint');
        const btnShock = document.getElementById('btnActivateShock');
        const resultsContainer = document.getElementById('desfResultsContainer');
        const radarCard = document.getElementById('desfRadarCard');
        const chancePill = document.getElementById('desfChancePill');
        const validationText = document.getElementById('desfValidationText');
        const fatalErrorText = document.getElementById('desfFatalErrorText');
        const optionsStack = resultsContainer ? resultsContainer.querySelector('.desf-options-stack') : null;
        const regenBox = document.getElementById('desfRegenerateBox');
        const btnRegen = document.getElementById('btnRegenerateDesf');
        const regenContent = document.getElementById('desfRegenContent');
        const regenLoading = document.getElementById('desfRegenLoading');
        const timingText = document.getElementById('desfTimingText');
        const ifRepliesText = document.getElementById('desfIfRepliesText');
        const ifNoReplyText = document.getElementById('desfIfNoReplyText');
        const btnSendToMaster = document.getElementById('btnDesfSendToMaster');

        let selectedTime = '24h';
        let selectedType = 'visualizou';
        let selectedLast = 'papo_bom';
        let selectedPrintBase64 = null;
        let lastDesfOptions = [];
        let isRunning = false;

        const timeLabelMap = {
            '24h': '24 a 48 horas',
            '3dias': '3 a 5 dias',
            '1semana': '1 a 2 semanas',
            '1mes': '1 mês ou mais'
        };

        timeBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                triggerHaptic();
                timeBtns.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                selectedTime = btn.dataset.time;
            });
        });

        typeBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                triggerHaptic();
                typeBtns.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                selectedType = btn.dataset.type;
            });
        });

        lastBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                triggerHaptic();
                lastBtns.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                selectedLast = btn.dataset.last;
            });
        });

        function clearDesfPrint() {
            selectedPrintBase64 = null;
            if (fileInput) fileInput.value = '';
            if (printThumb) printThumb.src = '';
            if (printPreviewRow) printPreviewRow.classList.add('hidden');
            if (printTrigger) printTrigger.classList.remove('hidden');
        }

        if (printTrigger && fileInput) {
            let lastDesfPickerOpenAt = 0;
            printTrigger.addEventListener('click', () => {
                triggerHaptic();
                const now = Date.now();
                if (now - lastDesfPickerOpenAt < 600) return;
                lastDesfPickerOpenAt = now;
                fileInput.click();
            });

            fileInput.addEventListener('change', (e) => {
                const file = e.target.files && e.target.files[0];
                if (!file) return;
                if (!file.type.startsWith('image/') && !file.name.match(/\.(jpg|jpeg|png|webp|heic|bmp|gif)$/i)) {
                    showToast('Envie apenas arquivos de imagem (print da conversa).');
                    return;
                }
                const reader = new FileReader();
                reader.onload = async (ev) => {
                    const rawDataUrl = ev.target.result;
                    if (printThumb) printThumb.src = rawDataUrl;
                    selectedPrintBase64 = await compressPrintDataUrl(rawDataUrl, 1280, 0.86, file);
                    if (printTrigger) printTrigger.classList.add('hidden');
                    if (printPreviewRow) printPreviewRow.classList.remove('hidden');
                    showToast('📸 Print da conversa anexado!');
                };
                reader.readAsDataURL(file);
            });
        }

        if (btnClearPrint) {
            btnClearPrint.addEventListener('click', () => {
                triggerHaptic();
                clearDesfPrint();
            });
        }

        function collectVisibleDesfTexts() {
            if (!resultsContainer || resultsContainer.classList.contains('hidden')) return [];
            return ['desfText1', 'desfText2', 'desfText3']
                .map(id => {
                    const el = document.getElementById(id);
                    return el && el.textContent ? el.textContent.trim() : '';
                })
                .filter(Boolean);
        }

        function renderDesfCard(idx, opt) {
            const num = idx + 1;
            const iconMap = ['fa-feather', 'fa-eye', 'fa-crown'];
            const badgeEl = document.getElementById(`desfBadge${num}`);
            const rateEl = document.getElementById(`desfRate${num}`);
            const textEl = document.getElementById(`desfText${num}`);
            const reasonEl = document.getElementById(`desfReason${num}`);
            const encEl = document.getElementById(`desfEncourage${num}`);

            if (badgeEl && opt.badge) {
                badgeEl.innerHTML = '';
                const ic = document.createElement('i');
                ic.className = `fa-solid ${iconMap[idx] || 'fa-bolt'}`;
                badgeEl.appendChild(ic);
                badgeEl.appendChild(document.createTextNode(' ' + opt.badge));
            }
            if (rateEl && opt.rate) rateEl.textContent = opt.rate;
            if (textEl) textEl.textContent = opt.text || '';
            if (reasonEl) reasonEl.textContent = opt.reason || '';
            if (encEl) encEl.textContent = opt.encouragement || 'Mande com postura leve e zero cobrança.';
        }

        async function executeDesfibrilador(isRegenerate = false) {
            if (isRunning) return;

            if (!localStorage.getItem('ordem_auth_token') || localStorage.getItem('ordem_is_demo') === '1') {
                openGlobalPaywallModal({
                    isDemo: true,
                    tool: 'desfibrilador_locked',
                    customBadge: 'FERRAMENTA EXCLUSIVA DE MEMBROS',
                    customTitle: 'Desbloqueie O Desfibrilador Anti-Vácuo.',
                    customDesc: 'O Desfibrilador é exclusivo para Membros Oficiais. Escolha seu plano abaixo (a partir de R$ 37,90/mês) para reviver qualquer conversa agora:'
                });
                return;
            }

            const isDemo = false;
            if (!isDemo && getGlobalCredits() < 1) {
                openGlobalPaywallModal({
                    isDemo: false,
                    tool: 'desfibrilador',
                    customDesc: 'Seus tokens acabaram. Recarregue no Arsenal para continuar usando O Desfibrilador (1 token por ação).'
                });
                return;
            }

            isRunning = true;
            triggerHaptic(40);

            if (btnShock) {
                btnShock.disabled = true;
                if (!isRegenerate) {
                    btnShock.innerHTML = '<i class="fa-solid fa-bolt fa-fade"></i><span>ANALISANDO VÁCUO & MONTANDO PLANO...</span>';
                }
            }
            if (isRegenerate) {
                if (btnRegen) btnRegen.disabled = true;
                if (regenContent) regenContent.classList.add('hidden');
                if (regenLoading) regenLoading.classList.remove('hidden');
                if (optionsStack) optionsStack.classList.add('regenerating');
            }

            const topic = topicInput ? topicInput.value.trim() : '';
            const visibleTexts = collectVisibleDesfTexts();
            const effectivePrev = Array.from(new Set([...lastDesfOptions, ...visibleTexts])).slice(-12);

            try {
                const result = await callOrdemEndpoint('desfibrilador', {
                    timeWindow: selectedTime,
                    vacuumType: selectedType,
                    lastMoment: selectedLast,
                    topic: topic,
                    image: selectedPrintBase64 || '',
                    regenerate: isRegenerate,
                    previous_options: isRegenerate ? effectivePrev : []
                });

                if (result && result.is_black_image) {
                    showToast('⚠️ ' + (result.error || 'O print enviado veio todo preto. Envie um print nítido ou explique em texto.'), 7000);
                } else if (result && result.is_unreadable_image) {
                    showToast('⚠️ ' + (result.reason || 'Print pouco legível. Tente um print mais nítido ou explique em texto.'), 7000);
                } else if (result && result.success && result.data && Array.isArray(result.data.options) && result.data.options.length > 0) {
                    const d = result.data;
                    const opts = d.options;

                    if (d.radar) {
                        if (chancePill) {
                            const pct = d.radar.chance_percent ? d.radar.chance_percent : '';
                            const lbl = d.radar.chance_label ? d.radar.chance_label : 'Chance de retorno';
                            chancePill.textContent = pct ? `${pct} · ${lbl}` : lbl;
                        }
                        if (validationText && d.radar.validation) validationText.textContent = d.radar.validation;
                        if (fatalErrorText && d.radar.fatal_error) fatalErrorText.textContent = d.radar.fatal_error;
                    }

                    opts.slice(0, 3).forEach((opt, idx) => renderDesfCard(idx, opt));

                    if (d.battle_plan) {
                        if (timingText && d.battle_plan.timing) timingText.textContent = d.battle_plan.timing;
                        if (ifRepliesText && d.battle_plan.if_replies) ifRepliesText.textContent = d.battle_plan.if_replies;
                        if (ifNoReplyText && d.battle_plan.if_no_reply) ifNoReplyText.textContent = d.battle_plan.if_no_reply;
                    }

                    const newTexts = opts.map(o => (o && o.text ? String(o.text).trim() : '')).filter(Boolean);
                    lastDesfOptions = Array.from(new Set([...effectivePrev, ...newTexts])).slice(-12);

                    if (isRegenerate && optionsStack) {
                        const cards = optionsStack.querySelectorAll('.desf-option-card');
                        cards.forEach(c => {
                            c.classList.remove('regen-fresh');
                            void c.offsetWidth;
                            c.classList.add('regen-fresh');
                        });
                        setTimeout(() => cards.forEach(c => c.classList.remove('regen-fresh')), 1200);
                    }

                    if (window.saveActivityHistory && opts[0]) {
                        window.saveActivityHistory('O DESFIBRILADOR', `Vácuo de ${selectedTime}${topic ? ' · ' + topic : ''}`, opts[0].text, 'view-desfibrilador');
                    }
                    if (resultsContainer) {
                        resultsContainer.classList.remove('hidden');
                        if (regenBox) regenBox.classList.remove('hidden');
                        const targetScroll = isRegenerate && optionsStack ? optionsStack : (radarCard || resultsContainer);
                        targetScroll.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    }
                    if (isRegenerate) {
                        showToast(isDemo ? '✨ 3 novas mensagens geradas!' : '✨ 3 novas mensagens anti-vácuo (-1 token)!');
                    } else {
                        showToast(isDemo ? '⚡ Protocolo Anti-Vácuo gerado!' : '⚡ Protocolo Anti-Vácuo gerado (-1 token)!');
                    }
                } else if (result && !result.no_credits && !result.auth_required) {
                    showToast(result.error || 'Não foi possível gerar agora. Tente novamente.');
                }
            } catch (err) {
                showToast('Falha de conexão. Tente novamente.');
            } finally {
                isRunning = false;
                if (btnShock) {
                    btnShock.disabled = false;
                    btnShock.innerHTML = '<i class="fa-solid fa-bolt"></i><span>GERAR PROTOCOLO ANTI-VÁCUO</span><span class="desf-btn-cost-pill"><i class="fa-solid fa-bolt"></i> 1 token</span>';
                }
                if (btnRegen) btnRegen.disabled = false;
                if (regenContent) regenContent.classList.remove('hidden');
                if (regenLoading) regenLoading.classList.add('hidden');
                if (optionsStack) optionsStack.classList.remove('regenerating');
            }
        }

        if (btnShock) {
            btnShock.addEventListener('click', () => executeDesfibrilador(false));
        }

        if (btnRegen) {
            btnRegen.addEventListener('click', () => executeDesfibrilador(true));
        }

        if (btnSendToMaster) {
            btnSendToMaster.addEventListener('click', () => {
                triggerHaptic(25);
                const openCoachTrigger = document.querySelector('[data-action="open-coach"]');
                if (openCoachTrigger) openCoachTrigger.click();

                const topic = topicInput ? topicInput.value.trim() : '';
                const timeDesc = timeLabelMap[selectedTime] || selectedTime;
                const prefill = `Usei o Desfibrilador após um vácuo de ${timeDesc}${topic ? ' (' + topic + ')' : ''} e mandei a mensagem de reativação. Ela acabou de responder dizendo: "`;

                setTimeout(() => {
                    const coachRespCont = document.getElementById('coachResponseContainer');
                    const isThreadOpen = coachRespCont && !coachRespCont.classList.contains('hidden');
                    const targetInput = document.getElementById(isThreadOpen ? 'coachFollowupInput' : 'coachSituationInput');
                    if (targetInput) {
                        targetInput.value = prefill;
                        targetInput.focus();
                        targetInput.setSelectionRange(prefill.length, prefill.length);
                        targetInput.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    }
                    showToast('♟️ Cole a resposta dela no final para o Mestre conduzir!');
                }, 80);
            });
        }

        document.querySelectorAll('.btn-copy-small').forEach(btn => {
            btn.addEventListener('click', () => {
                const targetId = btn.dataset.copyFrom;
                const el = document.getElementById(targetId);
                if (el) {
                    navigator.clipboard.writeText(el.textContent.replace(/^"|"$/g, ''));
                    showToast('Mensagem copiada!');
                    scheduleFlashOfferAfterCopy('copy_desfibrilador');
                }
            });
        });
    }

    // Helper para renderizar turno da Rota de Fuga de Cima Para Baixo
    function appendFzTurn(container, userText, botData, round) {
        // 1. Balão do Usuário
        const userBubble = document.createElement('div');
        userBubble.className = 'turn-user-bubble fz-bubble';
        const headerTitle = round === 1 ? 'ELA TE MANDOU:' : `ELA REBATEU (RODADA ${round}):`;
        userBubble.innerHTML = `
            <div class="bubble-header"><i class="fa-solid fa-quote-left"></i> ${headerTitle}</div>
            <p class="bubble-text">"${escapeHtml(userText)}"</p>
        `;
        container.appendChild(userBubble);

        // 2. Card Completo de Resposta da Rota de Fuga
        const responseCard = document.createElement('div');
        responseCard.className = 'turn-response-card fz-turn-card';
        responseCard.id = `fz-turn-${round}`;
        const roundTitle = round === 1 ? 'RESPOSTA DE DESQUALIFICAÇÃO (RODADA 1)' : `TRÉPLICA IMPLACÁVEL (RODADA ${round})`;
        responseCard.innerHTML = `
            <div class="coach-response-header">
                <div class="coach-header-left">
                    <span class="coach-status-dot fz-dot"></span>
                    <span class="coach-name">${roundTitle}</span>
                </div>
                <span class="coach-badge-tactic fz-badge">CORTE DE FRAME</span>
            </div>

            <div class="coach-script-box fz-script">
                <div class="coach-script-title"><i class="fa-solid fa-fire"></i> COPIE E MANDE EXATAMENTE ISTO:</div>
                <p class="coach-script-text">${escapeHtml(botData.script || '')}</p>
                <button class="btn-copy-coach">
                    <i class="fa-regular fa-copy"></i>
                    <span>Copiar Resposta</span>
                </button>
            </div>

            <div class="coach-action-guide">
                <div class="guide-title"><i class="fa-solid fa-brain"></i> POR QUE ESSA RESPOSTA ENLOUQUECE ELA:</div>
                <p class="guide-desc">${escapeHtml(botData.reason || '')}</p>
            </div>
        `;

        const copyBtn = responseCard.querySelector('.btn-copy-coach');
        if (copyBtn) {
            copyBtn.addEventListener('click', () => {
                navigator.clipboard.writeText((botData.script || '').replace(/"/g, ''));
                showToast('Resposta copiada! Mande para ela agora.');
                scheduleFlashOfferAfterCopy('copy_friendzone');
            });
        }

        container.appendChild(responseCard);
        evaluateAbundanceTip('fzAbundanceTip', round, [userText, botData.reason], 3);
        return responseCard;
    }

    // Setup de "A Rota de Fuga" (Anti-Friendzone 100% Sequencial De Cima Para Baixo)
    function setupFriendzoneEscape() {
        const initialInputContainer = document.getElementById('fzInitialInputContainer');
        const inputEl = document.getElementById('fzMessageInput');
        const btnInvert = document.getElementById('btnInvertGame');
        const responseBox = document.getElementById('fzResponseContainer');
        const threadFeed = document.getElementById('fzThreadFeed');
        const followupInput = document.getElementById('fzFollowupInput');
        const btnFollowup = document.getElementById('btnInvertFollowup');
        const btnReset = document.getElementById('btnResetFzThread');

        let fzHistory = [];

        function restoreFzHistory() {
            try {
                const saved = localStorage.getItem('ordem_fz_history');
                if (saved) {
                    const parsed = JSON.parse(saved);
                    if (Array.isArray(parsed) && parsed.length > 0) {
                        fzHistory = parsed;
                        if (initialInputContainer) initialInputContainer.classList.add('hidden');
                        if (responseBox) responseBox.classList.remove('hidden');
                        if (threadFeed) {
                            threadFeed.innerHTML = '';
                            fzHistory.forEach(item => {
                                appendFzTurn(threadFeed, item.herMessage, item, item.round || 1);
                            });
                        }
                    }
                }
            } catch (err) {
                console.error('Erro ao restaurar histórico da friendzone:', err);
            }
        }
        restoreFzHistory();

        function canRunFzClientCheck() {
            const isDemo = localStorage.getItem('ordem_is_demo') === '1';
            if (isDemo) {
                openGlobalPaywallModal({
                    isDemo: true,
                    tool: 'friendzone_locked',
                    customBadge: 'FERRAMENTA EXCLUSIVA DE MEMBROS',
                    customTitle: 'Desbloqueie A Rota de Fuga.',
                    customDesc: 'A Rota de Fuga (Anti-Friendzone) é exclusiva para Membros Oficiais. Escolha seu plano abaixo (a partir de R$ 37,90/mês) para virar o jogo agora:'
                });
                return false;
            }
            if (getGlobalCredits() <= 0) {
                openGlobalPaywallModal({ isDemo: false });
                return false;
            }
            return true;
        }

        // Primeiro desarme (Rodada 1)
        if (btnInvert) {
            btnInvert.addEventListener('click', async () => {
                const message = inputEl ? inputEl.value.trim() : '';

                if (!message) {
                    showToast('Cole a frase onde ela te colocou de amigo antes de continuar.');
                    return;
                }

                if (!localStorage.getItem('ordem_auth_token') || localStorage.getItem('ordem_is_demo') === '1') {
                    openGlobalPaywallModal({
                        isDemo: true,
                        tool: 'friendzone_locked',
                        customBadge: 'FERRAMENTA EXCLUSIVA DE MEMBROS',
                        customTitle: 'Desbloqueie A Rota de Fuga.',
                        customDesc: 'A Rota de Fuga (Anti-Friendzone) é exclusiva para Membros Oficiais. Escolha seu plano abaixo (a partir de R$ 37,90/mês) para virar o jogo agora:'
                    });
                    return;
                }

                if (!canRunFzClientCheck()) {
                    return;
                }

                btnInvert.disabled = true;
                btnInvert.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i><span>Desarmando Friendzone...</span>';
                triggerHaptic(30);

                if (initialInputContainer) initialInputContainer.classList.add('hidden');
                if (responseBox) responseBox.classList.remove('hidden');
                if (threadFeed) threadFeed.innerHTML = '';

                const loadingCard = createThreadLoadingCard(threadFeed, 'O Mestre está desarmando a frase e quebrando o frame dela...', true);

                try {
                    const result = await callOrdemEndpoint('friendzone', { message, history: [] });

                    loadingCard.remove();

                    if (result.success && result.data) {
                        let credits = getGlobalCredits();
                        if (result.credits && typeof result.credits.total !== 'undefined') {
                            credits = result.credits.total;
                        }
                        syncGlobalCredits(credits);

                        fzHistory = [{
                            herMessage: message,
                            script: result.data.script,
                            reason: result.data.reason,
                            round: 1
                        }];
                        localStorage.setItem('ordem_fz_history', JSON.stringify(fzHistory));

                        const cardEl = appendFzTurn(threadFeed, message, result.data, 1);
                        cardEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
                        if (window.saveActivityHistory) {
                            window.saveActivityHistory('A ROTA DE FUGA', message, result.data.script, 'view-friendzone');
                        }
                        showToast('⚡ Friendzone desarmada!');
                    } else {
                        if (fzHistory.length === 0) {
                            if (responseBox) responseBox.classList.add('hidden');
                            if (initialInputContainer) initialInputContainer.classList.remove('hidden');
                        }
                        if (!result.no_credits && !result.auth_required) {
                            showToast(result.error || 'Erro ao processar. Tente novamente.');
                        }
                    }
                } catch (e) {
                    loadingCard.remove();
                    if (fzHistory.length === 0) {
                        if (responseBox) responseBox.classList.add('hidden');
                        if (initialInputContainer) initialInputContainer.classList.remove('hidden');
                    }
                    showToast('Falha de conexão. Tente novamente.');
                } finally {
                    btnInvert.disabled = false;
                    btnInvert.innerHTML = '<span>Inverter o Jogo</span><i class="fa-solid fa-rotate"></i>';
                }
            });
        }

        // Continuação do Desarme (Rodada 2, 3, etc. - SEMPRE DESCENDO PARA BAIXO)
        if (btnFollowup) {
            btnFollowup.addEventListener('click', async () => {
                const followupText = followupInput ? followupInput.value.trim() : '';

                if (!followupText) {
                    showToast('Cole o que ela respondeu para desarmar a réplica.');
                    return;
                }

                if (!canRunFzClientCheck()) {
                    return;
                }

                btnFollowup.disabled = true;
                btnFollowup.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i><span>Desarmando Tréplica...</span>';
                triggerHaptic(30);

                if (followupInput) followupInput.value = '';

                const roundNumber = fzHistory.length + 1;
                const loadingCard = createThreadLoadingCard(threadFeed, `Formulando tréplica implacável para a Rodada ${roundNumber}...`, true);

                try {
                    const result = await callOrdemEndpoint('friendzone', {
                        message: followupText,
                        history: fzHistory.slice(-8)
                    });

                    loadingCard.remove();

                    if (result.success && result.data) {
                        let credits = getGlobalCredits();
                        if (result.credits && typeof result.credits.total !== 'undefined') {
                            credits = result.credits.total;
                        }
                        syncGlobalCredits(credits);

                        fzHistory.push({
                            herMessage: followupText,
                            script: result.data.script,
                            reason: result.data.reason,
                            round: roundNumber
                        });
                        localStorage.setItem('ordem_fz_history', JSON.stringify(fzHistory));

                        const newCard = appendFzTurn(threadFeed, followupText, result.data, roundNumber);
                        newCard.scrollIntoView({ behavior: 'smooth', block: 'start' });
                        showToast('⚡ Tréplica liberada!');
                    } else {
                        if (followupInput) followupInput.value = followupText;
                        if (!result.no_credits && !result.auth_required) {
                            showToast(result.error || 'Erro ao continuar. Tente novamente.');
                        }
                    }
                } catch (e) {
                    loadingCard.remove();
                    if (followupInput) followupInput.value = followupText;
                    showToast('Falha de conexão. Tente novamente.');
                } finally {
                    btnFollowup.disabled = false;
                    btnFollowup.innerHTML = '<span>Desarmar Nova Resposta</span><i class="fa-solid fa-arrow-right"></i>';
                }
            });
        }

        // Resetar histórico da Friendzone (Iniciar Novo Desarme)
        if (btnReset) {
            btnReset.addEventListener('click', () => {
                localStorage.removeItem('ordem_fz_history');
                fzHistory = [];
                hideAbundanceTip('fzAbundanceTip');
                if (threadFeed) threadFeed.innerHTML = '';
                if (responseBox) responseBox.classList.add('hidden');
                if (initialInputContainer) initialInputContainer.classList.remove('hidden');
                if (inputEl) inputEl.value = '';
                if (followupInput) followupInput.value = '';
                document.getElementById('view-friendzone')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                showToast('Novo desarme iniciado.');
            });
        }
    }

    // Navegação entre Abas Principais
    function setupNavigation() {
        elements.navItems.forEach(item => {
            item.addEventListener('click', () => {
                triggerHaptic();
                const targetTab = item.dataset.tab;
                const proceedToTab = () => {
                    elements.navItems.forEach(n => n.classList.remove('active'));
                    item.classList.add('active');

                    // Garante que todas as abas principais alternem corretamente
                    const allTabPanes = document.querySelectorAll('.tab-pane');
                    allTabPanes.forEach(pane => {
                        if (pane.id === targetTab) {
                            pane.classList.add('active');
                        } else {
                            pane.classList.remove('active');
                        }
                    });

                    // Se clicou na aba Início (tab-scanner), volta a exibir o Hub com os 4 cards
                    if (targetTab === 'tab-scanner') {
                        const viewHub = document.getElementById('view-hub');
                        const toolViews = [
                            viewHub,
                            document.getElementById('view-oraculo'),
                            document.getElementById('view-coach'),
                            document.getElementById('view-desfibrilador'),
                            document.getElementById('view-friendzone'),
                            document.getElementById('view-profile-eval')
                        ];
                        toolViews.forEach(v => { if (v) v.classList.add('hidden'); });
                        if (viewHub) viewHub.classList.remove('hidden');
                    }

                    state.activeTab = targetTab;
                    if (targetTab === 'tab-protocolos') {
                        trackAppFunnelEvent('OfferModalOpen', {
                            source: 'planos_tab',
                            is_demo: localStorage.getItem('ordem_is_demo') === '1'
                        });
                    }
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                };

                const exitTriggerMap = {
                    'tab-protocolos': 'leave_tool_planos_tab',
                    'tab-arsenal': 'leave_tool_arsenal_tab',
                    'tab-scanner': 'leave_tool_home_nav'
                };
                if (exitTriggerMap[targetTab] && maybeInterceptToolExitWithFlashOffer(exitTriggerMap[targetTab], proceedToTab)) {
                    return;
                }
                proceedToTab();
            });
        });
    }

    // Seletor das 4 Fases Full-Width (De fora a fora)
    function setupPhaseRows() {
        elements.phaseCards.forEach(card => {
            card.addEventListener('click', () => {
                triggerHaptic();
                const phaseKey = card.dataset.phase;
                elements.phaseCards.forEach(c => c.classList.remove('active'));
                card.classList.add('active');
                state.selectedPhase = phaseKey;

                // Ajusta automaticamente o submodo mais provável para a fase escolhida
                const autoSubmode = (phaseKey === 'invasao') ? 'story' : (['conducao', 'extracao', 'fechamento'].includes(phaseKey) ? 'chat' : null);
                if (autoSubmode && state.selectedSubmode !== autoSubmode) {
                    state.selectedSubmode = autoSubmode;
                    elements.submodeCards.forEach(sc => {
                        sc.classList.toggle('active', sc.dataset.submode === autoSubmode);
                    });
                }

                updatePhaseBanner(phaseKey);

                // Recolhe o accordion de fases após escolher e volta ao upload
                const advPanel = document.getElementById('oraculoAdvancedPanel');
                const advBtn = document.getElementById('btnToggleOraculoAdvanced');
                const advChev = document.getElementById('oraculoAdvancedChevron');
                if (advPanel && !advPanel.classList.contains('hidden')) {
                    advPanel.classList.add('hidden');
                    if (advBtn) advBtn.setAttribute('aria-expanded', 'false');
                    if (advChev) advChev.style.transform = 'rotate(0deg)';
                }

                // Se houver arquivo ou texto selecionado, atualiza o label do botão
                if (hasOraculoInput()) {
                    elements.btnLabel.textContent = `DECODIFICAR ${phaseDefinitions[phaseKey].badge}`;
                }

                // Se os resultados já estiverem na tela, pede nova leitura real (nunca troca por respostas genéricas)
                if (hasOraculoInput() && !elements.resultsContainer.classList.contains('hidden')) {
                    elements.btnLabel.textContent = `RE-DECODIFICAR NA ${phaseDefinitions[phaseKey].badge}`;
                    showToast('Fase alterada. Toque em decodificar para nova leitura.');
                } else if (!hasOraculoInput()) {
                    const targetEl = elements.dropzone || document.querySelector('.submode-container');
                    if (targetEl && typeof targetEl.scrollIntoView === 'function') {
                        targetEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    }
                    showToast('Fase selecionada! Agora toque abaixo para enviar seu print.');
                }
            });
        });
    }

    function updatePhaseBanner(phaseKey) {
        const def = phaseDefinitions[phaseKey];
        if (!def) return;

        elements.missionTag.textContent = `OBJETIVO DA ${def.badge}`;
        elements.missionTitle.textContent = def.title;
        elements.missionDesc.textContent = def.desc;
        updateSubmodeUI();
    }

    // Seletor de Submodo (Story / Foto vs Conversa / Chat)
    function setupSubmodeSelector() {
        elements.submodeCards.forEach(card => {
            card.addEventListener('click', () => {
                triggerHaptic();
                const submode = card.dataset.submode;
                elements.submodeCards.forEach(c => c.classList.remove('active'));
                card.classList.add('active');
                state.selectedSubmode = submode;

                updateSubmodeUI();

                if (hasOraculoInput() && !elements.resultsContainer.classList.contains('hidden')) {
                    showToast('Modo alterado. Toque em decodificar para nova leitura.');
                }
            });
        });
    }

    function updateSubmodeUI() {
        const expl = submodeExplanations[state.selectedSubmode][state.selectedPhase];
        if (expl && elements.submodeExplText) {
            elements.submodeExplText.innerHTML = expl;
        }

        const uploadTitle = document.querySelector('.upload-title');
        if (uploadTitle) {
            if (state.selectedSubmode === 'story') {
                uploadTitle.textContent = 'Toque para carregar o print do Story ou Foto';
            } else {
                uploadTitle.textContent = 'Toque para carregar o print da Conversa / DM';
            }
        }
        updateOraculoAdvancedSummary();
    }

    function updateOraculoAdvancedSummary() {
        const badgeEl = document.getElementById('oraculoActivePhaseBadge');
        const titleEl = document.getElementById('oraculoActivePhaseTitle');
        const descEl = document.getElementById('oraculoActivePhaseDesc');
        if (!badgeEl || !titleEl || !descEl) return;

        if (state.selectedPhase === 'auto') {
            badgeEl.textContent = 'LEITURA DO MESTRE';
            titleEl.textContent = 'Auto-Diagnóstico de Fase';
            descEl.textContent = 'O Oráculo detecta a fase sozinho · Toque para escolher manualmente';
        } else {
            const def = phaseDefinitions[state.selectedPhase];
            badgeEl.textContent = def ? def.badge : 'FASE';
            titleEl.textContent = def ? def.title : 'Fase Selecionada';
            descEl.textContent = 'Fase selecionada · Toque para alterar';
        }
    }

    function setupOraculoAdvancedAccordion() {
        const toggleBtn = document.getElementById('btnToggleOraculoAdvanced');
        const panel = document.getElementById('oraculoAdvancedPanel');
        const chevron = document.getElementById('oraculoAdvancedChevron');
        if (!toggleBtn || !panel) return;
        toggleBtn.addEventListener('click', () => {
            triggerHaptic(10);
            const willOpen = panel.classList.contains('hidden');
            panel.classList.toggle('hidden', !willOpen);
            toggleBtn.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
            if (chevron) chevron.style.transform = willOpen ? 'rotate(180deg)' : 'rotate(0deg)';
        });
    }

    // Dropzone & Manipulação de Arquivo
    function setupDropzone() {
        const { dropzone, fileInput, btnClearImage } = elements;
        let lastPickerOpenAt = 0;
        let awaitingPickerFile = false;
        const rescueModal = document.getElementById('galleryRescueModal');
        const rescueOverlay = document.getElementById('galleryRescueOverlay');
        const btnCloseRescue = document.getElementById('btnCloseGalleryRescue');
        const btnModalTryAgain = document.getElementById('btnModalRescueTryAgain');
        const btnModalChrome = document.getElementById('btnModalRescueChrome');
        const iosRescueTip = document.getElementById('galleryRescueIosTip');

        if (isAndroidDevice()) {
            if (btnModalChrome) {
                btnModalChrome.classList.remove('hidden');
                btnModalChrome.addEventListener('click', () => {
                    triggerHaptic(20);
                    window.location.href = buildChromeIntentUrl('oraculo');
                });
            }
        } else if (iosRescueTip) {
            iosRescueTip.classList.remove('hidden');
        }

        function openGalleryRescueModal() {
            if (!rescueModal) return;
            triggerHaptic(18);
            rescueModal.classList.remove('hidden');
            trackAppFunnelEvent('GalleryRescueOpen', { source: 'oraculo_picker' });
        }

        function closeGalleryRescueModal() {
            if (rescueModal) rescueModal.classList.add('hidden');
        }

        if (rescueOverlay) rescueOverlay.addEventListener('click', closeGalleryRescueModal);
        if (btnCloseRescue) btnCloseRescue.addEventListener('click', closeGalleryRescueModal);
        if (btnModalTryAgain) btnModalTryAgain.addEventListener('click', closeGalleryRescueModal);

        function checkPickerCancelled() {
            if (!awaitingPickerFile) return;
            setTimeout(() => {
                if (awaitingPickerFile) {
                    awaitingPickerFile = false;
                    if ((isInAppWebView() || isAndroidDevice() || isIOSDevice()) && !state.selectedBase64) {
                        openGalleryRescueModal();
                    }
                }
            }, 450);
        }

        window.addEventListener('focus', checkPickerCancelled);
        document.addEventListener('visibilitychange', () => {
            if (!document.hidden) checkPickerCancelled();
        });

        dropzone.addEventListener('click', (e) => {
            if (e.target === fileInput || e.target.closest('#btnClearImage')) return;
            const isDemo = localStorage.getItem('ordem_is_demo') === '1';
            const dq = getStoredDemoQuotas();
            const cooldownSec = (isDemo && dq && dq.scan_used === 1) ? getLiveScanCooldownSeconds(dq) : 0;
            const hasSavedOrVisible = !elements.resultsContainer.classList.contains('hidden') || !!loadLastOracleScan();
            const warnModal = document.getElementById('clearImageCooldownModal');
            const warnClock = document.getElementById('clearWarnClock');

            if (cooldownSec > 0 && state.selectedBase64 && hasSavedOrVisible && warnModal) {
                triggerHaptic(20);
                if (warnClock) warnClock.textContent = formatMmSs(cooldownSec);
                warnModal.classList.remove('hidden');
                return;
            }
            const now = Date.now();
            if (now - lastPickerOpenAt < 600) return;
            lastPickerOpenAt = now;
            awaitingPickerFile = true;
            fileInput.click();
        });

        fileInput.addEventListener('change', (e) => {
            awaitingPickerFile = false;
            closeGalleryRescueModal();
            if (e.target.files && e.target.files[0]) {
                handleFile(e.target.files[0]);
            }
        });

        fileInput.addEventListener('cancel', () => {
            awaitingPickerFile = false;
            if ((isInAppWebView() || isAndroidDevice() || isIOSDevice()) && !state.selectedBase64) {
                openGalleryRescueModal();
            }
        });

        ['dragenter', 'dragover'].forEach(evt => {
            dropzone.addEventListener(evt, (e) => {
                e.preventDefault();
                e.stopPropagation();
                dropzone.classList.add('dragover');
            });
        });

        ['dragleave', 'drop'].forEach(evt => {
            dropzone.addEventListener(evt, (e) => {
                e.preventDefault();
                e.stopPropagation();
                dropzone.classList.remove('dragover');
            });
        });

        dropzone.addEventListener('drop', (e) => {
            if (e.dataTransfer.files && e.dataTransfer.files[0]) {
                handleFile(e.dataTransfer.files[0]);
            }
        });

        btnClearImage.addEventListener('click', (e) => {
            e.stopPropagation();
            triggerHaptic(20);
            const isDemo = localStorage.getItem('ordem_is_demo') === '1';
            const dq = getStoredDemoQuotas();
            const cooldownSec = (isDemo && dq && dq.scan_used === 1) ? getLiveScanCooldownSeconds(dq) : 0;
            const hasSavedOrVisible = !elements.resultsContainer.classList.contains('hidden') || !!loadLastOracleScan();
            const warnModal = document.getElementById('clearImageCooldownModal');
            const warnClock = document.getElementById('clearWarnClock');

            if (cooldownSec > 0 && hasSavedOrVisible && warnModal) {
                if (warnClock) warnClock.textContent = formatMmSs(cooldownSec);
                warnModal.classList.remove('hidden');
                return;
            }
            resetUpload();
        });

        // Barrinha para reabrir o último scan salvo e botões do Card Pós-Scan / Modal de Aviso no X
        const btnRestoreLastScan = document.getElementById('btnRestoreLastScan');
        if (btnRestoreLastScan) {
            btnRestoreLastScan.addEventListener('click', () => {
                triggerHaptic(18);
                restoreLastOracleScan();
            });
        }

        const btnPostScanUpgrade = document.getElementById('btnPostScanUpgrade');
        if (btnPostScanUpgrade) {
            btnPostScanUpgrade.addEventListener('click', () => {
                triggerHaptic(20);
                openOracleBlurredUnlockModal();
            });
        }

        const btnCoachPostUpgrade = document.getElementById('btnCoachPostUpgrade');
        if (btnCoachPostUpgrade) {
            btnCoachPostUpgrade.addEventListener('click', () => {
                triggerHaptic(20);
                openGlobalPaywallModal({ isDemo: true, tool: 'coach_post_result' });
            });
        }
        const btnDesfPostUpgrade = document.getElementById('btnDesfPostUpgrade');
        if (btnDesfPostUpgrade) {
            btnDesfPostUpgrade.addEventListener('click', () => {
                triggerHaptic(20);
                openGlobalPaywallModal({ isDemo: true, tool: 'desfibrilador_post_result' });
            });
        }
        const btnFzPostUpgrade = document.getElementById('btnFzPostUpgrade');
        if (btnFzPostUpgrade) {
            btnFzPostUpgrade.addEventListener('click', () => {
                triggerHaptic(20);
                openGlobalPaywallModal({ isDemo: true, tool: 'friendzone_post_result' });
            });
        }

        const clearWarnModalEl = document.getElementById('clearImageCooldownModal');
        const closeClearWarn = () => {
            if (clearWarnModalEl) clearWarnModalEl.classList.add('hidden');
        };
        const btnCloseClearWarn = document.getElementById('btnCloseClearWarn');
        const clearWarnOverlay = document.getElementById('clearWarnOverlay');
        const btnClearWarnKeep = document.getElementById('btnClearWarnKeep');
        const btnClearWarnUpgrade = document.getElementById('btnClearWarnUpgrade');
        const btnClearWarnProceed = document.getElementById('btnClearWarnProceed');

        if (btnCloseClearWarn) btnCloseClearWarn.addEventListener('click', closeClearWarn);
        if (clearWarnOverlay) clearWarnOverlay.addEventListener('click', closeClearWarn);
        if (btnClearWarnKeep) {
            btnClearWarnKeep.addEventListener('click', () => {
                triggerHaptic(15);
                closeClearWarn();
                if (elements.resultsContainer.classList.contains('hidden')) {
                    restoreLastOracleScan();
                } else {
                    elements.resultsContainer.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }
            });
        }
        if (btnClearWarnUpgrade) {
            btnClearWarnUpgrade.addEventListener('click', () => {
                triggerHaptic(20);
                closeClearWarn();
                const dq = getStoredDemoQuotas();
                openGlobalPaywallModal({ isDemo: true, cooldownSeconds: getLiveScanCooldownSeconds(dq) });
            });
        }
        if (btnClearWarnProceed) {
            btnClearWarnProceed.addEventListener('click', () => {
                triggerHaptic(15);
                closeClearWarn();
                resetUpload();
                showToast('Foto removida. Suas 3 respostas anteriores continuam salvas abaixo.');
            });
        }

        // Clique no Botão de Decodificar
        elements.btnScan.addEventListener('click', () => {
            if (!hasOraculoInput() || state.isScanning) return;
            runScanSequence();
        });

        // Clique no Botão de Recarregar +3 Novas Respostas (1 Token)
        if (elements.btnRegenerateOracle) {
            elements.btnRegenerateOracle.addEventListener('click', () => {
                runScanSequence({ isRegenerate: true });
            });
        }


    }

    function syncOraculoActionBtn() {
        const txtBtn = document.getElementById('btnOraculoTextSubmit');
        const hasText = !!(state.oraculoText && state.oraculoText.trim().length >= 3);
        if (txtBtn) txtBtn.disabled = !hasText;
        if (!elements.btnScan || !elements.btnLabel) return;
        if (hasOraculoInput()) {
            elements.btnScan.disabled = false;
            elements.btnLabel.textContent = `DECODIFICAR ${phaseDefinitions[state.selectedPhase].badge}`;
        } else {
            elements.btnScan.disabled = true;
            const txtPanel = document.getElementById('oraculoTextPanel');
            const txtOpen = !!(txtPanel && !txtPanel.classList.contains('hidden'));
            elements.btnLabel.textContent = txtOpen
                ? 'DIGITE A CONVERSA ACIMA PARA DECODIFICAR'
                : 'ENVIE O PRINT PARA DECODIFICAR';
        }
    }

    function setupOraculoTextFallback() {
        const toggleBtn = document.getElementById('btnToggleOraculoText');
        const panel = document.getElementById('oraculoTextPanel');
        const chevron = document.getElementById('oraculoTextChevron');
        const textInput = document.getElementById('oraculoTextInput');
        const clearBtn = document.getElementById('btnClearOraculoText');
        const btnTextSubmit = document.getElementById('btnOraculoTextSubmit');
        const rescueModal = document.getElementById('galleryRescueModal');
        const btnModalText = document.getElementById('btnModalRescueText');
        if (!panel || !textInput) return;

        function openTextFallbackPanel(shouldOpen) {
            panel.classList.toggle('hidden', !shouldOpen);
            if (toggleBtn) toggleBtn.setAttribute('aria-expanded', shouldOpen ? 'true' : 'false');
            if (chevron) chevron.style.transform = shouldOpen ? 'rotate(180deg)' : 'rotate(0deg)';
            syncOraculoActionBtn();
            if (shouldOpen) {
                setTimeout(() => {
                    textInput.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    textInput.focus();
                }, 60);
            }
        }

        if (btnTextSubmit) {
            btnTextSubmit.addEventListener('click', () => {
                if (!hasOraculoInput() || state.isScanning) return;
                if (textInput) textInput.blur();
                runScanSequence();
            });
        }

        if (toggleBtn) {
            toggleBtn.addEventListener('click', () => {
                triggerHaptic(12);
                openTextFallbackPanel(panel.classList.contains('hidden'));
            });
        }

        if (btnModalText) {
            btnModalText.addEventListener('click', () => {
                triggerHaptic(15);
                if (rescueModal) rescueModal.classList.add('hidden');
                openTextFallbackPanel(true);
            });
        }

        textInput.addEventListener('input', () => {
            state.oraculoText = textInput.value.trim();
            if (clearBtn) clearBtn.classList.toggle('hidden', state.oraculoText.length === 0);
            syncOraculoActionBtn();
        });

        if (clearBtn) {
            clearBtn.addEventListener('click', () => {
                triggerHaptic(10);
                textInput.value = '';
                state.oraculoText = '';
                clearBtn.classList.add('hidden');
                syncOraculoActionBtn();
            });
        }
    }

    function setupClipboardPaste() {
        window.addEventListener('paste', (e) => {
            const items = (e.clipboardData || e.originalEvent.clipboardData).items;
            for (let item of items) {
                if (item.type.indexOf('image') !== -1) {
                    const blob = item.getAsFile();
                    handleFile(blob);
                    showToast('Print colado da área de transferência!');
                    break;
                }
            }
        });
    }

    function drawSourceToJpeg(source, srcW, srcH, maxDim = 1280, quality = 0.86) {
        if (!srcW || !srcH) return null;
        let width = srcW;
        let height = srcH;
        if (width > maxDim || height > maxDim) {
            if (width > height) {
                height = Math.round((height * maxDim) / width);
                width = maxDim;
            } else {
                width = Math.round((width * maxDim) / height);
                height = maxDim;
            }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) return null;

        // Garante fundo branco para imagens com transparência (evita tela preta)
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(source, 0, 0, width, height);

        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        if (!dataUrl || dataUrl.length <= 200) return null;

        let isSolidWhite = false;
        let isSolidBlack = false;
        try {
            const gridCoords = [0.2, 0.5, 0.8];
            const gridPts = [];
            for (const gx of gridCoords) {
                for (const gy of gridCoords) {
                    gridPts.push(ctx.getImageData(Math.floor(width * gx), Math.floor(height * gy), 1, 1).data);
                }
            }
            isSolidBlack = gridPts.every(p => p[0] < 12 && p[1] < 12 && p[2] < 12);
            isSolidWhite = gridPts.every(p => p[0] >= 252 && p[1] >= 252 && p[2] >= 252);
        } catch (eScan) {}

        return { dataUrl, isSolidWhite, isSolidBlack };
    }

    // Compressor invisível à prova de canvas em branco (otimiza prints mobile, respeita EXIF e nunca sobrescreve foto real por JPEG branco)
    async function compressPrintDataUrl(rawDataUrl, maxDim = 1280, quality = 0.86, sourceFile = null) {
        if (!rawDataUrl || typeof rawDataUrl !== 'string' || !rawDataUrl.startsWith('data:image/')) {
            return rawDataUrl;
        }

        const isHeic = !!(
            (sourceFile && /\.heic$/i.test(sourceFile.name || '')) ||
            /^data:image\/hei[cf]/i.test(rawDataUrl)
        );
        const isWebDirect = /^data:image\/(jpeg|jpg|png|webp);base64,/i.test(rawDataUrl) && rawDataUrl.length <= 5500000;

        // 1) Tenta createImageBitmap primeiro (respeita orientação e evita canvas vazio no mobile)
        if (sourceFile && typeof createImageBitmap === 'function') {
            try {
                const bmp = await createImageBitmap(sourceFile);
                const rendered = drawSourceToJpeg(bmp, bmp.width, bmp.height, maxDim, quality);
                if (typeof bmp.close === 'function') bmp.close();
                if (rendered && !rendered.isSolidWhite) {
                    if (rendered.isSolidBlack) {
                        showToast('⚠️ Atenção: Este print veio todo preto (bloqueio de privacidade do celular/Instagram). Dica: no Story, segure a tela com um dedo e tire o print com os botões físicos.', 7000);
                    }
                    return rendered.dataUrl;
                }
            } catch (eBmp) {}
        }

        // 2) Fallback com Image() + await img.decode() antes de pintar no canvas
        const decodedRender = await new Promise((resolve) => {
            try {
                const img = new Image();
                img.onload = async () => {
                    try {
                        if (typeof img.decode === 'function') {
                            await img.decode().catch(() => {});
                        }
                        const w = img.naturalWidth || img.width;
                        const h = img.naturalHeight || img.height;
                        resolve(drawSourceToJpeg(img, w, h, maxDim, quality));
                    } catch (eDraw) {
                        resolve(null);
                    }
                };
                img.onerror = () => resolve(null);
                img.src = rawDataUrl;
            } catch (eImg) {
                resolve(null);
            }
        });

        if (decodedRender) {
            if (!decodedRender.isSolidWhite) {
                if (decodedRender.isSolidBlack) {
                    showToast('⚠️ Atenção: Este print veio todo preto (bloqueio de privacidade do celular/Instagram). Dica: no Story, segure a tela com um dedo e tire o print com os botões físicos.', 7000);
                }
                return decodedRender.dataUrl;
            }
            // Trava anti-sobrescrita branca: nunca joga fora uma imagem JPEG/PNG/WebP válida por um canvas em branco
            if (isWebDirect) {
                return rawDataUrl;
            }
            showToast('⚠️ Essa imagem ficou em branco (comum em fotos protegidas do Instagram/WhatsApp ou formato incompatível do celular). Dica: abra a foto na tela, segure o dedo para pausar e tire um print pelos botões do celular!', 8000);
            return decodedRender.dataUrl;
        }

        if (isHeic) {
            showToast('⚠️ Formato HEIC do iPhone não suportado direto pelo navegador. Abra a foto na galeria, tire um print e envie o print aqui!', 8000);
        }
        return rawDataUrl;
    }

    function handleFile(file) {
        if (!file || (!file.type.startsWith('image/') && !file.name.match(/\.(jpg|jpeg|png|webp|heic|bmp|gif)$/i))) {
            showToast('Envie apenas arquivos de imagem (print do celular, Instagram ou WhatsApp).');
            return;
        }

        state.selectedFile = file;
        state.selectedBase64 = null;
        state.oraculoText = '';
        state.lastOptions = [];
        const txtEl = document.getElementById('oraculoTextInput');
        const txtClr = document.getElementById('btnClearOraculoText');
        if (txtEl) txtEl.value = '';
        if (txtClr) txtClr.classList.add('hidden');
        elements.btnScan.disabled = true;
        elements.btnLabel.textContent = 'CARREGANDO NOVO PRINT...';
        elements.resultsContainer.classList.add('hidden');
        if (elements.scanBlackAlert) elements.scanBlackAlert.classList.add('hidden');
        updateRestoreLastScanBar();
        updateOracleRegenerateBar();

        const reader = new FileReader();
        reader.onload = async (e) => {
            const rawDataUrl = e.target.result;
            elements.previewImg.src = rawDataUrl;
            state.selectedBase64 = await compressPrintDataUrl(rawDataUrl, 1280, 0.86, file);
            elements.fileInput.value = '';
            elements.uploadPlaceholder.classList.add('hidden');
            elements.previewWrapper.classList.remove('hidden');
            elements.btnScan.disabled = false;
            elements.btnLabel.textContent = `DECODIFICAR ${phaseDefinitions[state.selectedPhase].badge}`;
            triggerHaptic();
        };
        reader.onerror = () => {
            showToast('Erro ao ler a imagem. Tente selecionar novamente.');
        };
        reader.readAsDataURL(file);
    }

    function resetUpload() {
        state.selectedFile = null;
        state.selectedBase64 = null;
        state.lastOptions = [];
        state.scanCount = 0;
        if (elements.scanBlackAlert) elements.scanBlackAlert.classList.add('hidden');
        elements.fileInput.value = '';
        elements.previewImg.src = '';
        elements.previewWrapper.classList.add('hidden');
        elements.uploadPlaceholder.classList.remove('hidden');
        elements.previewWrapper.classList.remove('scanning');
        elements.resultsContainer.classList.add('hidden');
        syncOraculoActionBtn();
        updateRestoreLastScanBar();
        updateOracleRegenerateBar();
    }

    function showScanAlertCard(mode, customReason = '', customRec = '') {
        if (!elements.scanBlackAlert) return;
        const titleEl = document.getElementById('scanAlertTitle');
        const descEl = document.getElementById('scanAlertDesc');
        const listEl = document.getElementById('scanAlertList');

        if (mode === 'black') {
            if (titleEl) titleEl.textContent = 'Captura Bloqueada, Preta ou em Branco';
            if (descEl) descEl.textContent = 'O celular, o Instagram ou o WhatsApp bloqueou a imagem por proteção de privacidade (deixando a foto preta ou em branco). Para não chutar respostas no escuro, a leitura foi pausada.';
            if (listEl) {
                listEl.innerHTML = `
                    <li><strong>Por que ficou preta ou em branco?</strong> Apps como Instagram e WhatsApp aplicam proteção anti-print em alguns Stories e fotos, e certos formatos salvos no celular (como HEIC) podem carregar em branco.</li>
                    <li><strong>Como resolver no Story ou foto:</strong> Segure o dedo na imagem para pausar e limpar os ícones da tela e tire um <strong>print novo pelos botões físicos do celular</strong>.</li>
                    <li><strong>Se veio da galeria:</strong> Abra a foto em tela cheia na galeria, tire um print dela e envie esse print aqui.</li>
                `;
            }
        } else {
            if (titleEl) titleEl.textContent = 'Não Foi Possível Ler a Imagem com Nitidez';
            if (descEl) descEl.textContent = (customReason || 'A imagem chegou borrada, cortada ou em branco.') + ' Isso costuma acontecer quando o Instagram/WhatsApp bloqueia a captura por privacidade, a foto ainda não terminou de carregar ou o formato salvo no celular ficou em branco. Para não adivinhar errado, o Mestre pausou a leitura.';
            if (listEl) {
                const extraTip = customRec ? `<li><strong>Detalhe desta imagem:</strong> ${escapeHtml(customRec)}</li>` : '';
                listEl.innerHTML = `
                    ${extraTip}
                    <li><strong>Por que segurar a foto e tirar print?</strong> Segurar o dedo na tela pausa o Story, tira os ícones da frente e garante que o print salve uma imagem comum (sem ficar em branco ou borrada).</li>
                    <li><strong>Se a foto da galeria ficou em branco:</strong> Abra a foto em tela cheia na sua galeria, tire um <strong>print pelos botões do celular</strong> e envie esse print aqui.</li>
                    <li><strong>Para Conversas (DM / WhatsApp):</strong> Deixe as últimas mensagens bem visíveis, nítidas e sem cortes na tela antes de tirar o print.</li>
                `;
            }
        }

        elements.scanBlackAlert.classList.remove('hidden');
        elements.scanBlackAlert.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }

    function updateOracleRegenerateBar() {
        if (!elements.oracleRegenerateBox) return;
        const isDemo = localStorage.getItem('ordem_is_demo') === '1';
        const canRegenerate = !isDemo && !!(hasOraculoInput() && elements.resultsContainer && !elements.resultsContainer.classList.contains('hidden'));
        elements.oracleRegenerateBox.classList.toggle('hidden', !canRegenerate);
    }

    function collectVisibleOracleOptionTexts() {
        if (!elements.resultsContainer || elements.resultsContainer.classList.contains('hidden')) return [];
        return ['textOption1', 'textOption2', 'textOption3']
            .map(id => {
                const el = document.getElementById(id);
                return el && el.textContent ? el.textContent.trim() : '';
            })
            .filter(Boolean);
    }

    // Execução da Sequência de Escaneamento
    async function runScanSequence(opts = null) {
        if (state.isScanning) return;
        const isRegenerate = !!(opts && opts.isRegenerate === true);
        const confirmExtraCredit = !!(opts && opts.confirmExtraCredit === true);

        if (!hasOraculoInput()) {
            showToast('Envie o print ou cole a mensagem dela para gerar as respostas.');
            return;
        }

        if (!localStorage.getItem('ordem_auth_token')) {
            openAuthGateForUnlock({
                kicker: 'LEITURA GRÁTIS DO ORÁCULO · QUASE LÁ',
                title: 'Onde liberamos a leitura da sua conversa?',
                subtitle: 'Coloque seu melhor e-mail e WhatsApp abaixo para o Mestre destravar o diagnóstico e sua resposta agora (100% grátis, sem cartão):',
                btnLabel: 'LIBERAR LEITURA DO MESTRE AGORA ⚡',
                onUnlocked: () => runScanSequence(opts)
            });
            return;
        }

        // Pré-checagem instantânea de cota no modo Demo ou créditos para regenerar (+3 respostas)
        const isDemo = localStorage.getItem('ordem_is_demo') === '1';
        if (isDemo) {
            const dq = getStoredDemoQuotas();
            if (dq) {
                if (dq.scan_used >= (dq.scan_limit || 1)) {
                    openGlobalPaywallModal({
                        isDemo: true,
                        tool: 'scan',
                        customBadge: 'LEITURA GRATUITA CONCLUÍDA',
                        customTitle: 'Desbloqueie as 2 Respostas Mais Fortes + Scans Diários.',
                        customDesc: 'Você já concluiu sua leitura gratuita no Oráculo. Escolha seu plano abaixo (a partir de R$ 37,90/mês) para liberar na hora:'
                    });
                    return;
                }
            }
        } else if (isRegenerate && getGlobalCredits() < 1) {
            openGlobalPaywallModal({
                isDemo: false,
                tool: 'scan',
                customDesc: 'Seus tokens acabaram. Recarregue seus tokens no Arsenal ou faça upgrade para gerar 3 novas respostas.'
            });
            return;
        }

        state.isScanning = true;
        triggerHaptic(40);

        if (elements.scanBlackAlert) elements.scanBlackAlert.classList.add('hidden');
        elements.previewWrapper.classList.add('scanning');
        elements.btnScan.disabled = true;
        const responsesStack = elements.resultsContainer ? elements.resultsContainer.querySelector('.responses-stack') : null;
        if (isRegenerate) {
            if (elements.btnRegenerateOracle) elements.btnRegenerateOracle.disabled = true;
            if (elements.regenBtnContent) elements.regenBtnContent.classList.add('hidden');
            if (elements.regenBtnLoading) elements.regenBtnLoading.classList.remove('hidden');
            if (responsesStack) responsesStack.classList.add('regenerating');
        } else {
            elements.scanSpinner.classList.remove('hidden');
            elements.btnLabel.textContent = 'ANALISANDO CENÁRIO & SINAIS...';
        }

        const visibleTexts = collectVisibleOracleOptionTexts();
        const effectivePreviousOptions = Array.from(new Set([
            ...(Array.isArray(state.lastOptions) ? state.lastOptions : []),
            ...visibleTexts
        ])).slice(-12);

        let scanOk = false;
        let isAlertShown = false;
        let isPaywallOrCooldown = false;
        try {
            const result = await callOrdemEndpoint('scan', {
                image: state.selectedBase64 || '',
                text_context: state.selectedBase64 ? '' : state.oraculoText,
                phase: state.selectedPhase,
                submode: state.selectedSubmode,
                regenerate: isRegenerate,
                confirm_extra_credit: confirmExtraCredit,
                previous_options: effectivePreviousOptions
            });

            if (result && result.confirm_extra_credit_required) {
                isPaywallOrCooldown = true;
                openExtraCreditScanModal(
                    result.daily_scans,
                    result.credits,
                    () => runScanSequence({ isRegenerate: false, confirmExtraCredit: true }),
                    false
                );
            } else if (result && (result.scan_cooldown || result.no_credits || result.auth_required)) {
                isPaywallOrCooldown = true;
            } else if (result && result.network_error) {
                showToast(result.error || 'Falha de conexão. Verifique sua internet e tente novamente.');
            } else if (result && result.is_black_image) {
                isAlertShown = true;
                showScanAlertCard('black');
                showToast('⚠️ Imagem preta detectada! Veja a recomendação abaixo.');
            } else if (result && result.is_unreadable_image) {
                isAlertShown = true;
                showScanAlertCard('unreadable', result.reason, result.recommendation);
                showToast('⚠️ Imagem pouco visível ou borrada! Veja como melhorar abaixo.', 6000);
            } else if (result && result.success && result.data && Array.isArray(result.data.options) && result.data.options.length >= 3) {
                // SUCESSO REAL VIA IA
                renderRealAIResponse(result.data);
                saveLastOracleScan(result.data);
                const newTexts = result.data.options
                    .map(o => (o && o.text ? String(o.text).trim() : ''))
                    .filter(Boolean);
                const merged = [...effectivePreviousOptions, ...newTexts];
                state.lastOptions = Array.from(new Set(merged)).slice(-12);
                scanOk = true;
                if (isRegenerate && elements.resultsContainer) {
                    const cards = elements.resultsContainer.querySelectorAll('.response-card');
                    cards.forEach(c => {
                        c.classList.remove('regen-fresh');
                        void c.offsetWidth;
                        c.classList.add('regen-fresh');
                    });
                    setTimeout(() => {
                        cards.forEach(c => c.classList.remove('regen-fresh'));
                    }, 1200);
                }
                state.scanCount = (state.scanCount || 0) + 1;
                if (isDemo) {
                    if (result.flash_offer) {
                        saveFlashOfferState(result.flash_offer);
                        syncFlashOfferUI();
                    }
                    if (isFlashOfferActive() && !flashAutoShownThisSession) {
                        if (flashAutoOpenTimeoutId) clearTimeout(flashAutoOpenTimeoutId);
                        flashAutoOpenTimeoutId = setTimeout(() => {
                            if (isFlashOfferActive() && !flashAutoShownThisSession) {
                                flashAutoShownThisSession = true;
                                openFlashOfferModal('post_scan_12s');
                            }
                        }, 12000);
                    }
                    showToast('🔥 Leitura concluída! Opção 1 liberada — toque nas 2 respostas borradas abaixo para desbloquear!', 6500);
                } else if (isRegenerate) {
                    if (result.daily_scans) syncDailyScansBadge(result.daily_scans);
                    showToast('✨ 3 novas respostas geradas (-1 token)!');
                } else if (result.used_extra_credit_for_scan) {
                    if (result.daily_scans) syncDailyScansBadge(result.daily_scans);
                    if (result.credits && typeof result.credits.total === 'number') syncGlobalCredits(result.credits.total);
                    showToast('✨ Decodificação concluída! (-1 crédito extra após limite diário)');
                } else {
                    if (result.daily_scans) {
                        syncDailyScansBadge(result.daily_scans);
                        if (result.daily_scans.limit < 500) {
                            showToast(`Decodificação concluída! (${result.daily_scans.remaining}/${result.daily_scans.limit} scans restantes hoje)`);
                        } else {
                            showToast('Decodificação do Mestre concluída!');
                        }
                    } else {
                        showToast('Decodificação do Mestre concluída!');
                    }
                }
            } else {
                isAlertShown = true;
                showScanAlertCard('unreadable', 'Não conseguimos enxergar os detalhes ou o texto deste print com clareza suficiente.', 'Segure a imagem na tela e tire um novo print mais nítido e bem visível.');
                showToast('⚠️ Não foi possível ler o print com nitidez. Veja a recomendação.', 6000);
            }
        } catch (err) {
            console.warn('Falha no scan:', err);
            showToast('Falha de conexão na leitura do print. Verifique a internet e tente de novo.');
        } finally {
            state.isScanning = false;
            elements.previewWrapper.classList.remove('scanning');
            elements.btnScan.disabled = false;
            elements.scanSpinner.classList.add('hidden');
            if (elements.btnRegenerateOracle) elements.btnRegenerateOracle.disabled = false;
            if (elements.regenBtnContent) elements.regenBtnContent.classList.remove('hidden');
            if (elements.regenBtnLoading) elements.regenBtnLoading.classList.add('hidden');
            if (responsesStack) responsesStack.classList.remove('regenerating');

            if (scanOk) {
                elements.btnLabel.textContent = `DECODIFICAR NOVAMENTE`;
                elements.resultsContainer.classList.remove('hidden');
                updateRestoreLastScanBar();
                updateOracleRegenerateBar();
                if (isRegenerate) {
                    const stackEl = elements.resultsContainer.querySelector('.responses-stack');
                    (stackEl || elements.resultsContainer).scrollIntoView({ behavior: 'smooth', block: 'start' });
                } else {
                    elements.resultsContainer.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }
            } else if (isPaywallOrCooldown) {
                elements.btnLabel.textContent = `DECODIFICAR ${phaseDefinitions[state.selectedPhase].badge}`;
                updateOracleRegenerateBar();
            } else if (isAlertShown) {
                elements.btnLabel.textContent = `ENVIAR NOVO PRINT MAIS VISÍVEL`;
                elements.resultsContainer.classList.add('hidden');
                updateOracleRegenerateBar();
            } else {
                elements.btnLabel.textContent = `TENTAR DECODIFICAR DE NOVO`;
                updateOracleRegenerateBar();
            }
            triggerHaptic(50);
        }
    }

    function getLastOracleScanKey() {
        const email = (localStorage.getItem('ordem_vip_email') || 'guest').trim().toLowerCase();
        return 'ordem_last_oracle_scan_' + email;
    }

    function saveLastOracleScan(data) {
        if (!data || !Array.isArray(data.options) || data.options.length < 3) return;
        try {
            localStorage.setItem(getLastOracleScanKey(), JSON.stringify({ data, savedAt: Date.now() }));
        } catch (e) {}
    }

    function loadLastOracleScan() {
        try {
            const raw = localStorage.getItem(getLastOracleScanKey());
            if (!raw) return null;
            const parsed = JSON.parse(raw);
            if (parsed && parsed.data && Array.isArray(parsed.data.options) && parsed.data.options.length >= 3) {
                return parsed.data;
            }
        } catch (e) {}
        return null;
    }

    function updateRestoreLastScanBar() {
        const btn = document.getElementById('btnRestoreLastScan');
        if (!btn) return;
        const hasSaved = !!loadLastOracleScan();
        const isResultsHidden = elements.resultsContainer ? elements.resultsContainer.classList.contains('hidden') : true;
        if (hasSaved && isResultsHidden) {
            btn.classList.remove('hidden');
        } else {
            btn.classList.add('hidden');
        }
    }

    function restoreLastOracleScan() {
        const saved = loadLastOracleScan();
        if (!saved) {
            showToast('Nenhum scan anterior encontrado neste dispositivo.');
            return;
        }
        renderRealAIResponse(saved);
        if (Array.isArray(saved.options)) {
            state.lastOptions = Array.from(new Set(
                saved.options.map(o => (o && o.text ? String(o.text).trim() : '')).filter(Boolean)
            )).slice(-12);
        }
        if (elements.resultsContainer) {
            elements.resultsContainer.classList.remove('hidden');
            updateRestoreLastScanBar();
            updateOracleRegenerateBar();
            elements.resultsContainer.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
        syncDemoQuotasUI();
        applyOracleDemoBlurState();
        showToast('📋 Leitura anterior recarregada!');
    }

    function renderRealAIResponse(data) {
        if (data.intel) {
            if (data.intel.phase) document.getElementById('intelPhase').textContent = data.intel.phase;
            if (data.intel.termometro) document.getElementById('intelInterest').textContent = data.intel.termometro;
            if (data.intel.gancho) document.getElementById('intelHook').textContent = data.intel.gancho;

            const diagEl = document.getElementById('intelDiagnosisText');
            if (diagEl && data.intel.diagnosis) {
                diagEl.style.whiteSpace = 'pre-line';
                diagEl.textContent = data.intel.diagnosis;
            }

            // Se o Oráculo detectou o tipo de print (story vs chat), sincroniza a caixinha automaticamente
            if (data.intel.detected_submode) {
                const detectedSub = data.intel.detected_submode.toLowerCase();
                const targetSubCard = document.querySelector(`.submode-card[data-submode="${detectedSub}"]`);
                if (targetSubCard) {
                    elements.submodeCards.forEach(c => c.classList.remove('active'));
                    targetSubCard.classList.add('active');
                    state.selectedSubmode = detectedSub;
                    updateSubmodeUI();
                }
            }

            // Se o Oráculo detectou a fase e estávamos no modo auto, atualiza os cards visualmente
            if (data.intel.detected_phase_key) {
                const detectedKey = data.intel.detected_phase_key.toLowerCase();
                const targetCard = document.querySelector(`.phase-card-row[data-phase="${detectedKey}"]`);
                if (targetCard) {
                    elements.phaseCards.forEach(c => c.classList.remove('active'));
                    targetCard.classList.add('active');
                    state.selectedPhase = detectedKey;
                    updatePhaseBanner(detectedKey);
                }
            }
        }

        if (data.options && data.options.length >= 3) {
            const formatAdviceHtml = (str) => {
                if (!str) return '';
                return str
                    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
                    .replace(/\\n/g, '<br>')
                    .replace(/\n/g, '<br>');
            };

            document.getElementById('textOption1').textContent = data.options[0].text;
            document.getElementById('textOption2').textContent = data.options[1].text;
            document.getElementById('textOption3').textContent = data.options[2].text;

            if (data.options[2].badge) {
                const opt3BadgeEl = document.getElementById('option3Type');
                if (opt3BadgeEl) opt3BadgeEl.textContent = data.options[2].badge;
            }

            const desc1 = document.getElementById('intelDescOption1');
            const desc2 = document.getElementById('intelDescOption2');
            const desc3 = document.getElementById('intelDescOption3');
            if (desc1) desc1.innerHTML = formatAdviceHtml(data.options[0].advice);
            if (desc2) desc2.innerHTML = formatAdviceHtml(data.options[1].advice);
            if (desc3) desc3.innerHTML = formatAdviceHtml(data.options[2].advice);

            if (window.saveActivityHistory) {
                const hookTitle = (data.intel && data.intel.gancho) ? `Print Analisado: ${data.intel.gancho}` : 'Análise de Print via Visão Computacional';
                window.saveActivityHistory('O ORÁCULO (SCANNER)', hookTitle, data.options[0].text, 'view-oraculo');
            }
        }
        applyOracleDemoBlurState();
    }

    function applyPhaseResponses(phaseKey) {
        const def = phaseDefinitions[phaseKey] || phaseDefinitions.invasao;
        if (!def) return;

        document.getElementById('intelPhase').textContent = def.intel.phase;
        document.getElementById('intelInterest').textContent = def.intel.termometro;
        document.getElementById('intelHook').textContent = def.intel.gancho;

        const diagEl = document.getElementById('intelDiagnosisText');
        if (diagEl) {
            diagEl.textContent = def.desc;
        }

        document.getElementById('textOption1').textContent = def.responses.opt1;
        document.getElementById('textOption2').textContent = def.responses.opt2;
        document.getElementById('textOption3').textContent = def.responses.opt3;

        // Injetar Parecer do Expert / Dicas de Uso
        const desc1 = document.getElementById('intelDescOption1');
        const desc2 = document.getElementById('intelDescOption2');
        const desc3 = document.getElementById('intelDescOption3');
        if (desc1) desc1.innerHTML = def.advice.opt1;
        if (desc2) desc2.innerHTML = def.advice.opt2;
        if (desc3) desc3.innerHTML = def.advice.opt3;

        document.getElementById('option3Type').textContent = def.opt3Badge;
    }

    // Setup da Aba de Planos (Paywall e Seleção Dinâmica)
    function setupPlansTab() {
        const planCards = document.querySelectorAll('.plan-card');
        const ctaBtn = document.getElementById('btnSubscribeCTA');

        planCards.forEach(card => {
            card.addEventListener('click', () => {
                triggerHaptic(20);
                planCards.forEach(c => c.classList.remove('active'));
                card.classList.add('active');

                const planType = card.dataset.plan;
                const checkoutUrl = card.dataset.checkout;
                const price = card.dataset.price;

                if (ctaBtn && checkoutUrl) {
                    const cleanBase = checkoutUrl.split('?')[0];
                    ctaBtn.setAttribute('data-base-href', cleanBase);
                    ctaBtn.href = decorateKiwifyUrlWithEmail(cleanBase);

                    if (planType === 'anual') {
                        ctaBtn.setAttribute('data-plan-name', 'Plano Anual PRO - Mestre da Ordem');
                        ctaBtn.setAttribute('data-plan-price', '197.90');
                        ctaBtn.innerHTML = `<span>LIBERAR ANUAL COMPLETO · R$ ${price}</span><i class="fa-solid fa-arrow-right"></i>`;
                    } else if (planType === 'trimestral') {
                        ctaBtn.setAttribute('data-plan-name', 'Plano Trimestral - Membro Conselheiro');
                        ctaBtn.setAttribute('data-plan-price', '97.90');
                        ctaBtn.innerHTML = `<span>LIBERAR TRIMESTRAL · R$ ${price}</span><i class="fa-solid fa-arrow-right"></i>`;
                    } else {
                        ctaBtn.setAttribute('data-plan-name', 'Plano Mensal - Membro Guardiao');
                        ctaBtn.setAttribute('data-plan-price', '37.90');
                        ctaBtn.innerHTML = `<span>LIBERAR MENSAL · R$ ${price}</span><i class="fa-solid fa-arrow-right"></i>`;
                    }
                    ctaBtn.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                }
            });
        });
    }

    function renderGrimorioGuide(guideKey) {
        const guide = grimorioGuides[guideKey];
        if (!guide) return;

        elements.grimorioContent.innerHTML = `
            <span class="guide-rule-pill"><i class="fa-solid fa-crown"></i> REGRA DE OURO</span>
            <h3 class="guide-heading">${guide.title}</h3>
            <p class="guide-text">${guide.desc}</p>

            <div class="guide-section-box">
                <div class="box-title">
                    <i class="fa-solid fa-triangle-exclamation"></i> O ERRO CLÁSSICO DO VÁCUO
                </div>
                <div class="box-content">
                    ${guide.error}
                </div>
            </div>

            <div class="guide-section-box">
                <div class="box-title gold">
                    <i class="fa-solid fa-key"></i> O SEGREDO COMPORTAMENTAL
                </div>
                <div class="box-content">
                    ${guide.secret}
                </div>
            </div>

            <div class="guide-section-box" style="border-left: 3px solid var(--accent-gold);">
                <div class="box-title gold">
                    <i class="fa-solid fa-scroll"></i> SCRIPT CORINGA DESTE GUIA
                </div>
                <div class="box-content" id="grimorioScript_${guideKey}" style="font-style: italic; color: #ffffff; margin-bottom: 10px;">
                    ${guide.script}
                </div>
                <div style="display: flex; justify-content: flex-end;">
                    <button class="btn-copy" data-target="grimorioScript_${guideKey}">
                        <i class="fa-regular fa-copy"></i>
                        <span>Copiar Script</span>
                    </button>
                </div>
            </div>
        `;

        setupCopyButtons();
    }

    // ==========================================================================
    // ARSENAL & MODAL DE CONTEÚDO LIBERADO (LIVROS DIGITAIS PREMIUM & VÍDEO-AULAS)
    // ==========================================================================
    const moduleContentDatabase = {
        'perfil-magnetico': {
            isEbook: true,
            title: "Como Criar um Perfil Magnético",
            subtitle: "A Engenharia Visual, Neurocópia & Semiótica de Alto Status no Instagram",
            author: "Conselho Estratégico · Ordem Oculta",
            edition: "Edição Definitiva 2027 · 54 Páginas",
            readTime: "35 min de leitura",
            pdfFile: "Como-Criar-um-Perfil-Magnetico-Edicao-Oficial.pdf",
            sections: [
                {
                    type: "cover",
                    navTitle: "Capa do Livro",
                    title: "Como Criar um Perfil Magnético",
                    html: `
                        <div class="book-cover-view"><div class="pm-reader-cover" style="--cover: url('assets/cover-perfil-magnetico.jpg');"></div>
                            <span class="book-cover-badge"><i class="fa-solid fa-crown"></i> ORDEM OCULTA · EDIÇÃO DEFINITIVA</span>
                            <div class="book-cover-crest">
                                <i class="fa-solid fa-camera-retro"></i>
                            </div>
                            <h2 class="book-cover-title">Como Criar um<br><span class="gradient">Perfil Magnético</span></h2>
                            <p class="book-cover-subtitle">O Manual Definitivo de Semiótica Visual, Neurocópia de Bio, Arquitetura de Destaques e Stories de Alto Status no Instagram.</p>
                            
                            <div class="book-meta-strip">
                                <span><i class="fa-solid fa-book-open" style="color: var(--accent-gold);"></i> <strong>54 Páginas</strong></span>
                                <span><i class="fa-solid fa-clock" style="color: var(--accent-gold);"></i> <strong>35 min</strong> de leitura</span>
                                <span><i class="fa-solid fa-certificate" style="color: var(--accent-green);"></i> <strong>Edição 2027</strong></span>
                            </div>

                            <button class="btn-start-reading-book" id="btnCoverStartRead">
                                <span>ABRIR LIVRO & VER SUMÁRIO</span>
                                <i class="fa-solid fa-arrow-right"></i>
                            </button>
                        </div>
                    `
                },
                {
                    type: "toc",
                    navTitle: "Sumário Geral",
                    title: "Sumário Executivo do Livro",
                    html: `
                        <div class="book-toc-view">
                            <div class="toc-header-row">
                                <span class="toc-header-title"><i class="fa-solid fa-list-ol"></i> ÍNDICE DE CAPÍTULOS & PROTOCOLOS</span>
                                <span class="toc-time-badge"><i class="fa-solid fa-clock"></i> 35 min total</span>
                            </div>
                            <div class="book-toc-list" id="bookTocList">
                                <!-- Preenchido dinamicamente com os capítulos -->
                            </div>
                        </div>
                    `
                },
                {
                    type: "chapter",
                    number: "INTRO",
                    navTitle: "Introdução",
                    title: "Introdução: A Era do Julgamento de 3 Segundos",
                    readTime: "3 min",
                    content: `
                        <p class="reader-dropcap">
                            O Instagram deixou de ser uma simples rede social de fotos há muitos anos. Hoje, ele é o seu <strong>currículo social, estético e sexual</strong>. Antes de qualquer mulher responder à sua primeira mensagem ou aceitar um convite para sair, ela fará uma varredura visual no seu perfil que dura em média exatos <strong>3 segundos</strong>.
                        </p>
                        <p>
                            Nesses 3 segundos inconscientes, a mente dela não analisa racionalmente quem você é por dentro, seus diplomas ou sua bondade de coração. O cérebro primitivo dela busca pistas biológicas de sobrevivência e reprodução: <em>"Esse homem tem status? Ele tem amigos? Ele é confiante ou é um esquisito que implora atenção na DM? Ele tem bom gosto ou é descuidado?"</em>
                        </p>
                        <div class="reader-callout">
                            <strong><i class="fa-solid fa-eye"></i> O Princípio da Pré-Seleção:</strong>
                            Mulheres bonitas não têm tempo para investigar se você é um cara legal. Elas compram a embalagem antes de abrir o presente. Se sua embalagem transmite carência, desleixo ou pose forçada, sua conversa já começou morta.
                        </div>
                        <p>
                            Neste livro, você não aprenderá a fingir ser rico ou a alugar carros de luxo para ostentar na internet. Homens que forçam ostentação são imediatamente detectados como farsantes. Você aprenderá a <strong>extrair a sua melhor versão</strong>, calibrar ângulos, luz natural, cortes de roupa, neurocópia de bio e storytelling de bastidores para transmitir o peso de um homem raro.
                        </p>
                    `
                },
                {
                    type: "chapter",
                    number: "CAP 01",
                    navTitle: "Cap. 1: Os 5 Erros Fatais",
                    title: "Capítulo 1: A Desconstrução dos 5 Erros Fatais do Homem Médio",
                    readTime: "5 min",
                    content: `
                        <p>
                            Antes de construir o seu perfil magnético, você precisa estancar o sangramento. 95% dos homens cometem ao menos três destes cinco erros fatais sem perceber:
                        </p>

                        <h4>1. A Selfie no Espelho da Academia com Cara de Bravo</h4>
                        <p>
                            Treinar é excelente; postar foto com o celular na frente do rosto e cara de assassino transmite imaturidade e necessidade de validação barata. Passa a impressão de que seu único valor no mundo é um bíceps contraído.
                        </p>

                        <h4>2. A Bio Bíblica ou com Frases de Efeito Clichês</h4>
                        <p>
                            Frases como <em>"Vivendo um dia de cada vez 🙏"</em>, <em>"Lobo solitário 🐺"</em> ou listas arrogantes de cargos corporativos gritam desespero de autoafirmação. A bio deve gerar curiosidade sutil, não um relatório do RH.
                        </p>

                        <h4>3. O Feed 'Cemitério de Momentos'</h4>
                        <p>
                            Fotos escuras, com comida mal apresentada, foto de cachorro com resolução borrada, prints de piadas ou 5 fotos consecutivas no mesmo ângulo e com a mesma camisa. O seu feed é uma galeria de arte, não a lixeira da sua galeria do celular.
                        </p>

                        <h4>4. Ausência Total de Prova Social Humana</h4>
                        <p>
                            Se no seu perfil só existem fotos suas sozinho, o subconsciente dela acende o sinal de alerta: <em>"Por que esse cara nunca está com ninguém? Ele não tem amigos? Ninguém gosta dele?"</em>.
                        </p>

                        <h4>5. Destaques Caóticos ou Inexistentes</h4>
                        <p>
                            Destaques vazios ou com nomes infantis ("Rolês 🤪", "Comidas 🍕") jogam fora a melhor ferramenta de conversão orgânica do Instagram.
                        </p>

                        <div class="comparative-grid">
                            <div class="comp-col bad">
                                <h6><i class="fa-solid fa-xmark"></i> O Homem Médio (Ignorado)</h6>
                                <p>• Selfie sem camisa no banheiro.<br>• Bio cheia de emojis e frases feitas.<br>• Posta 20 stories seguidos quando sai.<br>• Segue 3.000 pessoas e tem 400 seguidores.</p>
                            </div>
                            <div class="comp-col good">
                                <h6><i class="fa-solid fa-check"></i> O Homem Magnético (Desejado)</h6>
                                <p>• Fotos naturais com luz de dia e contexto.<br>• Bio enxuta com humor e curiosidade.<br>• Posta 2 a 3 stories cirúrgicos com ganchos.<br>• Proporção equilibrada de seguidores e seguidos.</p>
                            </div>
                        </div>
                    `
                },
                {
                    type: "chapter",
                    number: "CAP 02",
                    navTitle: "Cap. 2: As 5 Fotos da Grade",
                    title: "Capítulo 2: As 5 Fotos Obrigatórias da Grade Perfeita",
                    readTime: "7 min",
                    content: `
                        <p class="reader-dropcap">
                            Você não precisa de 100 fotos no feed. De fato, perfis com <strong>9 a 15 fotos impecáveis</strong> convertem até 4 vezes mais do que perfis com 300 fotos antigas descalibradas. Aqui está a fórmula das 5 fotos essenciais:
                        </p>

                        <h4>1. A Foto de Rosto / Primeiro Plano (O Olhar Calmo)</h4>
                        <p>
                            <strong>Objetivo:</strong> Mostrar suas feições com clareza e segurança.<br>
                            <strong>Como executar:</strong> Plano médio (do peito para cima), luz natural frontal ou lateral (perto de uma janela durante a manhã ou fim de tarde). Sem óculos escuros tampando os olhos. Expressão tranquila, olhar focado na lente sem forçar sorriso exagerado nem semblante fechado.
                        </p>

                        <h4>2. A Foto de Lifestyle / Movimento em Cenário Nobre</h4>
                        <p>
                            <strong>Objetivo:</strong> Contextualizar você em um ambiente que transmite bom gosto.<br>
                            <strong>Como executar:</strong> Sentado em um café elegante, em um rooftop ao entardecer, em um restaurante ou em uma viagem. O enquadramento deve mostrar 60% você e 40% o ambiente ao redor, gerando ganchos para ela comentar sobre o local.
                        </p>

                        <h4>3. A Foto de Domínio / Foco / Habilidade</h4>
                        <p>
                            <strong>Objetivo:</strong> Subcomunicar que você é um homem que tem paixões e propósito fora de uma tela.<br>
                            <strong>Como executar:</strong> Você concentrado praticando um esporte (tênis, corrida, surf, boxe), tocando um instrumento, cozinhando com amigos ou trabalhando imerso. A câmera deve parecer ter pego você de surpresa, sem olhar diretamente para a lente.
                        </p>

                        <h4>4. A Foto de Prova Social Orgânica (Sua Tribo)</h4>
                        <p>
                            <strong>Objetivo:</strong> Comprovar que você é querido e sociável.<br>
                            <strong>Como executar:</strong> Você rindo espontaneamente com amigos em um brinde, churrasco alinhado ou casamento. O detalhe de ouro: você deve estar bem posicionado no centro ou interagindo confortavelmente, nunca com cara de quem estava isolado na ponta.
                        </p>

                        <h4>5. A Foto de Corpo Inteiro com Estilo Impecável</h4>
                        <p>
                            <strong>Objetivo:</strong> Validar seu senso estético, postura corporal e silhueta.<br>
                            <strong>Como executar:</strong> Em pé, caminhando pela rua ou descendo uma escada. Roupas bem ajustadas ao seu corpo (camisa de linho, alfaiataria, calça escura, tênis limpo ou bota). Postura ereta: ombros para trás, queixo paralelo ao chão.
                        </p>

                        <div class="reader-callout green">
                            <strong><i class="fa-solid fa-camera"></i> Regra Técnica de Fotografia:</strong>
                            Peça para um amigo tirar suas fotos segurando o celular na altura do seu peito (e não de cima para baixo). O ângulo reto valoriza a mandíbula e a altura, enquanto fotos tiradas de cima apequenam o homem.
                        </div>
                    `
                },
                {
                    type: "chapter",
                    number: "CAP 03",
                    navTitle: "Cap. 3: A Bio Hipnótica",
                    title: "Capítulo 3: A Neurocópia da Bio Hipnótica (O Método P.A.C.)",
                    readTime: "6 min",
                    content: `
                        <p>
                            A bio do Instagram tem apenas 150 caracteres. O método <strong>P.A.C. (Posicionamento, Ambição e Curiosidade)</strong> foi desenvolvido para sintetizar status em 3 linhas cirúrgicas sem parecer arrogante:
                        </p>

                        <ul class="reader-checklist">
                            <li><i class="fa-solid fa-location-dot"></i> <strong>Linha 1 (Posicionamento):</strong> Sua cidade base ou estilo de vida com discrição.</li>
                            <li><i class="fa-solid fa-briefcase"></i> <strong>Linha 2 (Ambição / Criação):</strong> O que você constrói no mundo, dito com paixão e leveza.</li>
                            <li><i class="fa-solid fa-sparkles"></i> <strong>Linha 3 (Curiosidade / Quebra de Padrão):</strong> Uma frase irônica ou um gancho aberto que faz ela rir e pensar.</li>
                        </ul>

                        <h4>12 Modelos de Bio Prontos para Copiar e Adaptar:</h4>

                        <div class="tactical-script-card">
                            <div class="script-card-header">
                                <span class="script-label">MODELO 01 · EMPREENDEDOR & VIAJANTE</span>
                            </div>
                            <div class="script-text">
                                SP 📍 | Criando marcas & colecionando viagens improváveis.<br>
                                Provavelmente tomando café enquanto leio isso.
                            </div>
                        </div>

                        <div class="tactical-script-card">
                            <div class="script-card-header">
                                <span class="script-label">MODELO 02 · PROFISSIONAL LIBERAL & GASTRONOMIA</span>
                            </div>
                            <div class="script-text">
                                Curitiba • Arquiteto de dia, péssimo crítico gastronômico à noite. 🍷<br>
                                Em busca do melhor risoto da cidade.
                            </div>
                        </div>

                        <div class="tactical-script-card">
                            <div class="script-card-header">
                                <span class="script-label">MODELO 03 · ESPORTISTA & MINIMALISTA</span>
                            </div>
                            <div class="script-text">
                                Rio de Janeiro | Engenharia & Mar.<br>
                                Se demorar pra responder, estou sem sinal na água.
                            </div>
                        </div>

                        <div class="tactical-script-card">
                            <div class="script-card-header">
                                <span class="script-label">MODELO 04 · CRIATIVO & DIRETO</span>
                            </div>
                            <div class="script-text">
                                BH • Design, estratégia e vinho seco.<br>
                                Colecionador de boas conversas e livros não lidos.
                            </div>
                        </div>

                        <div class="tactical-script-card">
                            <div class="script-card-header">
                                <span class="script-label">MODELO 05 · ACADEMIA & DISCIPLINA</span>
                            </div>
                            <div class="script-text">
                                Floripa 🌊 | Treino às 6h, trabalho às 8h.<br>
                                Ainda tentando entender quem acorda tarde de propósito.
                            </div>
                        </div>

                        <div class="tactical-script-card">
                            <div class="script-card-header">
                                <span class="script-label">MODELO 06 · TECNOLOGIA & HUMOR</span>
                            </div>
                            <div class="script-text">
                                Dev em Recife 💻 Resolvo bugs de dia e crio outros à noite.<br>
                                Melhor tapioca da cidade: aceito debates.
                            </div>
                        </div>

                        <div class="tactical-script-card">
                            <div class="script-card-header">
                                <span class="script-label">MODELO 07 · MÚSICA & NOITE</span>
                            </div>
                            <div class="script-text">
                                Porto Alegre • Violão ruim, playlist excelente. 🎸<br>
                                Se você conhece um bar com música ao vivo boa, me conta.
                            </div>
                        </div>

                        <div class="tactical-script-card">
                            <div class="script-card-header">
                                <span class="script-label">MODELO 08 · SAÚDE & PROPÓSITO</span>
                            </div>
                            <div class="script-text">
                                Fisioterapeuta em Goiânia | Consertando costas alheias.<br>
                                A minha ainda está na fila de espera.
                            </div>
                        </div>

                        <div class="tactical-script-card">
                            <div class="script-card-header">
                                <span class="script-label">MODELO 09 · NEGÓCIOS & AMBIÇÃO</span>
                            </div>
                            <div class="script-text">
                                SP • Construindo algo que ainda não cabe na bio. 📈<br>
                                Café forte, decisões rápidas, finais de semana lentos.
                            </div>
                        </div>

                        <div class="tactical-script-card">
                            <div class="script-card-header">
                                <span class="script-label">MODELO 10 · AVENTURA & NATUREZA</span>
                            </div>
                            <div class="script-text">
                                Brasília ⛰️ Trilhas no fim de semana, planilhas na semana.<br>
                                Procurando a cachoeira que ninguém postou ainda.
                            </div>
                        </div>

                        <div class="tactical-script-card">
                            <div class="script-card-header">
                                <span class="script-label">MODELO 11 · MINIMALISTA MISTERIOSO</span>
                            </div>
                            <div class="script-text">
                                Rio • Menos posts, mais histórias.<br>
                                As melhores ficam pra contar pessoalmente.
                            </div>
                        </div>

                        <div class="tactical-script-card">
                            <div class="script-card-header">
                                <span class="script-label">MODELO 12 · CULINÁRIA & CONVITE IMPLÍCITO</span>
                            </div>
                            <div class="script-text">
                                Campinas 🍝 Faço a melhor carbonara que você ainda não provou.<br>
                                Advogado nas horas vagas (ou o contrário).
                            </div>
                        </div>

                        <div class="reader-callout red">
                            <strong>⚠️ O Que Jamais Colocar na Bio:</strong>
                            Signo do zodíaco, frases bíblicas descontextualizadas, apelidos infantis, link para várias redes sociais acumuladas ou frases dizendo "Não mando mensagem primeiro". Isso grita insegurança.
                        </div>
                    `
                },
                {
                    type: "chapter",
                    number: "CAP 04",
                    navTitle: "Cap. 4: Engenharia de Destaques",
                    title: "Capítulo 4: A Engenharia dos Destaques de Alto Status",
                    readTime: "5 min",
                    content: `
                        <p class="reader-dropcap">
                            Os destaques são como os 'trailers de cinema' da sua vida. Quando ela acessa seu perfil pela primeira vez, ela clica nos destaques para ver se você é autêntico no vídeo e na voz.
                        </p>
                        <p>
                            Recomendamos exatamente <strong>4 a 5 pastas de destaques</strong>, com capas minimalistas (fotos reais e limpas, sem ícones genéricos desenhados):
                        </p>

                        <h4>Pasta 1: 'Rotas' ou 'Viagens' (Lifestyle Global)</h4>
                        <p>
                            Vídeos curtos de paisagens, comidas locais, decolagem de avião ou você dirigindo em uma estrada bonita. Transmite mundo, ambição e dinamismo.
                        </p>

                        <h4>Pasta 2: 'Bastidores' ou 'Ofício' (Propósito)</h4>
                        <p>
                            Momentos rápidos do seu ambiente de trabalho, reuniões com café, mesa arrumada com laptop ou uma conquista profissional. Mostra que você é um homem que produz valor.
                        </p>

                        <h4>Pasta 3: 'Gastronomia' ou 'Noites' (Sofisticação Social)</h4>
                        <p>
                            Pratos bem montados, drinks sofisticados, ambiente à meia-luz e brindes. Isso projeta na mente dela: <em>"Esse homem sabe escolher bons lugares para me levar."</em>
                        </p>

                        <h4>Pasta 4: 'Movimento' (Saúde & Vigor)</h4>
                        <p>
                            Vídeos em ação: pedalando, correndo na praia, jogando tênis ou no mar. Foco no movimento e na vitalidade, não na estética vazia de espelho.
                        </p>
                    `
                },
                {
                    type: "chapter",
                    number: "CAP 05",
                    navTitle: "Cap. 5: Stories Invisíveis",
                    title: "Capítulo 5: O Algoritmo dos Stories Invisíveis (Como Forçar DMs)",
                    readTime: "6 min",
                    content: `
                        <p>
                            A grande sacada do homem magnético é não precisar mandar mensagem primeiro para todas as mulheres. Ele cria <strong>gatilhos de curiosidade nos Stories</strong> que obrigam as mulheres a puxarem assunto:
                        </p>

                        <h4>A Técnica da 'Lacuna sem Nome' (O Gatilho da DM Inevitável)</h4>
                        <p>
                            Poste a foto esteticamente impecável de um prato autêntico, de um drink misterioso ou de um restaurante acolhedor, <strong>mas NÃO marque a localização nem o nome do lugar</strong>. A mente feminina não suporta ficar sem saber: a probabilidade de uma mulher mandar uma DM perguntando <em>"Nossa, que delícia, onde é isso?"</em> é superior a 80%.
                        </p>

                        <h4>A Técnica do 'Falso Enigma'</h4>
                        <p>
                            Poste uma foto de um livro aberto com um trecho intrigante grifado, ou uma vista de fim de tarde com a legenda: <em>"Três coisas aconteceram hoje aqui, mas a segunda ninguém acreditaria kkk"</em>. As pessoas são naturalmente curiosas: ela abrirá a DM para perguntar o que aconteceu.
                        </p>

                        <div class="reader-callout">
                            <strong><i class="fa-solid fa-clock"></i> Frequência Ideal de Stories:</strong>
                            • Manhã (08h às 10h): 1 story leve de rotina (café, vista, trânsito com boa música).<br>
                            • Tarde (13h às 15h): Opcional (foco no trabalho).<br>
                            • Noite (19h às 22h): 1 a 2 stories de lifestyle ou comida com gancho aberto.<br>
                            <em>Nunca ultrapasse 4 stories por dia. A escassez gera mistério e valoriza sua presença.</em>
                        </div>
                    `
                },
                {
                    type: "chapter",
                    number: "CAP 06",
                    navTitle: "Cap. 6: Da DM ao WhatsApp",
                    title: "Capítulo 6: Da Primeira Resposta ao WhatsApp (A Transição Natural)",
                    readTime: "5 min",
                    content: `
                        <p class="reader-dropcap">
                            O Instagram é o radar de atração; o WhatsApp é o canal de fechamento. Jamais passe semanas conversando pelo direct do Instagram. A DM é cheia de distrações, outros homens mandando mensagens e notificações de memes.
                        </p>

                        <h4>O Momento Exato da Transição:</h4>
                        <p>
                            Você deve puxar para o WhatsApp no <strong>ápice da empolgação da conversa</strong>, nunca quando o assunto estiver esfriando.
                        </p>

                        <h4>3 Scripts de Ouro para Pegar o Zap sem Pedir Permissão:</h4>

                        <div class="tactical-script-card">
                            <div class="script-card-header">
                                <span class="script-label">SCRIPT 1 · O PRETEXTO FUNCIONAL DO ÁUDIO</span>
                            </div>
                            <div class="script-text">
                                "O Instagram vai cortar o áudio desse caso kkk. Me passa seu Zap que te mando por lá antes de entrar em reunião."
                            </div>
                        </div>

                        <div class="tactical-script-card">
                            <div class="script-card-header">
                                <span class="script-label">SCRIPT 2 · A INVERSÃO DE PAPEL (ENTREGANDO O SEU NÚMERO)</span>
                            </div>
                            <div class="script-text">
                                "Quase nunca abro essa DM na correria da semana. Me dá um oi no Zap que te mando a localização certinha de lá: (XX) 9XXXX-XXXX."
                            </div>
                        </div>

                        <div class="tactical-script-card">
                            <div class="script-card-header">
                                <span class="script-label">SCRIPT 3 · A QUALIFICAÇÃO DE ALTO STATUS</span>
                            </div>
                            <div class="script-text">
                                "Só passo meu WhatsApp pra quem parece sustentar uma conversa afiada pessoalmente. Você passou no teste de triagem kkk. Me manda um alô lá: (XX) 9XXXX-XXXX."
                            </div>
                        </div>
                    `
                },
                {
                    type: "chapter",
                    number: "PLANO",
                    navTitle: "Plano de Ação 7 Dias",
                    title: "Plano Prático de 7 Dias: Reformulação Completa do Perfil",
                    readTime: "4 min",
                    content: `
                        <p>
                            Não deixe este conhecimento acumulando poeira mental. Execute o cronograma abaixo para transformar seu Instagram nos próximos 7 dias:
                        </p>

                        <div class="seven-days-timeline">
                            <div class="timeline-day-card">
                                <h5>DIA 1: A LIMPEZA RADICAL</h5>
                                <p>Arquive fotos antigas com luz ruim, poses forçadas, selfies de espelho e fotos sem camisa no banheiro. Deixe apenas as suas 9 melhores fotos.</p>
                            </div>

                            <div class="timeline-day-card">
                                <h5>DIA 2: A REFORMULAÇÃO DA BIO</h5>
                                <p>Aplique o Método P.A.C. Escolha um dos 12 modelos prontos, remova emojis infantis e adicione sua cidade com elegância.</p>
                            </div>

                            <div class="timeline-day-card">
                                <h5>DIA 3: PRODUÇÃO DA FOTO DE ROSTO</h5>
                                <p>Aproveite a luz natural da manhã perto de uma janela. Tire 15 a 20 fotos em plano médio, olhar sereno. Escolha a mais nítida.</p>
                            </div>

                            <div class="timeline-day-card">
                                <h5>DIA 4: PRODUÇÃO DA FOTO DE LIFESTYLE</h5>
                                <p>Vá a um café ou restaurante agradável. Peça a um amigo para tirar uma foto sua sentado enquanto você aprecia o ambiente sem olhar para a câmera.</p>
                            </div>

                            <div class="timeline-day-card">
                                <h5>DIA 5: ARQUITETURA DOS DESTAQUES</h5>
                                <p>Organize suas 4 pastas de destaques (Viagens, Ofício, Gastronomia, Movimento). Remova stories caóticos ou infantis.</p>
                            </div>

                            <div class="timeline-day-card">
                                <h5>DIA 6: O PRIMEIRO STORY COM LACUNA</h5>
                                <p>Poste uma foto estética de um prato ou vista sem marcar o local. Aguarde as primeiras mensagens curiosas na DM.</p>
                            </div>

                            <div class="timeline-day-card">
                                <h5>DIA 7: EQUILÍBRIO DA PROPORÇÃO SOCIAL</h5>
                                <p>Faça uma limpeza de quem você segue: pare de seguir dezenas de blogueiras desconhecidas e equilibre sua lista para projetar desapego.</p>
                            </div>
                        </div>
                    `
                },
                {
                    type: "chapter",
                    number: "FIM",
                    navTitle: "Conclusão",
                    title: "Conclusão: O Posicionamento do Homem Raro",
                    readTime: "2 min",
                    content: `
                        <p class="reader-dropcap">
                            Um perfil magnético não faz mágica sozinho: ele é o espelho de um homem que cultiva a si mesmo. Quando você cuida do seu corpo, da sua mente, das suas amizades e da sua trajetória profissional, as boas fotos tornam-se apenas uma consequência natural da sua vida.
                        </p>
                        <p>
                            Você agora tem nas mãos a chave para se destacar dos 99% dos homens que continuam enviando mensagens genéricas de 'oi sumida' para perfis que nunca os responderão.
                        </p>
                        <div class="reader-callout green">
                            <strong><i class="fa-solid fa-crown"></i> O Código da Ordem:</strong>
                            Seja o prêmio. Dite o ritmo. Sustente o silêncio e conduza a mulher até o mundo real. O jogo começa na tela, mas só vale a pena quando se concretiza a dois.
                        </div>
                    `
                }
            ]
        },
        'mente-feminina': {
            isEbook: true,
            title: "A Mente Feminina Decodificada",
            subtitle: "O Manual Definitivo de Psicologia Evolutiva, Testes Inconscientes & Desejo Biológico",
            author: "Conselho Estratégico · Ordem Oculta",
            edition: "Edição Definitiva 2027 · 58 Páginas",
            readTime: "40 min de leitura",
            pdfFile: "A-Mente-Feminina-Decodificada-Edicao-Oficial.pdf",
            sections: [
                {
                    type: "cover",
                    navTitle: "Capa do Livro",
                    title: "A Mente Feminina Decodificada",
                    html: `
                        <div class="book-cover-view"><div class="pm-reader-cover" style="--cover: url('assets/cover-mente-feminina.jpg');"></div>
                            <span class="book-cover-badge" style="background: rgba(139, 92, 246, 0.15); border-color: rgba(139, 92, 246, 0.4); color: #c4b5fd;">
                                <i class="fa-solid fa-brain"></i> ORDEM OCULTA · MANUAL PSICOLÓGICO
                            </span>
                            <div class="book-cover-crest" style="border-color: #a78bfa; color: #a78bfa; background: linear-gradient(135deg, rgba(139, 92, 246, 0.25) 0%, rgba(239, 68, 68, 0.25) 100%);">
                                <i class="fa-solid fa-puzzle-piece"></i>
                            </div>
                            <h2 class="book-cover-title">A Mente Feminina<br><span class="gradient" style="background: linear-gradient(135deg, #a78bfa 0%, #f43f5e 100%); -webkit-background-clip: text; -webkit-text-fill-color: transparent;">Decodificada</span></h2>
                            <p class="book-cover-subtitle">Como Funcionam as Mulheres, a Ciência dos Testes Inconscientes, a Destruição da Friendzone e os Gatilhos Evolutivos de Desejo Real.</p>
                            
                            <div class="book-meta-strip">
                                <span><i class="fa-solid fa-book-open" style="color: #a78bfa;"></i> <strong>58 Páginas</strong></span>
                                <span><i class="fa-solid fa-clock" style="color: #a78bfa;"></i> <strong>40 min</strong> de leitura</span>
                                <span><i class="fa-solid fa-certificate" style="color: var(--accent-green);"></i> <strong>Edição 2027</strong></span>
                            </div>

                            <button class="btn-start-reading-book" id="btnCoverStartRead" style="background: linear-gradient(135deg, #8b5cf6 0%, #d946ef 100%); box-shadow: 0 4px 20px rgba(139, 92, 246, 0.4);">
                                <span>ABRIR LIVRO & VER SUMÁRIO</span>
                                <i class="fa-solid fa-arrow-right"></i>
                            </button>
                        </div>
                    `
                },
                {
                    type: "toc",
                    navTitle: "Sumário Geral",
                    title: "Sumário Executivo do Livro",
                    html: `
                        <div class="book-toc-view">
                            <div class="toc-header-row">
                                <span class="toc-header-title"><i class="fa-solid fa-list-ol"></i> ÍNDICE DE CAPÍTULOS & PROTOCOLOS</span>
                                <span class="toc-time-badge" style="color: #c4b5fd; border-color: rgba(139,92,246,0.3); background: rgba(139,92,246,0.1);"><i class="fa-solid fa-clock"></i> 40 min total</span>
                            </div>
                            <div class="book-toc-list" id="bookTocList">
                                <!-- Preenchido dinamicamente com os capítulos -->
                            </div>
                        </div>
                    `
                },
                {
                    type: "chapter",
                    number: "INTRO",
                    navTitle: "Introdução",
                    title: "Introdução: O Algoritmo Oculto da Atração Feminina",
                    readTime: "4 min",
                    content: `
                        <p class="reader-dropcap">
                            O maior erro que um homem comete ao tentar conquistar uma mulher é abordá-la através da <strong>lógica racional</strong>. O homem médio pensa: <em>"Se eu for super educado, elogiar ela o tempo todo, pagar tudo, responder em 2 segundos e nunca discordar, ela vai ver que eu sou um homem incrível e vai se apaixonar por mim."</em>
                        </p>
                        <p>
                            Essa lógica funciona para assinar um contrato de sociedade comercial, mas é um suicídio na dinâmica de atração. A atração feminina não é uma escolha racional: é uma <strong>resposta biológica involuntária</strong> que obedece a milhões de anos de evolução da espécie.
                        </p>
                        <div class="reader-callout purple">
                            <strong><i class="fa-solid fa-dna"></i> O Paradoxo da Atração:</strong>
                            Mulheres não se sentem atraídas por quem precisa agradá-las o tempo todo. Elas se sentem atraídas por homens que têm limites firmes, que sustentam tensão emocional e que não temem a desaprovação delas.
                        </div>
                        <p>
                            Neste manual, você entenderá exatamente o que acontece dentro do cérebro feminino durante uma paquera, como desarmar testes sem perder a calma, por que a friendzone acontece e como virar o tabuleiro ao seu favor.
                        </p>
                    `
                },
                {
                    type: "chapter",
                    number: "CAP 01",
                    navTitle: "Cap. 1: Testes Inconscientes",
                    title: "Capítulo 1: A Ciência dos Testes Inconscientes (Shit Tests)",
                    readTime: "7 min",
                    content: `
                        <p>
                            Toda mulher atraente testa os homens de forma inconsciente diariamente. Isso não é maldade, maquiavelismo ou falsidade: é um <strong>filtro de segurança evolutivo</strong>. Historicamente, uma mulher assumia um risco imenso ao se relacionar com um homem fraco, covarde ou mentiroso. O teste serve para descobrir quem você é sob pressão.
                        </p>

                        <h4>Os 3 Tipos de Testes Mais Comuns:</h4>

                        <h4>1. O Teste de Incongruência (Você é falso?)</h4>
                        <p>
                            Ela solta uma alfinetada: <em>"Nossa, você fala isso pra todas, né?"</em> ou <em>"Acho que você é bem convencido."</em><br>
                            <strong>A reação do homem fraco:</strong> Começa a se explicar: <em>"Não, juro pra você! Eu quase nunca falo com ninguém aqui, sou super tranquilo..."</em> (Reprovado. Mostrou carência de aprovação).<br>
                            <strong>A resposta do homem magnético:</strong> Sorri e amplifica: <em>"Pior que falo mesmo, mas só pras que têm cara de encrenca igual a você kkk."</em> (Aprovado. Desarmou o teste com humor e leveza).
                        </p>

                        <h4>2. O Teste de Submissão (Você tem limites?)</h4>
                        <p>
                            Ela faz um pedido abusivo ou muda de planos em cima da hora: <em>"Ah, não vai dar pra ir naquele horário, me busca às 23h na casa da minha amiga?"</em><br>
                            <strong>A reação do homem fraco:</strong> <em>"Claro, tudo bem, espero você o quanto precisar!"</em> (Reprovado. Tornou-se um capacho).<br>
                            <strong>A resposta do homem magnético:</strong> <em>"Tranquilo, fica pra uma próxima então. Vou manter meu horário por aqui. Bom rolê pra vocês!"</em> (Aprovado com louvor. O desapego gera choque imediato na mente dela).
                        </p>

                        <h4>3. O Teste de Ciúme / Triangulação</h4>
                        <p>
                            Ela menciona outro homem: <em>"Um cara lá do trabalho ficou me chamando pra jantar hoje..."</em><br>
                            <strong>A reação do homem fraco:</strong> Fecha a cara, fica emburrado ou pergunta: <em>"E você vai? Quem é esse cara?"</em> (Reprovado. Revelou ciúme e sensação de inferioridade).<br>
                            <strong>A resposta do homem magnético:</strong> Trata com deboche amigável: <em>"Aproveita e pede a sobremesa mais cara da casa na conta dele kkk."</em> (Aprovado. Mostra que o valor dele não depende da atenção dela).
                        </p>
                    `
                },
                {
                    type: "chapter",
                    number: "CAP 02",
                    navTitle: "Cap. 2: Anatomia da Friendzone",
                    title: "Capítulo 2: A Anatomia da Friendzone e o Mito do 'Cara Legal'",
                    readTime: "6 min",
                    content: `
                        <p class="reader-dropcap">
                            A Friendzone não é um acidente do destino: é uma construção sistemática feita pelo próprio homem. Você entra na friendzone quando entrega <strong>100% de validação, conforto e ouvido amigo</strong> com <strong>0% de polaridade sexual e mistério</strong>.
                        </p>

                        <h4>Como Você Vira o 'Irmão Mais Velho':</h4>
                        <ul class="reader-checklist">
                            <li><i class="fa-solid fa-xmark" style="color: #f87171;"></i> Você ouve os desabafos dela sobre os homens tóxicos que ela fica, achando que ela vai perceber o quanto você é melhor.</li>
                            <li><i class="fa-solid fa-xmark" style="color: #f87171;"></i> Você responde as mensagens dela instantaneamente e fica disponível 24 horas por dia.</li>
                            <li><i class="fa-solid fa-xmark" style="color: #f87171;"></i> Você nunca discorda das opiniões dela para não gerar desconforto.</li>
                            <li><i class="fa-solid fa-xmark" style="color: #f87171;"></i> Você nunca toca nela, nunca quebra a barreira do espaço pessoal e nunca sustenta um olhar de desejo.</li>
                        </ul>

                        <h4>O Protocolo de Resgate: Como Sair da Friendzone:</h4>
                        <p>
                            1. <strong>Corte Imediato do Papel de Terapeuta:</strong> Se ela começar a falar de outro homem, corte com sarcasmo: <em>"Acho ótimo esse desabafo, mas minha consulta como terapeuta custa R$ 300 a hora. Muda de assunto kkk."</em><br>
                            2. <strong>Recuo Tático de Disponibilidade:</strong> Pare de responder de imediato. Demore para responder e tenha planos interessantes nos fins de semana.<br>
                            3. <strong>Polarização com Elogios Ousados:</strong> Pare de chamá-la de 'fofa' ou 'linda'. Trate-a como uma mulher desejável ou qualifique o comportamento dela de forma provocante: <em>"Você fica perigosa quando coloca esse vestido, hein."</em>
                        </p>
                    `
                },
                {
                    type: "chapter",
                    number: "CAP 03",
                    navTitle: "Cap. 3: Validação Intermitente",
                    title: "Capítulo 3: Validação Intermitente & O Ciclo da Obsessão",
                    readTime: "7 min",
                    content: `
                        <p>
                            Na psicologia comportamental, existe um fenômeno conhecido como <strong>Reforço Intermitente</strong> (o mesmo mecanismo neurológico que faz as pessoas viciarem em máquinas caça-níqueis e apostas).
                        </p>
                        <p>
                            Se uma máquina sempre der o prêmio quando você puxa a alavanca, você se cansa rapidamente. Se a máquina nunca der o prêmio, você vai embora. Mas se a máquina der o prêmio <em>de vez em quando, de forma imprevisível</em>, o cérebro humano libera descargas massivas de <strong>dopamina</strong> e se torna obsessivo.
                        </p>

                        <h4>Aplicando o Reforço Intermitente na Conversa:</h4>
                        <p>
                            • <strong>Calor (Quando ela merece):</strong> Se ela investiu na conversa, mandou áudio longo e perguntou sobre a sua vida, retribua com inteligência, entusiasmo e humor afiado.<br>
                            • <strong>Frieza / Desapego (Quando ela recua):</strong> Se ela respondeu seco, monossilábico ou sumiu por 6 horas, você NÃO cobra, não pergunta se ela está brava e NÃO manda ponto de interrogação. Você se afasta e responde apenas quando for conveniente, com a mesma energia enxuta.<br>
                            • <strong>O Desfecho:</strong> Ela perceberá que não tem o controle remoto da sua atenção. Isso faz com que ela pense em você o dia todo, tentando entender por que você não age como os outros homens previsíveis.
                        </p>
                    `
                },
                {
                    type: "chapter",
                    number: "CAP 04",
                    navTitle: "Cap. 4: As 7 Leis do Desejo",
                    title: "Capítulo 4: As 7 Leis Inegociáveis do Desejo Biológico Feminino",
                    readTime: "8 min",
                    content: `
                        <ul class="reader-checklist">
                            <li>
                                <i class="fa-solid fa-crown"></i>
                                <div>
                                    <strong>LEI 1: A Mulher Deseja a Liderança Assertiva.</strong>
                                    Nunca pergunte: <em>"O que você gostaria de fazer hoje?"</em>. Diga: <em>"Quinta às 20h vou te levar num lugar excelente. Passo pra te pegar ou você prefere ir direto?"</em>. A firmeza de decisão feminina descansa na liderança masculina.
                                </div>
                            </li>
                            <li>
                                <i class="fa-solid fa-crown"></i>
                                <div>
                                    <strong>LEI 2: O Desejo Feminino é Auditivo e Contextual.</strong>
                                    Fale em tom mais grave, respirando pelo diafragma. Fale devagar, sem afobação, e use o poder do silêncio de 2 segundos antes de responder a uma pergunta provocativa.
                                </div>
                            </li>
                            <li>
                                <i class="fa-solid fa-crown"></i>
                                <div>
                                    <strong>LEI 3: A Capacidade de Dizer 'NÃO' é o Maior Afrodisíaco.</strong>
                                    Homens que concordam com tudo são esquecidos. Quando você discorda dela com elegância e sustenta seu ponto, ela se sente protegida por um homem que sabe se impor no mundo real.
                                </div>
                            </li>
                            <li>
                                <i class="fa-solid fa-crown"></i>
                                <div>
                                    <strong>LEI 4: O Efeito Contraste (Conforto + Tensão).</strong>
                                    Conforto demais gera tédio e amizade. Tensão sexual demais sem conexão gera medo e desconfiança. Alterne momentos de conversa profunda sobre sonhos e valores com provocações audaciosas.
                                </div>
                            </li>
                            <li>
                                <i class="fa-solid fa-crown"></i>
                                <div>
                                    <strong>LEI 5: A Mulher se Apaixona pela Expectativa.</strong>
                                    Nunca conte toda a história da sua vida no primeiro encontro. Deixe lacunas em aberto. A imaginação feminina faz o trabalho de atração por você quando ela estiver sozinha no quarto dela.
                                </div>
                            </li>
                            <li>
                                <i class="fa-solid fa-crown"></i>
                                <div>
                                    <strong>LEI 6: A Pré-Seleção Supera a Beleza Física.</strong>
                                    Quando ela percebe que outras pessoas te respeitam e que você é admirado no seu meio social, o valor dela sobre você multiplica instantaneamente.
                                </div>
                            </li>
                            <li>
                                <i class="fa-solid fa-crown"></i>
                                <div>
                                    <strong>LEI 7: Quem Menos Precisa da Interação Controla a Interação.</strong>
                                    O homem que está pronto para levantar e ir embora com um sorriso sereno tem poder absoluto em qualquer negociação romântica.
                                </div>
                            </li>
                        </ul>
                    `
                },
                {
                    type: "chapter",
                    number: "CAP 05",
                    navTitle: "Cap. 5: Guia de Campo",
                    title: "Capítulo 5: O Guia de Campo: Decodificando Sinais no WhatsApp e ao Vivo",
                    readTime: "6 min",
                    content: `
                        <p class="reader-dropcap">
                            As mulheres comunicam 90% das intenções delas através de subcomunicação e pistas indiretas. Aprenda a ler os sinais reais:
                        </p>

                        <h4>No WhatsApp / Instagram:</h4>
                        <div class="comparative-grid">
                            <div class="comp-col bad">
                                <h6><i class="fa-solid fa-triangle-exclamation"></i> Sinais de Baixo Investimento</h6>
                                <p>• Respostas curtas sem perguntas de volta.<br>• Demora para responder sem justificar.<br>• Manda apenas 'kkk' ou curtida na mensagem.<br><em>Ação: Recue imediatamente. Pare de insistir.</em></p>
                            </div>
                            <div class="comp-col good">
                                <h6><i class="fa-solid fa-fire"></i> Sinais de Alto Investimento</h6>
                                <p>• Mensagens em múltiplos balões seguidos.<br>• Manda áudios de mais de 1 minuto.<br>• Faz perguntas sobre você e comenta seus stories.<br><em>Ação: Dite o ritmo e avance para o convite.</em></p>
                            </div>
                        </div>

                        <h4>No Encontro Presencial:</h4>
                        <p>
                            • <strong>Sinal Verde de Toque:</strong> Ela mexe no cabelo olhando para você, ajeita a roupa ou toca levemente no seu braço ao dar risada. (Sinal claro para quebrar a barreira do toque).<br>
                            • <strong>Sinal Verde de Proximidade:</strong> Ela inclina o corpo na sua direção na mesa ou espelha sua postura de pernas cruzadas.<br>
                            • <strong>O Teste do Triângulo do Olhar:</strong> Olhe nos olhos dela, desça o olhar para a boca dela por 1 segundo e retorne aos olhos. Se ela umedecer os lábios ou sustentar o olhar, o beijo está 100% autorizado.
                        </p>
                    `
                },
                {
                    type: "chapter",
                    number: "CAP 06",
                    navTitle: "Cap. 6: Condução ao Fechamento",
                    title: "Capítulo 6: A Condução Magnética até o Fechamento",
                    readTime: "5 min",
                    content: `
                        <p>
                            O fechamento não acontece quando você pede em namoro ou tenta beijar de surpresa no final da noite. O fechamento é construído passo a passo através da <strong>Escalada Física Gradual</strong>:
                        </p>

                        <h4>Os 4 Estágios da Escalada Física:</h4>
                        <p>
                            1. <strong>Toque Social / Casual:</strong> Um cumprimento confiante com abraço firme e perfume marcante, ou um toque rápido no ombro ao conduzi-la para a mesa.<br>
                            2. <strong>Toque de Conexão:</strong> Comparar o tamanho das mãos em uma brincadeira, ou tocar no pulso para ver um relógio/pulseira que ela está usando.<br>
                            3. <strong>Quebra de Proximidade:</strong> Aproximar-se para falar algo no ouvido por conta do barulho do ambiente. A proximidade da sua respiração gera arrepio imediato.<br>
                            4. <strong>O Beijo Natural:</strong> Sustente o silêncio, reduza a velocidade da conversa e incline-se suavemente. Sem afobação, sem pedir 'posso te dar um beijo?'. O homem lidera.
                        </p>
                    `
                },
                {
                    type: "chapter",
                    number: "PLANO",
                    navTitle: "Plano de Ação 7 Dias",
                    title: "Plano Prático de 7 Dias: Reprogramação Comportamental",
                    readTime: "4 min",
                    content: `
                        <p>
                            Exercícios diários inegociáveis para transformar sua postura nos próximos 7 dias:
                        </p>

                        <div class="seven-days-timeline">
                            <div class="timeline-day-card">
                                <h5>DIA 1: JEJUM DE VALIDAÇÃO GRATUITA</h5>
                                <p>Pare de curtir fotos de biquíni e de mandar emojis de foguinho para mulheres na internet. Guarde sua validação para quem investir em você.</p>
                            </div>

                            <div class="timeline-day-card">
                                <h5>DIA 2: CALIBRAGEM DO RITMO DE RESPOSTA</h5>
                                <p>Se ela demorar 2 horas para responder, você não responderá em 10 segundos. Ocupe-se com a sua vida e responda com calma.</p>
                            </div>

                            <div class="timeline-day-card">
                                <h5>DIA 3: SUSTENTAR O CONTATO VISUAL</h5>
                                <p>Pratique sustentar o olhar por 3 segundos com as pessoas do seu dia a dia (garçom, atendente, colegas) sem desviar os olhos para o chão.</p>
                            </div>

                            <div class="timeline-day-card">
                                <h5>DIA 4: O TESTE DO 'NÃO'</h5>
                                <p>Diga 'não' com educação a um pedido que você não queira fazer. Sinta o poder de estabelecer seus limites sem pedir desculpas.</p>
                            </div>

                            <div class="timeline-day-card">
                                <h5>DIA 5: O EXERCÍCIO DA LIDERANÇA</h5>
                                <p>Faça um convite sem perguntar o que ela quer fazer. Dite o local, a data e o horário com assertividade.</p>
                            </div>

                            <div class="timeline-day-card">
                                <h5>DIA 6: NEUTRALIZAÇÃO DE UM TESTE</h5>
                                <p>Quando receber uma alfinetada ou comentário irônico, sorria e use a técnica do 'Concorde e Amplifique com Humor'.</p>
                            </div>

                            <div class="timeline-day-card">
                                <h5>DIA 7: O DESAPEGO PLENO</h5>
                                <p>Lembre-se: sua felicidade e seu valor nunca dependem do resultado com nenhuma mulher. Você é a causa, não o efeito.</p>
                            </div>
                        </div>
                    `
                },
                {
                    type: "chapter",
                    number: "FIM",
                    navTitle: "Conclusão",
                    title: "Conclusão: O Código do Homem Inabalável",
                    readTime: "2 min",
                    content: `
                        <p class="reader-dropcap">
                            Entender a mente feminina não serve para manipular ou enganar ninguém. Serve para você se tornar um homem autêntico, maduro, forte e emocionalmente inabalável — o tipo exato de homem que uma mulher de alto valor respeita, deseja e deseja manter ao lado dela para a vida toda.
                        </p>
                        <div class="reader-callout" style="border-left-color: #a78bfa; background: rgba(139, 92, 246, 0.08); color: #ede9fe;">
                            <strong><i class="fa-solid fa-shield-halved"></i> O Lema dos Adeptos:</strong>
                            Nunca implore. Nunca persiga. Construa um jardim tão magnético que as borboletas virão por vontade própria. E se não vierem, você ainda terá o jardim mais belo da cidade.
                        </div>
                    `
                }
            ]
        },
        'formula-seducao': {
            title: "A Fórmula Secreta da Sedução · Acesso Oficial Kiwify",
            html: `
                <div class="video-course-container">
                    <div class="course-hero-banner">
                        <div class="pm-modal-cover" style="--cover: url('assets/cover-formula-seducao.jpg');"></div>
                        <span class="modal-badge-unlocked" style="margin-bottom: 8px;"><i class="fa-solid fa-circle-check"></i> REDIRECIONAMENTO OFICIAL · KIWIFY</span>
                        <h4>7 Livros Completos + 10 Aulas Gravadas</h4>
                        <p>Todo o conteúdo da <strong>Fórmula Secreta da Sedução</strong> (os 7 livros oficiais + as 10 vídeo-aulas explicativas sobre os livros) está hospedado diretamente na Área de Membros Oficial da Kiwify.</p>
                    </div>

                    <div class="reader-callout" style="border-left-color: #f59e0b; background: rgba(245, 158, 11, 0.08); color: #fef3c7; margin-bottom: 14px;">
                        <strong><i class="fa-solid fa-key"></i> Seus Dados de Acesso na Kiwify:</strong><br><br>
                        • <strong>E-mail de Login:</strong> Digite exatamente o mesmo e-mail que você utilizou na hora da compra.<br>
                        • <strong>Senha de Acesso:</strong> Sua senha oficial chegou no seu e-mail enviado automaticamente pela <strong>Kiwify</strong> (verifique sua Caixa de Entrada, Spam ou aba Promoções).
                    </div>

                    <div class="reader-callout" style="border-left-color: #ef4444; background: rgba(239, 68, 68, 0.08); color: #fee2e2; margin-bottom: 18px;">
                        <strong><i class="fa-solid fa-layer-group"></i> O Que Você Vai Encontrar Lá Dentro:</strong><br><br>
                        📚 <strong>Os 7 Livros da Fórmula Secreta da Sedução</strong> completos para leitura e download.<br>
                        🎬 <strong>+ 10 Aulas Gravadas</strong> destrinchando na prática cada livro e como aplicar no seu dia a dia.
                    </div>

                    <a href="https://dashboard.kiwify.com.br" target="_blank" class="btn-kiwify-member-cta">
                        <i class="fa-solid fa-circle-play"></i>
                        <span>ACESSAR ÁREA DE MEMBROS NA KIWIFY</span>
                    </a>
                </div>
            `
        }
    };

    // Helper Global para Download / Impressão do Livro Completo Formatado em PDF
    window.downloadFullBookPdf = function(modId) {
        triggerHaptic(30);
        const book = moduleContentDatabase[modId];
        if (!book) return;

        showToast(`Gerando arquivo completo de "${book.title}"...`);

        // Constrói o HTML completo com formatação editorial de livro para impressão ou download
        let fullBookHtml = `
<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <title>${book.title} - Edição Oficial Ordem Oculta</title>
    <style>
        @import url('https://fonts.googleapis.com/css2?family=Cinzel:wght@600;700;800;900&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=Lora:ital,wght@0,400;0,600;1,400&display=swap');
        body {
            font-family: 'Lora', Georgia, serif;
            color: #1a1a1a;
            line-height: 1.8;
            max-width: 780px;
            margin: 0 auto;
            padding: 40px 24px;
            background: #ffffff;
        }
        h1, h2, h3, h4, h5 {
            font-family: 'Cinzel', serif;
            color: #0d0d11;
            margin-top: 1.6em;
            margin-bottom: 0.6em;
        }
        .cover-page {
            text-align: center;
            padding: 80px 20px 100px;
            border-bottom: 2px solid #e2e8f0;
            margin-bottom: 50px;
            page-break-after: always;
        }
        .cover-badge {
            font-family: 'Cinzel', serif;
            font-size: 13px;
            letter-spacing: 2px;
            color: #d97706;
            font-weight: 800;
        }
        .cover-title {
            font-size: 38px;
            font-weight: 900;
            margin: 20px 0 10px;
            line-height: 1.2;
        }
        .cover-subtitle {
            font-size: 16px;
            color: #4b5563;
            max-width: 540px;
            margin: 0 auto 30px;
            font-style: italic;
        }
        .cover-meta {
            font-size: 13px;
            color: #6b7280;
            border-top: 1px solid #e5e7eb;
            padding-top: 20px;
            max-width: 400px;
            margin: 0 auto;
        }
        .chapter-box {
            margin-bottom: 50px;
            page-break-inside: avoid;
            border-bottom: 1px solid #f1f5f9;
            padding-bottom: 40px;
        }
        .chapter-number {
            font-family: 'Cinzel', serif;
            color: #b45309;
            font-size: 14px;
            font-weight: 800;
            letter-spacing: 1px;
        }
        .chapter-title {
            font-size: 24px;
            margin-top: 4px;
        }
        .reader-callout {
            background: #fffbeb;
            border-left: 4px solid #f59e0b;
            padding: 14px 18px;
            margin: 20px 0;
            font-size: 15px;
            border-radius: 4px;
        }
        .reader-callout.purple {
            background: #f5f3ff;
            border-left-color: #8b5cf6;
        }
        .reader-callout.green {
            background: #f0fdf4;
            border-left-color: #10b981;
        }
        .comparative-grid {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 16px;
            margin: 20px 0;
        }
        .comp-col {
            padding: 14px;
            border-radius: 6px;
            font-size: 14px;
        }
        .comp-col.bad { background: #fef2f2; border: 1px solid #fca5a5; }
        .comp-col.good { background: #f0fdf4; border: 1px solid #86efac; }
        .tactical-script-card {
            background: #f8fafc;
            border: 1px solid #cbd5e1;
            padding: 14px 18px;
            border-radius: 6px;
            margin: 16px 0;
        }
        .script-label { font-size: 11px; font-weight: bold; color: #b45309; }
        .script-text { font-family: monospace; font-size: 14px; margin-top: 6px; }
        .timeline-day-card {
            background: #f8fafc;
            border-left: 3px solid #f59e0b;
            padding: 10px 14px;
            margin-bottom: 10px;
        }
        @media print {
            body { padding: 0; }
            .chapter-box { page-break-after: always; }
        }
    </style>
</head>
<body>
    <div class="cover-page">
        <div class="cover-badge">ORDEM OCULTA · PROTOCOLO DE ELITE</div>
        <h1 class="cover-title">${book.title}</h1>
        <div class="cover-subtitle">${book.subtitle}</div>
        <div class="cover-meta">
            ${book.author} · ${book.edition}<br>
            Material oficial exclusivo para uso pessoal. Proibida a reprodução.
        </div>
    </div>
        `;

        book.sections.forEach(sec => {
            if (sec.type === 'cover' || sec.type === 'toc') return;
            fullBookHtml += `
    <div class="chapter-box">
        <div class="chapter-number">${sec.number || 'CAPÍTULO'}</div>
        <h2 class="chapter-title">${sec.title}</h2>
        ${sec.content}
    </div>
            `;
        });

        fullBookHtml += `
</body>
</html>
        `;

        // Abre em janela de impressão para salvar direto como PDF ou baixa o arquivo HTML formatado
        const blob = new Blob([fullBookHtml], { type: 'text/html;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const win = window.open(url, '_blank');
        if (win) {
            win.onload = () => {
                setTimeout(() => {
                    win.print();
                }, 500);
            };
        } else {
            // Fallback download direto
            const a = document.createElement('a');
            a.href = url;
            a.download = `${book.pdfFile.replace('.pdf', '')}.html`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
        }
        showToast('Livro preparado com sucesso!');
    };

    // Mapa Centralizado de Links de Checkout da Kiwify (Ofertas do mesmo Produto contam para a Placa de 100k)
    const KIWIFY_CHECKOUT_LINKS = {
        plan_anual: 'https://pay.kiwify.com.br/ZvKHa3Z',      // Oferta Plano Anual PRO (R$ 197,90)
        plan_trimestral: 'https://pay.kiwify.com.br/Q3mXfsV', // Oferta Plano Trimestral (R$ 97,90)
        plan_mensal: 'https://pay.kiwify.com.br/8X6hibI',     // Oferta Plano Mensal Base (R$ 37,90)
        plan_flash_30d: 'https://pay.kiwify.com.br/hpRXKbX',  // Oferta Passe 30 Dias - Início de 2027 (R$ 19,90 · 1 cobrança única)
        credits_8: 'https://pay.kiwify.com.br/JszvJNU',       // Recarga de Emergência — 8 Créditos Táticos (R$ 9,90)
        credits_15: 'https://pay.kiwify.com.br/MBeUN4x',      // Recarga Tática — 15 Créditos Táticos (R$ 14,90)
        credits_25: 'https://pay.kiwify.com.br/f8sgCLT',      // Recarga Arsenal (+5 BÔNUS) — 25 Créditos Táticos (R$ 19,90)
        mod_perfil_magnetico: 'https://pay.kiwify.com.br/HUaTvIz', // Oferta Livro Perfil Magnético (R$ 27,90)
        mod_mente_feminina: 'https://pay.kiwify.com.br/rVaoZJY',   // Oferta Livro Mente Feminina (R$ 19,90)
        mod_formula_seducao: 'https://pay.kiwify.com.br/dizOxuj'   // Oferta Curso Fórmula da Sedução (R$ 47,00)
    };

    function setupArsenalAndModals() {
        // Limpa desbloqueios de simulação antigos para garantir trava real de pagamento
        if (!localStorage.getItem('ordem_strict_paywall_v13')) {
            localStorage.removeItem('ordem_unlocked_modules');
            localStorage.setItem('ordem_strict_paywall_v13', '1');
        }

        let unlockedModules = JSON.parse(localStorage.getItem('ordem_unlocked_modules') || '[]');

        // Checa se veio do redirecionamento pós-compra da Kiwify (?unlocked=perfil-magnetico ou ?unlock_all=1)
        const urlParams = new URLSearchParams(window.location.search);
        if (urlParams.has('unlocked')) {
            const mod = urlParams.get('unlocked');
            if (!unlockedModules.includes(mod)) {
                unlockedModules.push(mod);
                localStorage.setItem('ordem_unlocked_modules', JSON.stringify(unlockedModules));
                showToast(`Pagamento confirmado! Módulo liberado com sucesso.`);
            }
        }
        if (urlParams.has('unlock_all') || urlParams.has('pago')) {
            unlockedModules = ['perfil-magnetico', 'mente-feminina', 'formula-seducao'];
            localStorage.setItem('ordem_unlocked_modules', JSON.stringify(unlockedModules));
            showToast('Pagamento confirmado! Todos os módulos do Arsenal foram liberados.');
        }

        // Oculta botões de teste em produção (só exibe se ?dev=1 estiver na URL)
        const devToolsBox = document.querySelector('.arsenal-dev-tools');
        if (devToolsBox && !urlParams.has('dev')) {
            devToolsBox.style.display = 'none';
        }

        function updateUnlockedUI() {
            unlockedModules = JSON.parse(localStorage.getItem('ordem_unlocked_modules') || '[]');
            syncArsenalModulesUI(unlockedModules);
        }
        updateUnlockedUI();

        // Verifica via Webhook (api.php?action=verify-vip) se o e-mail do comprador teve pagamento aprovado na Kiwify
        async function checkWebhookUnlock(silent = true) {
            const savedEmail = localStorage.getItem('ordem_vip_email') || localStorage.getItem('ordem_buyer_email') || '';
            if (!savedEmail) return false;
            try {
                const res = await fetch(`api.php?action=verify-vip&email=${encodeURIComponent(savedEmail)}`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ email: savedEmail })
                });
                if (res.ok) {
                    const data = await res.json();
                    if (data && data.vip && data.member) {
                        const prevCount = unlockedModules.length;
                        applyMemberEntitlements(data.member);
                        unlockedModules = JSON.parse(localStorage.getItem('ordem_unlocked_modules') || '[]');
                        if (unlockedModules.length > prevCount) {
                            showToast('Pagamento confirmado na Kiwify! E-books/Módulos liberados no Arsenal.');
                            return true;
                        }
                    }
                }
            } catch (e) {}
            if (!silent) {
                showToast('Aguardando confirmação do pagamento pela Kiwify...');
            }
            return false;
        }

        // Quando o usuário volta à aba do app após o pagamento na Kiwify, consulta o Webhook real (NÃO desbloqueia sem pagar)
        window.addEventListener('focus', () => {
            unlockedModules = JSON.parse(localStorage.getItem('ordem_unlocked_modules') || '[]');
            updateUnlockedUI();
            checkWebhookUnlock(true);
        });

        // Clique no Botão de Compra/Desbloqueio (Abre Kiwify SEM desbloquear de graça)
        document.querySelectorAll('.btn-buy').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                triggerHaptic(20);
                const modId = btn.dataset.module;
                const mapKey = `mod_${(modId || '').replace(/-/g, '_')}`;
                const rawCheckoutUrl = KIWIFY_CHECKOUT_LINKS[mapKey] || btn.dataset.checkout || 'https://pay.kiwify.com.br/f8sgCLT';
                const checkoutUrl = decorateKiwifyUrlWithEmail(rawCheckoutUrl);

                // Abre o checkout da Kiwify sem liberar o botão antes da confirmação do pagamento
                window.open(checkoutUrl, '_blank');
                showToast('Redirecionando para o checkout seguro da Kiwify. O acesso libera após o pagamento.');
            });
        });

        // Clique no Botão Verde de Acesso / Leitura
        document.querySelectorAll('.btn-arsenal-access').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                triggerHaptic();
                const modId = btn.dataset.module;
                openModuleModal(modId);
            });
        });

        // Botões de Ferramentas Dev/Teste
        const btnDevUnlockAll = document.getElementById('btnDevUnlockAllModules');
        const btnDevLockAll = document.getElementById('btnDevLockAllModules');

        if (btnDevUnlockAll) {
            btnDevUnlockAll.addEventListener('click', () => {
                triggerHaptic(20);
                unlockedModules = ['perfil-magnetico', 'mente-feminina', 'formula-seducao'];
                localStorage.setItem('ordem_unlocked_modules', JSON.stringify(unlockedModules));
                updateUnlockedUI();
                showToast('Modo Teste: Todos os botões tornaram-se verdes!');
            });
        }

        if (btnDevLockAll) {
            btnDevLockAll.addEventListener('click', () => {
                triggerHaptic(20);
                unlockedModules = [];
                localStorage.removeItem('ordem_unlocked_modules');
                updateUnlockedUI();
                showToast('Modo Teste: Todos os módulos bloqueados novamente.');
            });
        }

        if (elements.btnCloseModal) {
            elements.btnCloseModal.addEventListener('click', closeModuleModal);
        }
        if (elements.moduleModalOverlay) {
            elements.moduleModalOverlay.addEventListener('click', closeModuleModal);
        }
    }

    // Abertura do Modal de Leitura / Curso
    function openModuleModal(modId) {
        const data = moduleContentDatabase[modId];
        if (!data) return;

        elements.modalTitle.textContent = data.title;

        // SE FOR UM E-BOOK COM FORMATO DE LIVRO PREMIUM COMPLETO
        if (data.isEbook) {
            elements.modalBody.innerHTML = `
                <div class="reader-container">
                    <!-- Barra de Controle Superior do Livro -->
                    <div class="reader-controls-bar">
                        <button class="btn-toc-toggle" id="btnToggleToc">
                            <i class="fa-solid fa-list-ul"></i>
                            <span>Sumário & Capa</span>
                        </button>
                        <div class="reader-progress-info" id="readerProgressInfo">
                            <span><i class="fa-solid fa-bookmark" style="color: var(--accent-gold);"></i> <strong id="progressSectionName">Capa</strong></span>
                        </div>
                    </div>

                    <!-- Barra de Progresso Visual de Leitura -->
                    <div class="reader-progress-track">
                        <div class="reader-progress-fill" id="readerProgressBar"></div>
                    </div>

                    <!-- Caixa de Conteúdo Principal (Capa, Sumário ou Capítulo Atual) -->
                    <div class="reader-content-box" id="readerContentBox"></div>

                    <!-- Ações de Navegação do Rodapé -->
                    <div class="reader-footer-actions">
                        <div class="reader-step-row">
                            <button class="btn-reader-nav" id="btnReaderPrev">
                                <i class="fa-solid fa-chevron-left"></i> Anterior
                            </button>
                            <button class="btn-reader-nav" id="btnReaderToc">
                                <i class="fa-solid fa-list-ol"></i> Sumário
                            </button>
                            <button class="btn-reader-nav" id="btnReaderNext">
                                Próximo <i class="fa-solid fa-chevron-right"></i>
                            </button>
                        </div>
                        <button class="btn-download-pdf-app" id="btnDownloadFullBook">
                            <i class="fa-solid fa-cloud-arrow-down"></i>
                            <span>SALVAR EDIÇÃO OFICIAL PARA LEITURA OFFLINE</span>
                        </button>
                    </div>
                </div>
            `;

            const contentBox = elements.modalBody.querySelector('#readerContentBox');
            const progressFill = elements.modalBody.querySelector('#readerProgressBar');
            const progressSectionName = elements.modalBody.querySelector('#progressSectionName');
            const btnPrev = elements.modalBody.querySelector('#btnReaderPrev');
            const btnNext = elements.modalBody.querySelector('#btnReaderNext');
            const btnToc = elements.modalBody.querySelector('#btnReaderToc');
            const btnToggleToc = elements.modalBody.querySelector('#btnToggleToc');
            const btnDownload = elements.modalBody.querySelector('#btnDownloadFullBook');

            let currentSecIdx = 0; // 0 = Cover, 1 = TOC, 2+ = Chapters

            function renderSection(idx) {
                if (idx < 0 || idx >= data.sections.length) return;
                currentSecIdx = idx;
                const sec = data.sections[idx];

                // Atualiza barra de progresso
                const progressPct = Math.round((idx / (data.sections.length - 1)) * 100);
                if (progressFill) progressFill.style.width = `${progressPct}%`;
                if (progressSectionName) progressSectionName.textContent = `${sec.navTitle || sec.title} (${progressPct}%)`;

                // Renderiza o conteúdo da seção
                if (sec.type === 'cover') {
                    contentBox.innerHTML = sec.html;
                    const btnStart = contentBox.querySelector('#btnCoverStartRead');
                    if (btnStart) {
                        btnStart.addEventListener('click', () => {
                            triggerHaptic(15);
                            renderSection(1); // Vai para o Sumário
                        });
                    }
                } else if (sec.type === 'toc') {
                    contentBox.innerHTML = sec.html;
                    const tocList = contentBox.querySelector('#bookTocList');
                    if (tocList) {
                        tocList.innerHTML = '';
                        data.sections.forEach((s, i) => {
                            if (s.type === 'cover') return;
                            const item = document.createElement('div');
                            item.className = 'book-toc-item';
                            item.innerHTML = `
                                <div class="toc-item-left">
                                    <div class="toc-number">${s.number || (i === 1 ? '📑' : i)}</div>
                                    <div class="toc-info">
                                        <h5>${s.title}</h5>
                                        <p>${s.navTitle} · Leitura recomendada</p>
                                    </div>
                                </div>
                                <span class="toc-time-badge">${s.readTime || '3 min'}</span>
                            `;
                            item.addEventListener('click', () => {
                                triggerHaptic(15);
                                renderSection(i);
                            });
                            tocList.appendChild(item);
                        });
                    }
                } else {
                    // Capítulo de texto
                    contentBox.innerHTML = `
                        <div class="reader-chapter-title-box" style="margin-bottom: 16px;">
                            <span class="book-cover-badge" style="margin-bottom: 6px;"><i class="fa-solid fa-feather"></i> ${sec.number || 'CAPÍTULO'} · ${sec.readTime || '5 min'}</span>
                            <h3 style="font-size: 19px; line-height: 1.35; margin-bottom: 6px;">${sec.title}</h3>
                        </div>
                        ${sec.content}
                    `;

                    // Adiciona botão de copiar prático nos cards de script/bio dentro dos capítulos
                    contentBox.querySelectorAll('.tactical-script-card').forEach(card => {
                        const header = card.querySelector('.script-card-header');
                        const scriptTextEl = card.querySelector('.script-text');
                        if (header && scriptTextEl && !header.querySelector('.btn-copy-ebook-script')) {
                            const copyBtn = document.createElement('button');
                            copyBtn.className = 'btn-copy-ebook-script';
                            copyBtn.style.cssText = 'background:rgba(245,158,11,0.14); border:1px solid rgba(245,158,11,0.35); color:#fbbf24; border-radius:6px; padding:3px 9px; font-size:11px; font-weight:700; cursor:pointer; display:inline-flex; align-items:center; gap:5px;';
                            copyBtn.innerHTML = '<i class="fa-regular fa-copy"></i> Copiar';
                            copyBtn.addEventListener('click', () => {
                                const rawText = scriptTextEl.innerText.trim().replace(/^"|"$/g, '');
                                navigator.clipboard.writeText(rawText);
                                copyBtn.innerHTML = '<i class="fa-solid fa-check"></i> Copiado!';
                                showToast('Script do livro copiado!');
                                setTimeout(() => {
                                    copyBtn.innerHTML = '<i class="fa-regular fa-copy"></i> Copiar';
                                }, 1800);
                            });
                            header.appendChild(copyBtn);
                        }
                    });
                }

                // Scroll para o topo
                contentBox.scrollTop = 0;

                // Desabilita botões nos limites
                if (btnPrev) btnPrev.disabled = (idx === 0);
                if (btnNext) btnNext.disabled = (idx === data.sections.length - 1);
            }

            if (btnPrev) {
                btnPrev.addEventListener('click', () => {
                    triggerHaptic(10);
                    renderSection(currentSecIdx - 1);
                });
            }

            if (btnNext) {
                btnNext.addEventListener('click', () => {
                    triggerHaptic(10);
                    renderSection(currentSecIdx + 1);
                });
            }

            if (btnToc) {
                btnToc.addEventListener('click', () => {
                    triggerHaptic(10);
                    renderSection(1); // Sumário
                });
            }

            if (btnToggleToc) {
                btnToggleToc.addEventListener('click', () => {
                    triggerHaptic(10);
                    renderSection(1); // Sumário
                });
            }

            if (btnDownload) {
                btnDownload.addEventListener('click', () => {
                    window.downloadFullBookPdf(modId);
                });
            }

            // Inicia na Capa do Livro (Seção 0)
            renderSection(0);

        } else {
            // Conteúdo de Vídeo-Aulas (Kiwify)
            elements.modalBody.innerHTML = data.html;
        }

        elements.moduleModal.classList.remove('hidden');
        document.body.style.overflow = 'hidden';
    }

    function closeModuleModal() {
        triggerHaptic(15);
        elements.moduleModal.classList.add('hidden');
        document.body.style.overflow = '';
    }

    // ==========================================================================
    // RECARGA DE CRÉDITOS AVULSOS (ARSENAL)
    // ==========================================================================
    function setupCreditRecharge() {
        refreshAllKiwifyCheckoutLinks();

        // Intercepta qualquer clique em link da Kiwify para garantir ?email={email_do_usuario_logado} e registrar InitiateCheckout no VeroTrack
        document.addEventListener('click', (e) => {
            const link = e.target.closest('a[href*="pay.kiwify.com.br"]');
            if (link) {
                const baseHref = link.getAttribute('data-base-href') || link.getAttribute('href') || '';
                if (baseHref) {
                    const cleanBase = baseHref.split('?')[0];
                    link.setAttribute('data-base-href', cleanBase);
                    link.href = decorateKiwifyUrlWithEmail(cleanBase);
                    const title = (link.innerText || 'Plano Ordem Oculta').trim().replace(/\s+/g, ' ');
                    trackInitiateCheckout(link.href, title);
                }
            }
            const btnArsenal = e.target.closest('.btn-arsenal-checkout');
            if (btnArsenal) {
                const checkoutUrl = btnArsenal.getAttribute('data-checkout');
                if (checkoutUrl) {
                    const mod = btnArsenal.getAttribute('data-module') || 'modulo';
                    trackInitiateCheckout(checkoutUrl, 'Arsenal: ' + mod);
                }
            }
        });

        const rechargeCard = document.getElementById('card-credit-recharge');
        if (!rechargeCard) return;

        const packageOptions = rechargeCard.querySelectorAll('.credit-package-option');
        const btnBuy = document.getElementById('btnBuyCredits');

        packageOptions.forEach(opt => {
            opt.addEventListener('click', () => {
                triggerHaptic(20);
                packageOptions.forEach(o => o.classList.remove('active'));
                opt.classList.add('active');

                const credits = opt.dataset.credits || '25';
                const price = opt.dataset.price || '19,90';
                const checkout = opt.dataset.checkout || 'https://pay.kiwify.com.br/f8sgCLT';

                if (btnBuy) {
                    btnBuy.setAttribute('data-base-href', checkout);
                    btnBuy.href = decorateKiwifyUrlWithEmail(checkout);
                    btnBuy.innerHTML = `<span>Comprar ${credits} Créditos · R$ ${price}</span><i class="fa-solid fa-arrow-right"></i>`;
                }
            });
        });

        // Atalho do modal de bloqueio (Paywall) direto para o card de recarga no Arsenal
        const btnLockRecharge = document.getElementById('btnLockRecharge');
        if (btnLockRecharge && btnLockRecharge.tagName === 'BUTTON') {
            btnLockRecharge.addEventListener('click', () => {
                const paywallModal = document.getElementById('paywallLockModal');
                if (paywallModal) paywallModal.classList.add('hidden');

                const arsenalNavBtn = document.querySelector('.nav-item[data-tab="tab-arsenal"]');
                if (arsenalNavBtn) {
                    arsenalNavBtn.click();
                    setTimeout(() => {
                        rechargeCard.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    }, 150);
                }
            });
        }
    }

    // Botões de Copiar com 1 Clique
    function setupCopyButtons() {
        document.querySelectorAll('.btn-copy').forEach(btn => {
            btn.onclick = (e) => {
                e.stopPropagation();
                triggerHaptic(20);
                const targetId = btn.dataset.target;
                if ((targetId === 'textOption2' || targetId === 'textOption3') && localStorage.getItem('ordem_is_demo') === '1') {
                    openOracleBlurredUnlockModal();
                    return;
                }
                const targetEl = document.getElementById(targetId);
                if (!targetEl) return;

                const textToCopy = targetEl.textContent.trim().replace(/^"|"$/g, '');
                
                const onCopied = () => {
                    handleCopySuccess(btn);
                    if (targetId === 'textOption1' && localStorage.getItem('ordem_is_demo') === '1' && isFlashOfferActive() && !flashAutoShownThisSession) {
                        if (flashAutoOpenTimeoutId) {
                            clearTimeout(flashAutoOpenTimeoutId);
                            flashAutoOpenTimeoutId = null;
                        }
                        flashAutoShownThisSession = true;
                        setTimeout(() => {
                            if (isFlashOfferActive()) {
                                openFlashOfferModal('copy_option1');
                            }
                        }, 1200);
                    }
                };
                if (navigator.clipboard && window.isSecureContext) {
                    navigator.clipboard.writeText(textToCopy).then(() => {
                        onCopied();
                    }).catch(() => {
                        fallbackCopy(textToCopy, btn, onCopied);
                    });
                } else {
                    fallbackCopy(textToCopy, btn, onCopied);
                }
            };
        });
    }

    function fallbackCopy(text, btn, onSuccessCb) {
        const textArea = document.createElement("textarea");
        textArea.value = text;
        textArea.style.position = "fixed";
        textArea.style.left = "-999999px";
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();
        try {
            document.execCommand('copy');
            if (typeof onSuccessCb === 'function') onSuccessCb();
            else handleCopySuccess(btn);
        } catch (err) {
            showToast('Erro ao copiar.');
        }
        document.body.removeChild(textArea);
    }

    function handleCopySuccess(btn) {
        const originalHTML = btn.innerHTML;
        btn.innerHTML = '<i class="fa-solid fa-check" style="color: #10b981;"></i><span style="color: #10b981;">Copiado!</span>';
        btn.style.borderColor = '#10b981';
        showToast('Copiado para a área de transferência!');

        setTimeout(() => {
            btn.innerHTML = originalHTML;
            btn.style.borderColor = '';
        }, 2000);
    }

    function setupProfileEvaluator() {
        const viewPane = document.getElementById('view-profile-eval');
        if (!viewPane) return;

        let selectedPlatform = 'instagram';
        let bioDataUrl = null;
        let avatarDataUrl = null;
        const gridDataUrls = [null, null, null, null];

        const platBtns = viewPane.querySelectorAll('.pe-plat-btn');
        const bioHint = document.getElementById('peBioHint');
        const avatarHint = document.getElementById('peAvatarHint');

        const bioInput = document.getElementById('peBioInput');
        const bioSlot = document.getElementById('peBioSlot');
        const bioPreview = document.getElementById('peBioPreview');
        const bioPlaceholder = document.getElementById('peBioPlaceholder');
        const bioClear = document.getElementById('peBioClear');

        const avatarInput = document.getElementById('peAvatarInput');
        const avatarSlot = document.getElementById('peAvatarSlot');
        const avatarPreview = document.getElementById('peAvatarPreview');
        const avatarPlaceholder = document.getElementById('peAvatarPlaceholder');
        const avatarClear = document.getElementById('peAvatarClear');

        const gridCountBadge = document.getElementById('peGridCountBadge');
        const btnRun = document.getElementById('btnRunProfileEval');
        const formCard = document.getElementById('peFormCard');
        const loadingCard = document.getElementById('peLoadingCard');
        const loadingText = document.getElementById('peLoadingText');
        const resultsBox = document.getElementById('peResultsContainer');
        const btnReset = document.getElementById('btnResetProfileEval');
        const btnDemoUpgrade = document.getElementById('btnPeDemoUpgrade');

        if (btnDemoUpgrade) {
            btnDemoUpgrade.addEventListener('click', () => {
                openGlobalPaywallModal({
                    isDemo: true,
                    customTitle: 'Avaliador de Perfil Exclusivo para Membros',
                    customDesc: 'Descubra sua nota real de 0 a 10 no Instagram e no Tinder com diagnóstico da Bio, Foto de Perfil e das 4 primeiras fotos da grade:'
                });
            });
        }

        function updatePlatformHints() {
            if (bioHint) {
                bioHint.textContent = selectedPlatform === 'tinder'
                    ? 'Print da sua Bio no Tinder'
                    : 'Topo do Insta (Bio + Destaques)';
            }
            if (avatarHint) {
                avatarHint.textContent = selectedPlatform === 'tinder'
                    ? 'Sua 1ª foto do Tinder (impacto 2s)'
                    : 'Sua foto principal em tamanho bom';
            }
        }

        platBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                triggerHaptic(12);
                platBtns.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                selectedPlatform = btn.dataset.pePlatform === 'tinder' ? 'tinder' : 'instagram';
                updatePlatformHints();
            });
        });

        function updateGridCounter() {
            const count = gridDataUrls.filter(Boolean).length;
            if (!gridCountBadge) return;
            gridCountBadge.textContent = `${count}/4 fotos`;
            gridCountBadge.classList.remove('missing', 'complete');
            gridCountBadge.classList.add(count === 4 ? 'complete' : 'missing');
        }

        function readAndCompressSlot(file, cb, maxDim = 720, quality = 0.72) {
            if (!file || !file.type.startsWith('image/')) {
                showToast('Selecione uma imagem válida.');
                return;
            }
            const reader = new FileReader();
            reader.onload = async (ev) => {
                const raw = ev.target && ev.target.result;
                if (!raw) return;
                const compressed = await compressPrintDataUrl(raw, maxDim, quality, file);
                cb(compressed);
            };
            reader.readAsDataURL(file);
        }

        function setSlotState(slotEl, placeholderEl, previewEl, clearEl, dataUrl) {
            if (!slotEl || !placeholderEl || !previewEl || !clearEl) return;
            if (dataUrl) {
                previewEl.src = dataUrl;
                previewEl.classList.remove('hidden');
                placeholderEl.classList.add('hidden');
                clearEl.classList.remove('hidden');
                slotEl.classList.add('has-file');
            } else {
                previewEl.src = '';
                previewEl.classList.add('hidden');
                placeholderEl.classList.remove('hidden');
                clearEl.classList.add('hidden');
                slotEl.classList.remove('has-file');
            }
        }

        if (bioInput) {
            bioInput.addEventListener('change', (e) => {
                const file = e.target.files && e.target.files[0];
                if (!file) return;
                readAndCompressSlot(file, (img) => {
                    bioDataUrl = img;
                    setSlotState(bioSlot, bioPlaceholder, bioPreview, bioClear, img);
                }, 1600, 0.90);
            });
        }
        if (bioClear) {
            bioClear.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                bioDataUrl = null;
                if (bioInput) bioInput.value = '';
                setSlotState(bioSlot, bioPlaceholder, bioPreview, bioClear, null);
            });
        }

        if (avatarInput) {
            avatarInput.addEventListener('change', (e) => {
                const file = e.target.files && e.target.files[0];
                if (!file) return;
                readAndCompressSlot(file, (img) => {
                    avatarDataUrl = img;
                    setSlotState(avatarSlot, avatarPlaceholder, avatarPreview, avatarClear, img);
                });
            });
        }
        if (avatarClear) {
            avatarClear.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                avatarDataUrl = null;
                if (avatarInput) avatarInput.value = '';
                setSlotState(avatarSlot, avatarPlaceholder, avatarPreview, avatarClear, null);
            });
        }

        viewPane.querySelectorAll('.pe-grid-slot').forEach((slotEl) => {
            const idx = parseInt(slotEl.dataset.gridIdx || '0', 10);
            const input = slotEl.querySelector('.pe-grid-input');
            const placeholder = slotEl.querySelector('.pe-slot-placeholder');
            const preview = slotEl.querySelector('.pe-slot-preview');
            const clearBtn = slotEl.querySelector('.pe-slot-clear');

            if (input) {
                input.addEventListener('change', (e) => {
                    const file = e.target.files && e.target.files[0];
                    if (!file) return;
                    readAndCompressSlot(file, (img) => {
                        gridDataUrls[idx] = img;
                        setSlotState(slotEl, placeholder, preview, clearBtn, img);
                        updateGridCounter();
                    });
                });
            }
            if (clearBtn) {
                clearBtn.addEventListener('click', (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    gridDataUrls[idx] = null;
                    if (input) input.value = '';
                    setSlotState(slotEl, placeholder, preview, clearBtn, null);
                    updateGridCounter();
                });
            }
        });

        function renderProfileResult(res) {
            const d = res.data || {};
            const scoreVal = typeof d.overallScore === 'number' ? d.overallScore : parseFloat(d.overallScore || '5.0') || 5.0;
            const scoreCircle = document.getElementById('peScoreCircle');
            const scoreEl = document.getElementById('peScoreValue');
            const pillEl = document.getElementById('peResultPlatformPill');
            const verdictEl = document.getElementById('peVerdictTitle');
            const summaryEl = document.getElementById('peSummaryText');
            const missingAlert = document.getElementById('peMissingGridAlert');
            const pillarsEl = document.getElementById('pePillarsList');
            const errorsEl = document.getElementById('peCriticalErrorsList');
            const actionsEl = document.getElementById('peActionPlanList');
            const biosEl = document.getElementById('peBioSuggestionsList');
            const bookPitchEl = document.getElementById('peBookPitchText');
            const bookBuyBtn = document.getElementById('peBookBuyBtn');
            const bookReadBtn = document.getElementById('peBookReadBtn');

            if (scoreEl) scoreEl.textContent = scoreVal.toFixed(1).replace('.', ',');
            if (scoreCircle) {
                scoreCircle.classList.remove('low', 'mid', 'high');
                scoreCircle.classList.add(scoreVal < 5.0 ? 'low' : (scoreVal < 7.8 ? 'mid' : 'high'));
            }
            if (pillEl) pillEl.textContent = (res.platform === 'tinder' ? 'TINDER' : 'INSTAGRAM');
            if (verdictEl) verdictEl.textContent = d.verdictLabel || 'Diagnóstico Concluído';
            if (summaryEl) summaryEl.textContent = d.summary || '';
            if (missingAlert) {
                if (res.missing_grid_warning) missingAlert.classList.remove('hidden');
                else missingAlert.classList.add('hidden');
            }

            if (pillarsEl) {
                const list = Array.isArray(d.pillars) ? d.pillars : [];
                pillarsEl.innerHTML = list.map((p) => {
                    const pScore = Math.max(0, Math.min(10, Number(p.score || 0)));
                    const pct = Math.round(pScore * 10);
                    return `
                        <div class="pe-pillar-item">
                            <div class="pe-pillar-top">
                                <span>${escapeHtml(p.label || p.key || '')}</span>
                                <strong>${pScore.toFixed(1).replace('.', ',')}/10</strong>
                            </div>
                            <div class="pe-pillar-bar-bg"><div class="pe-pillar-bar-fill" style="width:${pct}%"></div></div>
                            <p class="pe-pillar-note">${escapeHtml(p.note || '')}</p>
                        </div>
                    `;
                }).join('');
            }

            if (errorsEl) {
                const errs = Array.isArray(d.criticalErrors) ? d.criticalErrors : [];
                errorsEl.innerHTML = errs.map(e => `<li>${escapeHtml(e)}</li>`).join('');
            }

            if (actionsEl) {
                const acts = Array.isArray(d.actionPlan) ? d.actionPlan : [];
                actionsEl.innerHTML = acts.map(a => `<li>${escapeHtml(a)}</li>`).join('');
            }

            if (biosEl) {
                const bios = Array.isArray(d.bioSuggestions) ? d.bioSuggestions : [];
                biosEl.innerHTML = bios.map((bText, i) => `
                    <div class="pe-bio-opt">
                        <p id="peBioOpt${i}">${escapeHtml(bText)}</p>
                        <button type="button" class="btn-copy-small pe-copy-bio" data-bio-idx="${i}"><i class="fa-regular fa-copy"></i> Copiar</button>
                    </div>
                `).join('');
                biosEl.querySelectorAll('.pe-copy-bio').forEach(btn => {
                    btn.addEventListener('click', () => {
                        const i = btn.dataset.bioIdx;
                        const txtEl = document.getElementById(`peBioOpt${i}`);
                        if (txtEl) copyTextToClipboard(txtEl.textContent, btn);
                    });
                });
            }

            if (bookPitchEl && d.bookPitch) {
                bookPitchEl.textContent = d.bookPitch;
            }

            let unlockedMods = [];
            try {
                unlockedMods = JSON.parse(localStorage.getItem('ordem_unlocked_modules') || '[]');
            } catch {}
            const hasBook = Array.isArray(unlockedMods) && unlockedMods.includes('perfil-magnetico');

            if (bookBuyBtn && bookReadBtn) {
                if (hasBook) {
                    bookBuyBtn.classList.add('hidden');
                    bookReadBtn.classList.remove('hidden');
                    bookReadBtn.onclick = () => openModuleModal('perfil-magnetico');
                } else {
                    bookReadBtn.classList.add('hidden');
                    bookBuyBtn.classList.remove('hidden');
                    bookBuyBtn.href = decorateKiwifyUrlWithEmail('https://pay.kiwify.com.br/HUaTvIz');
                }
            }

            if (resultsBox) {
                resultsBox.classList.remove('hidden');
                resultsBox.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
        }

        if (btnRun) {
            btnRun.addEventListener('click', async () => {
                triggerHaptic(20);
                const cleanGrid = gridDataUrls.filter(Boolean);
                if (!bioDataUrl && !avatarDataUrl && cleanGrid.length === 0) {
                    showToast('Envie pelo menos 1 print/foto (Bio, Foto de Perfil ou Grade).');
                    return;
                }

                if (!localStorage.getItem('ordem_auth_token')) {
                    openAuthGateForUnlock({
                        kicker: 'AVALIAÇÃO GRÁTIS · AUDITORIA PRONTA',
                        title: 'Onde liberamos a nota do seu perfil?',
                        subtitle: 'Coloque seu melhor e-mail e WhatsApp abaixo para destravar sua avaliação gratuita agora (sem senha e sem cartão):',
                        btnLabel: 'LIBERAR AVALIAÇÃO GRÁTIS ⚡',
                        onUnlocked: () => btnRun.click()
                    });
                    return;
                }

                const isDemo = localStorage.getItem('ordem_is_demo') === '1';
                if (isDemo) {
                    const dq = getStoredDemoQuotas();
                    const peRem = (dq && typeof dq.profile_eval_remaining === 'number') ? dq.profile_eval_remaining : 1;
                    if (peRem <= 0) {
                        openGlobalPaywallModal({
                            isDemo: true,
                            customTitle: 'Você usou seus 2 tokens gratuitos no Avaliador',
                            customDesc: 'Escolha seu plano oficial abaixo para continuar avaliando seu Instagram e Tinder sempre que atualizar fotos ou Bio:'
                        });
                        return;
                    }
                } else if (getGlobalCredits() < 2) {
                    openGlobalPaywallModal({ isDemo: false });
                    return;
                }

                btnRun.disabled = true;
                if (resultsBox) resultsBox.classList.add('hidden');
                if (loadingText) {
                    loadingText.textContent = selectedPlatform === 'tinder'
                        ? 'O Mestre está analisando seu Tinder...'
                        : 'O Mestre está analisando seu Instagram...';
                }
                if (loadingCard) loadingCard.classList.remove('hidden');

                let res = null;
                try {
                    res = await callOrdemEndpoint('profile-evaluator', {
                        platform: selectedPlatform,
                        bioImage: bioDataUrl || '',
                        avatarImage: avatarDataUrl || '',
                        gridImages: cleanGrid
                    });
                } catch (err) {
                    console.error('Erro no Avaliador de Perfil:', err);
                    res = { success: false, error: 'Falha momentânea ao enviar suas fotos. Tente novamente.' };
                } finally {
                    if (loadingCard) loadingCard.classList.add('hidden');
                    btnRun.disabled = false;
                }

                if (!res || !res.success || !res.data) {
                    if (res && !res.no_credits) {
                        showToast((res && res.error) || 'Não foi possível avaliar seu perfil agora.');
                    }
                    return;
                }

                renderProfileResult(res);
                if (window.saveActivityHistory) {
                    const labelPlat = res.platform === 'tinder' ? 'Tinder' : 'Instagram';
                    window.saveActivityHistory(
                        `AVALIADOR · ${labelPlat.toUpperCase()}`,
                        `Nota ${res.data.overallScore ?? '-'}/10 (${res.grid_count || 0}/4 fotos)`,
                        res.data.verdictLabel || res.data.summary || '',
                        'view-profile-eval'
                    );
                }
                showToast('Avaliação concluída!');
            });
        }

        if (btnReset) {
            btnReset.addEventListener('click', () => {
                triggerHaptic(10);
                if (resultsBox) resultsBox.classList.add('hidden');
                if (formCard) formCard.scrollIntoView({ behavior: 'smooth', block: 'start' });
            });
        }
    }

    function showToast(message, durationMs = 2800, extraClass = '') {
        elements.toastMsg.textContent = message;
        elements.toast.classList.remove('toast-flash-urgent');
        if (extraClass) {
            elements.toast.classList.add(extraClass);
        }
        elements.toast.classList.remove('hidden');
        clearTimeout(elements.toastTimeout);
        elements.toastTimeout = setTimeout(() => {
            elements.toast.classList.add('hidden');
            elements.toast.classList.remove('toast-flash-urgent');
        }, durationMs);
    }

    // Inicializa
    trackDemoViewContent();
    init();
});
