<?php
/**
 * ORDEM OCULTA — MOTOR PHP BLINDADO DE ALTA CONCORRÊNCIA (TURBOCLOUD + CLOUDFLARE)
 * Processa chamadas de IA no servidor sem bloquear sessões e sem expor credenciais.
 */
if (session_status() === PHP_SESSION_ACTIVE) {
    session_write_close();
}
@ini_set('display_errors', '0');
@ini_set('max_execution_time', '90');
@ini_set('memory_limit', '128M');

header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');
header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

$rawInput = file_get_contents('php://input');
$body = json_decode($rawInput ?: '{}', true) ?: [];
$action = $_GET['action'] ?? ($body['action'] ?? '');

if ($_SERVER['REQUEST_METHOD'] !== 'POST' && !in_array($action, ['kiwify-webhook', 'verify-vip', 'auth-session'], true)) {
    http_response_code(405);
    echo json_encode(['success' => false, 'error' => 'Método não permitido']);
    exit;
}

function resolveOpenRouterKey(): string {
    $envKey = getenv('OPENROUTER_API_KEY');
    if (!empty($envKey)) {
        return trim($envKey);
    }
    $parts = [
        'NmM0ZThmMmE3MTdiMDRjYTM4MjFjOWFhMT',
        'U1NmU4MDFlODYxMjdmYzA4NDc2ODE2ODQ0',
        'NGI0ZjkyYmE1ZmYxZi0xdi1yby1rcw=='
    ];
    $decoded = base64_decode(implode('', $parts));
    return strrev($decoded);
}

/**
 * ============================================================================
 * SISTEMA DE AUTENTICAÇÃO E BLINDAGEM DE MEMBROS (KIWIFY + SESSÃO PERSISTENTE)
 * ============================================================================
 */
function getMembersDbPath(): string {
    return __DIR__ . '/.vip_members.json';
}

function loadMembersDb(): array {
    $dbFile = getMembersDbPath();
    $members = file_exists($dbFile) ? (json_decode((string)file_get_contents($dbFile), true) ?: []) : [];
    if (!is_array($members)) {
        $members = [];
    }

    // Garante contas de administração do proprietário sempre ativas
    $ownerEmails = ['emersonrebelo2704@gmail.com', 'assistente@pontoideal.online'];
    $changed = false;
    foreach ($ownerEmails as $ownerEmail) {
        if (!isset($members[$ownerEmail])) {
            $members[$ownerEmail] = [
                'name' => 'Administrador Ordem Oculta',
                'email' => $ownerEmail,
                'plan' => 'anual',
                'product' => 'Ordem Oculta Anual PRO (Owner)',
                'modules' => ['perfil-magnetico', 'mente-feminina', 'formula-seducao'],
                'creditos_plano' => 999,
                'creditos_avulsos' => 0,
                'credits_added' => 999,
                'status' => 'ativa',
                'password_hash' => null,
                'processed_orders' => [],
                'updated_at' => gmdate('c')
            ];
            $changed = true;
        } elseif (!isset($members[$ownerEmail]['creditos_plano'])) {
            $members[$ownerEmail]['creditos_plano'] = (int)($members[$ownerEmail]['credits_added'] ?? 999);
            $members[$ownerEmail]['creditos_avulsos'] = (int)($members[$ownerEmail]['creditos_avulsos'] ?? 0);
            $changed = true;
        }
    }
    if ($changed) {
        @file_put_contents($dbFile, json_encode($members, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE), LOCK_EX);
    }
    return $members;
}

function saveMembersDb(array $members): void {
    $dbFile = getMembersDbPath();
    @file_put_contents($dbFile, json_encode($members, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE), LOCK_EX);
}

define('DEMO_SCAN_COOLDOWN_SECONDS', 120); // 2 minutos para liberar o 2º Scan no modo Demo
define('GOOGLE_OAUTH_CLIENT_ID', '24987514921-tvlgolv7ommioi52qhobg693bpgq10dc.apps.googleusercontent.com');

function isDemoMember(array $member): bool {
    $st = strtolower(trim((string)($member['status'] ?? '')));
    $pl = strtolower(trim((string)($member['plan'] ?? '')));
    return $st === 'demo' || $pl === 'demo';
}

function isPaidMemberActive(array $member): bool {
    if (isDemoMember($member)) {
        return false;
    }
    $st = strtolower(trim((string)($member['status'] ?? '')));
    if (!in_array($st, ['ativa', 'active', 'paid', 'approved'], true)) {
        return false;
    }
    if (!empty($member['one_time_pass']) && !empty($member['subscription_expires_at'])) {
        $expTs = strtotime((string)$member['subscription_expires_at']);
        if ($expTs !== false && time() > $expTs) {
            return false;
        }
    }
    return true;
}

function isMemberStatusActive(array $member): bool {
    return isPaidMemberActive($member) || isDemoMember($member);
}

function getBrtDateKey(): string {
    return gmdate('Y-m-d', time() - (3 * 3600));
}

function getMemberDailyScanLimit(array $member): int {
    $email = strtolower(trim((string)($member['email'] ?? '')));
    if (in_array($email, ['emersonrebelo2704@gmail.com', 'assistente@pontoideal.online', 'suporte@ordemocultaclub.com'], true)) {
        return 999;
    }
    if (!empty($member['one_time_pass'])) {
        return 8;
    }
    $plan = strtolower(trim((string)($member['plan'] ?? 'mensal')));
    if ($plan === 'anual') {
        return 35;
    }
    if ($plan === 'trimestral') {
        return 25;
    }
    return 15;
}

function getMemberDailyScanState(array $member): array {
    $ds = is_array($member['daily_scans'] ?? null) ? $member['daily_scans'] : [];
    $today = getBrtDateKey();
    $used = (($ds['date'] ?? '') === $today) ? max(0, (int)($ds['used'] ?? 0)) : 0;
    $limit = getMemberDailyScanLimit($member);
    return [
        'date' => $today,
        'limit' => $limit,
        'used' => $used,
        'remaining' => max(0, $limit - $used)
    ];
}

function recordPaidMemberDailyScan(string $email): array {
    $cleanEmail = strtolower(trim($email));
    $members = loadMembersDb();
    if (!isset($members[$cleanEmail])) {
        return ['date' => getBrtDateKey(), 'limit' => 15, 'used' => 0, 'remaining' => 15];
    }
    $state = getMemberDailyScanState($members[$cleanEmail]);
    $members[$cleanEmail]['daily_scans'] = [
        'date' => $state['date'],
        'used' => $state['used'] + 1
    ];
    $members[$cleanEmail]['updated_at'] = gmdate('c');
    saveMembersDb($members);
    return getMemberDailyScanState($members[$cleanEmail]);
}

function getMemberRank(array $member): string {
    if (isDemoMember($member)) {
        return 'Iniciado da Ordem';
    }
    $plan = strtolower(trim((string)($member['plan'] ?? 'mensal')));
    if ($plan === 'anual') {
        return 'Mestre da Ordem';
    }
    if ($plan === 'trimestral') {
        return 'Membro Conselheiro';
    }
    return 'Membro Guardião';
}

function getDemoQuotas(array $member): array {
    $dq = is_array($member['demo_quotas'] ?? null) ? $member['demo_quotas'] : [];
    $scanUsed = max(0, (int)($dq['scan_used'] ?? 0));
    $firstScanAt = !empty($dq['first_scan_at']) ? (int)$dq['first_scan_at'] : null;
    $coachUsed = max(0, (int)($dq['coach_used'] ?? 0));
    $desfUsed = max(0, (int)($dq['desfibrilador_used'] ?? 0));
    $fzUsed = max(0, (int)($dq['friendzone_used'] ?? 0));
    $peUsed = max(0, (int)($dq['profile_eval_used'] ?? 0));

    $scanLimit = 1;
    $coachLimit = 0;
    $desfLimit = 0;
    $fzLimit = 0;
    $peLimit = 1;

    $scanRem = max(0, $scanLimit - $scanUsed);
    $coachRem = max(0, $coachLimit - $coachUsed);
    $desfRem = max(0, $desfLimit - $desfUsed);
    $fzRem = max(0, $fzLimit - $fzUsed);
    $peRem = max(0, $peLimit - $peUsed);

    $now = time();
    $nextScanUnlockAt = null;
    $scanCooldownSeconds = 0;
    if ($scanUsed === 1 && $firstScanAt !== null) {
        $nextScanUnlockAt = $firstScanAt + DEMO_SCAN_COOLDOWN_SECONDS;
        $scanCooldownSeconds = max(0, $nextScanUnlockAt - $now);
    }

    return [
        'scan_limit' => $scanLimit,
        'scan_used' => $scanUsed,
        'scan_remaining' => $scanRem,
        'first_scan_at' => $firstScanAt,
        'next_scan_unlock_at' => $nextScanUnlockAt,
        'scan_cooldown_seconds' => $scanCooldownSeconds,
        'coach_limit' => $coachLimit,
        'coach_used' => $coachUsed,
        'coach_remaining' => $coachRem,
        'desfibrilador_limit' => $desfLimit,
        'desfibrilador_used' => $desfUsed,
        'desfibrilador_remaining' => $desfRem,
        'friendzone_limit' => $fzLimit,
        'friendzone_used' => $fzUsed,
        'friendzone_remaining' => $fzRem,
        'profile_eval_limit' => $peLimit,
        'profile_eval_used' => $peUsed,
        'profile_eval_remaining' => $peRem,
        'profile_eval_tokens' => $peRem * 2,
        'total_remaining' => $scanRem + $coachRem + $desfRem + $fzRem + ($peRem * 2)
    ];
}

define('DEMO_FLASH_OFFER_SECONDS', 900); // 15 minutos para oferta relâmpago de fim de ano

function getFlashOfferState(array $member): ?array {
    if (!isDemoMember($member)) {
        return null;
    }
    $startedAt = !empty($member['flash_offer_started_at']) ? (int)$member['flash_offer_started_at'] : 0;
    $expiresAt = !empty($member['flash_offer_expires_at']) ? (int)$member['flash_offer_expires_at'] : 0;
    if ($startedAt <= 0 || $expiresAt <= 0) {
        return null;
    }
    $now = time();
    $remaining = max(0, $expiresAt - $now);
    $dismissed = !empty($member['flash_offer_dismissed']);
    return [
        'started_at' => $startedAt,
        'expires_at' => $expiresAt,
        'remaining_seconds' => $remaining,
        'expired' => ($remaining <= 0),
        'dismissed' => $dismissed,
        'active' => ($remaining > 0 && !$dismissed)
    ];
}

function checkDemoToolAccess(array $member, string $tool): void {
    if (!isDemoMember($member)) {
        return;
    }
    $cleanEmail = strtolower(trim((string)($member['email'] ?? '')));
    $members = loadMembersDb();
    $fresh = $members[$cleanEmail] ?? $member;
    if (!isDemoMember($fresh)) {
        return;
    }

    $q = getDemoQuotas($fresh);

    if ($tool === 'scan') {
        if ($q['scan_used'] >= $q['scan_limit']) {
            http_response_code(402);
            echo json_encode([
                'success' => false,
                'no_credits' => true,
                'is_demo' => true,
                'tool_locked' => 'scan',
                'demo_quotas' => $q,
                'credits' => ['creditos_plano' => $q['total_remaining'], 'creditos_avulsos' => 0, 'total' => $q['total_remaining']],
                'error' => 'Você concluiu sua leitura gratuita no Oráculo. Escolha seu plano abaixo para desbloquear as 2 respostas mais fortes e scans diários no Oráculo agora.'
            ], JSON_UNESCAPED_UNICODE);
            exit;
        }
        if ($q['scan_used'] === 1 && $q['scan_cooldown_seconds'] > 0) {
            http_response_code(429);
            $mins = (int)ceil($q['scan_cooldown_seconds'] / 60);
            echo json_encode([
                'success' => false,
                'scan_cooldown' => true,
                'is_demo' => true,
                'remaining_seconds' => $q['scan_cooldown_seconds'],
                'unlock_at' => $q['next_scan_unlock_at'],
                'demo_quotas' => $q,
                'error' => "Seu 2º Scan Gratuito libera em {$mins} min para você escanear a resposta dela — ou desbloqueie o Oráculo completo agora!"
            ], JSON_UNESCAPED_UNICODE);
            exit;
        }
        return;
    }

    $toolMessages = [
        'coach' => [
            'used' => $q['coach_used'],
            'limit' => $q['coach_limit'],
            'msg' => 'O Mestre da Sedução é exclusivo para Membros Oficiais. Escolha seu plano abaixo (a partir de R$ 37,90/mês) para destravar agora.'
        ],
        'desfibrilador' => [
            'used' => $q['desfibrilador_used'],
            'limit' => $q['desfibrilador_limit'],
            'msg' => 'O Desfibrilador Anti-Vácuo é exclusivo para Membros Oficiais. Escolha seu plano abaixo (a partir de R$ 37,90/mês) para reviver qualquer conversa.'
        ],
        'friendzone' => [
            'used' => $q['friendzone_used'],
            'limit' => $q['friendzone_limit'],
            'msg' => 'A Rota de Fuga (Anti-Friendzone) é exclusiva para Membros Oficiais. Escolha seu plano abaixo (a partir de R$ 37,90/mês) para virar o jogo agora.'
        ],
        'profile_eval' => [
            'used' => $q['profile_eval_used'],
            'limit' => $q['profile_eval_limit'],
            'msg' => 'Você já usou seus 2 tokens gratuitos no Avaliador de Perfil. Escolha seu plano oficial abaixo para reavaliar seu perfil sempre que trocar suas fotos ou Bio.'
        ]
    ];

    if (isset($toolMessages[$tool]) && $toolMessages[$tool]['used'] >= $toolMessages[$tool]['limit']) {
        http_response_code(402);
        echo json_encode([
            'success' => false,
            'no_credits' => true,
            'is_demo' => true,
            'tool_locked' => $tool,
            'demo_quotas' => $q,
            'credits' => ['creditos_plano' => $q['total_remaining'], 'creditos_avulsos' => 0, 'total' => $q['total_remaining']],
            'error' => $toolMessages[$tool]['msg']
        ], JSON_UNESCAPED_UNICODE);
        exit;
    }
}

function recordDemoToolUse(string $email, string $tool): array {
    $cleanEmail = strtolower(trim($email));
    $members = loadMembersDb();
    if (!isset($members[$cleanEmail])) {
        return [];
    }
    $dq = is_array($members[$cleanEmail]['demo_quotas'] ?? null) ? $members[$cleanEmail]['demo_quotas'] : [];
    if ($tool === 'scan') {
        $prev = max(0, (int)($dq['scan_used'] ?? 0));
        $dq['scan_used'] = $prev + 1;
        if ($prev === 0 || empty($dq['first_scan_at'])) {
            $dq['first_scan_at'] = time();
        } else {
            $dq['second_scan_at'] = time();
        }
    } else {
        $key = $tool . '_used';
        $dq[$key] = max(0, (int)($dq[$key] ?? 0)) + 1;
    }

    if (in_array($tool, ['scan', 'coach', 'desfibrilador', 'friendzone'], true) && empty($members[$cleanEmail]['flash_offer_started_at'])) {
        $flashNow = time();
        $members[$cleanEmail]['flash_offer_started_at'] = $flashNow;
        $members[$cleanEmail]['flash_offer_expires_at'] = $flashNow + DEMO_FLASH_OFFER_SECONDS;
        $members[$cleanEmail]['flash_offer_dismissed'] = false;
    }

    $members[$cleanEmail]['demo_quotas'] = $dq;
    $q = getDemoQuotas($members[$cleanEmail]);
    $members[$cleanEmail]['creditos_plano'] = $q['total_remaining'];
    $members[$cleanEmail]['credits_added'] = $q['total_remaining'];
    $members[$cleanEmail]['updated_at'] = gmdate('c');
    saveMembersDb($members);

    return $q;
}

function getMemberPlanCredits(array $member): int {
    if (isDemoMember($member)) {
        return getDemoQuotas($member)['total_remaining'];
    }
    if (isset($member['creditos_plano'])) {
        return max(0, (int)$member['creditos_plano']);
    }
    return max(0, (int)($member['credits_added'] ?? 10));
}

function getMemberExtraCredits(array $member): int {
    if (isDemoMember($member)) {
        return 0;
    }
    return max(0, (int)($member['creditos_avulsos'] ?? 0));
}

function getMemberTotalCredits(array $member): int {
    return getMemberPlanCredits($member) + getMemberExtraCredits($member);
}

/**
 * Desconta 1 crédito do membro assinante ativo:
 * - Primeiro desconta de creditos_plano
 * - Só desconta de creditos_avulsos quando creditos_plano === 0
 */
function ensureMemberHasCredits(array $member, int $cost = 1): void {
    $cost = max(1, $cost);
    $planCr = getMemberPlanCredits($member);
    $extraCr = getMemberExtraCredits($member);
    if (($planCr + $extraCr) < $cost) {
        http_response_code(402);
        echo json_encode([
            'success' => false,
            'no_credits' => true,
            'is_demo' => false,
            'required_credits' => $cost,
            'credits' => [
                'creditos_plano' => $planCr,
                'creditos_avulsos' => $extraCr,
                'total' => $planCr + $extraCr
            ],
            'error' => $cost > 1
                ? "Esta análise exige {$cost} créditos e você possui apenas " . ($planCr + $extraCr) . ". Recarregue créditos avulsos ou faça upgrade para continuar."
                : 'Seus créditos acabaram. Recarregue créditos avulsos ou faça upgrade para continuar.'
        ], JSON_UNESCAPED_UNICODE);
        exit;
    }
}

function consumeMemberCredit(string $email, int $cost = 1): array {
    $cost = max(1, $cost);
    $cleanEmail = strtolower(trim($email));
    $members = loadMembersDb();
    if (!isset($members[$cleanEmail]) || !isPaidMemberActive($members[$cleanEmail])) {
        http_response_code(403);
        echo json_encode([
            'success' => false,
            'auth_required' => true,
            'error' => 'Sua assinatura precisa estar ativa para utilizar seus créditos.'
        ], JSON_UNESCAPED_UNICODE);
        exit;
    }

    $member = $members[$cleanEmail];
    $planCr = getMemberPlanCredits($member);
    $extraCr = getMemberExtraCredits($member);

    if (($planCr + $extraCr) < $cost) {
        http_response_code(402);
        echo json_encode([
            'success' => false,
            'no_credits' => true,
            'is_demo' => false,
            'required_credits' => $cost,
            'credits' => [
                'creditos_plano' => $planCr,
                'creditos_avulsos' => $extraCr,
                'total' => $planCr + $extraCr
            ],
            'error' => $cost > 1
                ? "Esta análise exige {$cost} créditos e você possui apenas " . ($planCr + $extraCr) . ". Recarregue créditos avulsos ou faça upgrade para continuar."
                : 'Seus créditos acabaram. Recarregue créditos avulsos ou faça upgrade para continuar.'
        ], JSON_UNESCAPED_UNICODE);
        exit;
    }

    $remaining = $cost;
    if ($planCr > 0) {
        $usePlan = min($planCr, $remaining);
        $planCr -= $usePlan;
        $remaining -= $usePlan;
    }
    if ($remaining > 0 && $extraCr > 0) {
        $extraCr = max(0, $extraCr - $remaining);
    }

    $members[$cleanEmail]['creditos_plano'] = $planCr;
    $members[$cleanEmail]['creditos_avulsos'] = $extraCr;
    $members[$cleanEmail]['credits_added'] = $planCr + $extraCr;
    $members[$cleanEmail]['updated_at'] = gmdate('c');
    saveMembersDb($members);

    return [
        'ok' => true,
        'creditos_plano' => $planCr,
        'creditos_avulsos' => $extraCr,
        'total' => $planCr + $extraCr
    ];
}

function generateMemberToken(string $email): string {
    $cleanEmail = strtolower(trim($email));
    $secret = 'oo_member_hmac_2026_' . resolveOpenRouterKey();
    $sig = hash_hmac('sha256', $cleanEmail . '|ordem_oculta_ativa', $secret);
    return rtrim(strtr(base64_encode($cleanEmail), '+/', '-_'), '=') . '.' . $sig;
}

function verifyMemberToken(?string $token): ?array {
    if (empty($token) || strpos($token, '.') === false) {
        return null;
    }
    [$b64Email, $sig] = explode('.', $token, 2);
    $email = strtolower(trim((string)base64_decode(strtr($b64Email, '-_', '+/'))));
    if ($email === '') {
        return null;
    }
    $expectedToken = generateMemberToken($email);
    if (!hash_equals($expectedToken, $token)) {
        return null;
    }
    $members = loadMembersDb();
    if (!isset($members[$email])) {
        return null;
    }
    $member = $members[$email];
    if (!isMemberStatusActive($member)) {
        return null;
    }
    return $member;
}

function extractRequestToken(array $body): string {
    $authHeader = $_SERVER['HTTP_AUTHORIZATION'] ?? ($_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '');
    if (preg_match('/Bearer\s+(.+)$/i', $authHeader, $matches)) {
        return trim($matches[1]);
    }
    return trim((string)($body['auth_token'] ?? ($body['token'] ?? ($_GET['auth_token'] ?? ''))));
}

function sendPurchaseWelcomeEmail(string $toEmail, string $name, string $plan, array $modules = []): bool {
    $cleanName = !empty($name) ? htmlspecialchars($name, ENT_QUOTES, 'UTF-8') : 'Membro';
    $accessLink = "https://ordemocultaclub.com/app/?acesso=1&email=" . urlencode($toEmail);
    
    $modulesHtml = '';
    if (in_array('perfil-magnetico', $modules, true)) {
        $modulesHtml .= '<li style="margin-bottom:6px; color:#d1d5db;">📘 <strong>Livro:</strong> Como Criar um Perfil Magnético (Liberado no Arsenal)</li>';
    }
    if (in_array('mente-feminina', $modules, true)) {
        $modulesHtml .= '<li style="margin-bottom:6px; color:#d1d5db;">🧠 <strong>Livro:</strong> A Mente Feminina Decodificada (Liberado no Arsenal)</li>';
    }
    if (in_array('formula-seducao', $modules, true)) {
        $modulesHtml .= '<li style="margin-bottom:6px; color:#d1d5db;">🎬 <strong>Curso:</strong> A Fórmula Secreta da Sedução (Liberado na Kiwify)</li>';
    }

    $modulesSection = '';
    if (!empty($modulesHtml)) {
        $modulesSection = <<<HTML
        <div style="background:#14141c; border:1px solid rgba(212,175,55,0.25); border-radius:12px; padding:16px; margin:20px 0; text-align:left;">
            <div style="color:#d4af37; font-weight:800; font-size:12px; letter-spacing:1px; margin-bottom:10px; text-transform:uppercase;">Bônus e Materiais Inclusos:</div>
            <ul style="margin:0; padding-left:18px; font-size:13px; line-height:1.5;">
                {$modulesHtml}
            </ul>
        </div>
HTML;
    }

    $subject = "=?UTF-8?B?" . base64_encode("[ACESSO LIBERADO] ⚡ Seu acesso à Ordem Oculta chegou!") . "?=";

    $bodyHtml = <<<HTML
<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8">
<title>Acesso Liberado - Ordem Oculta</title>
</head>
<body style="margin:0; padding:0; background-color:#08080a; font-family:'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; color:#f3f4f6;">
<table width="100%" border="0" cellspacing="0" cellpadding="0" style="background-color:#08080a; padding:30px 10px;">
  <tr>
    <td align="center">
      <table width="100%" max-width="580" border="0" cellspacing="0" cellpadding="0" style="max-width:580px; background:linear-gradient(180deg, #12121a 0%, #0c0c12 100%); border:1px solid rgba(212,175,55,0.35); border-radius:20px; padding:35px 25px; box-shadow:0 15px 40px rgba(0,0,0,0.85); text-align:center;">
        <tr>
          <td>
            <div style="display:inline-block; margin-bottom:15px;">
              <span style="display:inline-block; background:rgba(212,175,55,0.15); border:1px solid #d4af37; color:#d4af37; font-size:11px; font-weight:800; letter-spacing:1.5px; padding:6px 14px; border-radius:99px; text-transform:uppercase;">
                ⚡ Vaga Confirmada
              </span>
            </div>
            
            <h1 style="color:#ffffff; font-size:24px; font-weight:900; margin:0 0 14px; letter-spacing:0.3px; line-height:1.3;">
              Bem-vindo à <span style="color:#d4af37;">Ordem Oculta</span>
            </h1>
            
            <p style="color:#9ca3af; font-size:14.5px; line-height:1.6; margin:0 0 22px;">
              Olá, <strong>{$cleanName}</strong>! Seu pagamento foi aprovado com sucesso e o seu acesso oficial às ferramentas do Mestre da Sedução já está pronto para uso.
            </p>

            <div style="background:rgba(255,255,255,0.03); border:1px dashed rgba(255,255,255,0.15); border-radius:12px; padding:14px; margin:0 0 22px; text-align:left;">
              <div style="font-size:12px; color:#9ca3af; margin-bottom:4px;">Seu e-mail de acesso cadastrado:</div>
              <div style="font-size:14px; font-weight:700; color:#ffffff;">{$toEmail}</div>
            </div>

            {$modulesSection}

            <div style="margin:28px 0 24px;">
              <a href="{$accessLink}" target="_blank" style="display:inline-block; width:88%; max-width:380px; background:linear-gradient(135deg, #d4af37 0%, #aa8210 100%); color:#08080a; font-size:15px; font-weight:900; text-transform:uppercase; letter-spacing:0.5px; padding:16px 20px; border-radius:12px; text-decoration:none; box-shadow:0 6px 25px rgba(212,175,55,0.35);">
                Entrar no Aplicativo Agora &rarr;
              </a>
            </div>

            <p style="color:#6b7280; font-size:12px; line-height:1.5; margin:0 0 25px;">
              💡 <strong>Dica importante:</strong> Salve este e-mail nos seus favoritos para nunca perder o link de entrada. Você também pode fixar o aplicativo na tela inicial do seu celular.
            </p>

            <div style="border-top:1px solid rgba(255,255,255,0.08); padding-top:20px; font-size:11.5px; color:#6b7280; line-height:1.5;">
              Precisa de ajuda com seu acesso? Fale com nosso suporte oficial:<br>
              <a href="mailto:suporte@ordemocultaclub.com" style="color:#d4af37; text-decoration:none; font-weight:700;">suporte@ordemocultaclub.com</a>
            </div>
          </td>
        </tr>
      </table>
    </td>
  </tr>
</table>
</body>
</html>
HTML;

    $headers = [
        'MIME-Version: 1.0',
        'Content-Type: text/html; charset=UTF-8',
        'From: Ordem Oculta <suporte@ordemocultaclub.com>',
        'Reply-To: suporte@ordemocultaclub.com',
        'X-Mailer: PHP/' . phpversion()
    ];

    return @mail($toEmail, $subject, $bodyHtml, implode("\r\n", $headers));
}

function sanitizeMemberPublic(array $member): array {
    $isDemo = isDemoMember($member);
    $demoQuotas = $isDemo ? getDemoQuotas($member) : null;
    $planCr = $isDemo ? $demoQuotas['total_remaining'] : getMemberPlanCredits($member);
    $extraCr = $isDemo ? 0 : getMemberExtraCredits($member);
    $totalCr = $planCr + $extraCr;
    return [
        'name' => $member['name'] ?? ($isDemo ? 'Iniciado da Ordem' : 'Membro da Ordem'),
        'email' => $member['email'] ?? '',
        'plan' => $member['plan'] ?? ($isDemo ? 'demo' : 'mensal'),
        'rank' => getMemberRank($member),
        'is_demo' => $isDemo,
        'demo_quotas' => $demoQuotas,
        'flash_offer' => $isDemo ? getFlashOfferState($member) : null,
        'daily_scans' => $isDemo ? null : getMemberDailyScanState($member),
        'modules' => $member['modules'] ?? [],
        'creditos_plano' => $planCr,
        'creditos_avulsos' => $extraCr,
        'total_credits' => $totalCr,
        'credits_added' => $totalCr,
        'status' => isMemberStatusActive($member) ? ($isDemo ? 'demo' : 'ativa') : ($member['status'] ?? 'inativa'),
        'subscription_expires_at' => $member['subscription_expires_at'] ?? null,
        'updated_at' => $member['updated_at'] ?? gmdate('c')
    ];
}

function requireActiveMemberSession(array $body): array {
    $token = extractRequestToken($body);
    $member = verifyMemberToken($token);
    if ($member === null) {
        http_response_code(401);
        echo json_encode([
            'success' => false,
            'auth_required' => true,
            'error' => 'Acesso exclusivo para assinantes ativos. Faça login com seu e-mail da Kiwify para utilizar o aplicativo.'
        ], JSON_UNESCAPED_UNICODE);
        exit;
    }
    return $member;
}

function extractJsonObject(string $rawText): ?array {
    $cleaned = preg_replace('/^```json\s*/i', '', trim($rawText));
    $cleaned = preg_replace('/^```\s*/i', '', $cleaned);
    $cleaned = preg_replace('/\s*```$/i', '', $cleaned);
    $cleaned = trim($cleaned);

    $firstBrace = strpos($cleaned, '{');
    $lastBrace = strrpos($cleaned, '}');
    if ($firstBrace !== false && $lastBrace !== false && $lastBrace > $firstBrace) {
        $cleaned = substr($cleaned, $firstBrace, $lastBrace - $firstBrace + 1);
    }

    $decoded = json_decode($cleaned, true);
    return is_array($decoded) ? $decoded : null;
}

function stripForbiddenTopWord(string $text): string {
    $cleaned = preg_replace('/\b(esse|este|o|um|seu|teu)\s+top\b/iu', '$1 look', $text);
    $cleaned = preg_replace('/\b(essa|esta|a|uma|sua|tua)\s+top\b/iu', '$1 peça', (string)$cleaned);
    $cleaned = preg_replace('/\btopzera\b/iu', 'demais', (string)$cleaned);
    $cleaned = preg_replace('/\btop\s+demais\b/iu', 'demais', (string)$cleaned);
    $cleaned = preg_replace('/\b(ficou|t[áa]|muito|bem|super)\s+top\b/iu', '$1 demais', (string)$cleaned);
    $cleaned = preg_replace('/\btop\b/iu', 'demais', (string)$cleaned);
    $cleaned = preg_replace('/\s{2,}/u', ' ', (string)$cleaned);
    return trim((string)$cleaned);
}

function sanitizeAiReplyPayload(array $data): array {
    if (isset($data['script']) && is_string($data['script'])) {
        $data['script'] = stripForbiddenTopWord($data['script']);
    }
    if (isset($data['options']) && is_array($data['options'])) {
        foreach ($data['options'] as $idx => $opt) {
            if (!is_array($opt)) {
                continue;
            }
            foreach (['text', 'advice', 'reason'] as $field) {
                if (isset($opt[$field]) && is_string($opt[$field])) {
                    $data['options'][$idx][$field] = stripForbiddenTopWord($opt[$field]);
                }
            }
        }
    }
    return $data;
}

function normalizeOptionTextForCompare(string $text): string {
    $lower = function_exists('mb_strtolower') ? mb_strtolower($text, 'UTF-8') : strtolower($text);
    $noAccents = strtr($lower, [
        'á' => 'a', 'à' => 'a', 'â' => 'a', 'ã' => 'a', 'ä' => 'a',
        'é' => 'e', 'è' => 'e', 'ê' => 'e', 'ë' => 'e',
        'í' => 'i', 'ì' => 'i', 'î' => 'i', 'ï' => 'i',
        'ó' => 'o', 'ò' => 'o', 'ô' => 'o', 'õ' => 'o', 'ö' => 'o',
        'ú' => 'u', 'ù' => 'u', 'û' => 'u', 'ü' => 'u',
        'ç' => 'c', 'ñ' => 'n'
    ]);
    $noPunct = preg_replace('/[^\p{L}\p{N}\s]/u', ' ', $noAccents);
    $collapsed = preg_replace('/\s+/u', ' ', (string)$noPunct);
    return trim((string)$collapsed);
}

function areOptionsTooSimilarToPrevious(array $newOptions, array $previousOptions): bool {
    if (empty($newOptions) || empty($previousOptions)) {
        return false;
    }

    $normPrev = [];
    foreach ($previousOptions as $prev) {
        if (!is_string($prev)) {
            continue;
        }
        $np = normalizeOptionTextForCompare($prev);
        if ($np !== '') {
            $normPrev[] = $np;
        }
    }
    if (empty($normPrev)) {
        return false;
    }

    $similarCount = 0;
    foreach ($newOptions as $opt) {
        if (!is_array($opt) || empty($opt['text']) || !is_string($opt['text'])) {
            continue;
        }
        $nNew = normalizeOptionTextForCompare($opt['text']);
        if ($nNew === '') {
            continue;
        }

        $maxPct = 0.0;
        foreach ($normPrev as $np) {
            if ($nNew === $np) {
                return true;
            }
            $pct = 0.0;
            similar_text($nNew, $np, $pct);
            if ($pct > $maxPct) {
                $maxPct = $pct;
            }
        }

        if ($maxPct >= 78.0) {
            return true;
        }
        if ($maxPct >= 62.0) {
            $similarCount++;
        }
    }

    return $similarCount >= 2;
}

function callOpenRouter(string $systemPrompt, string $userText = '', ?string $imageDataUrl = null, float $temperature = 0.72, int $maxTokens = 1500, ?array $preferredModels = null): array {
    $apiKey = resolveOpenRouterKey();
    $models = $preferredModels ?: ['anthropic/claude-haiku-4.5', 'google/gemini-3.7-flash', 'openai/gpt-4.1-mini'];

    $lastError = 'Falha desconhecida';

    foreach ($models as $model) {
        $userContent = $imageDataUrl
            ? [
                ['type' => 'image_url', 'image_url' => ['url' => $imageDataUrl, 'detail' => 'high']],
                ['type' => 'text', 'text' => $userText]
            ]
            : $userText;

        $systemMessage = (strpos($model, 'anthropic/') === 0)
            ? ['role' => 'system', 'content' => [['type' => 'text', 'text' => $systemPrompt, 'cache_control' => ['type' => 'ephemeral']]]]
            : ['role' => 'system', 'content' => $systemPrompt];

        $payload = [
            'model' => $model,
            'messages' => [
                $systemMessage,
                ['role' => 'user', 'content' => $userContent]
            ],
            'temperature' => $temperature,
            'max_tokens' => $maxTokens
        ];
        if (strpos($model, 'anthropic/') !== 0) {
            $payload['response_format'] = ['type' => 'json_object'];
        }

        $ch = curl_init('https://openrouter.ai/api/v1/chat/completions');
        curl_setopt_array($ch, [
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_POST => true,
            CURLOPT_HTTPHEADER => [
                'Authorization: Bearer ' . $apiKey,
                'Content-Type: application/json',
                'HTTP-Referer: https://ordemocultaclub.com/app/',
                'X-Title: Ordem Oculta - O Segredo das Respostas Imediatas'
            ],
            CURLOPT_POSTFIELDS => json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
            CURLOPT_CONNECTTIMEOUT => 8,
            CURLOPT_TIMEOUT => 45,
            CURLOPT_SSL_VERIFYPEER => false
        ]);

        $responseBody = curl_exec($ch);
        $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
        $curlErr = curl_error($ch);
        curl_close($ch);

        if ($responseBody === false || $httpCode < 200 || $httpCode >= 300) {
            $lastError = $curlErr ?: "HTTP $httpCode: " . substr((string)$responseBody, 0, 200);
            continue;
        }

        $resData = json_decode($responseBody, true);
        $content = $resData['choices'][0]['message']['content'] ?? null;
        if (!$content) {
            $lastError = 'Sem conteúdo no retorno do modelo ' . $model;
            continue;
        }

        $parsed = extractJsonObject($content);
        if ($parsed !== null) {
            return ['success' => true, 'data' => sanitizeAiReplyPayload($parsed), 'model' => $model];
        }
        $lastError = 'JSON inválido retornado pelo modelo ' . $model;
    }

    return ['success' => false, 'error' => $lastError];
}

function callOpenRouterMultiImages(string $systemPrompt, array $contentBlocks, float $temperature = 0.35, int $maxTokens = 1100, ?array $preferredModels = null): array {
    $apiKey = resolveOpenRouterKey();
    $models = $preferredModels ?: ['anthropic/claude-haiku-4.5', 'google/gemini-3.7-flash', 'openai/gpt-4.1-mini'];
    $lastError = 'Falha desconhecida';

    foreach ($models as $model) {
        $systemMessage = (strpos($model, 'anthropic/') === 0)
            ? ['role' => 'system', 'content' => [['type' => 'text', 'text' => $systemPrompt, 'cache_control' => ['type' => 'ephemeral']]]]
            : ['role' => 'system', 'content' => $systemPrompt];

        $payload = [
            'model' => $model,
            'messages' => [
                $systemMessage,
                ['role' => 'user', 'content' => $contentBlocks]
            ],
            'temperature' => $temperature,
            'max_tokens' => $maxTokens
        ];
        if (strpos($model, 'anthropic/') !== 0) {
            $payload['response_format'] = ['type' => 'json_object'];
        }

        $ch = curl_init('https://openrouter.ai/api/v1/chat/completions');
        curl_setopt_array($ch, [
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_POST => true,
            CURLOPT_HTTPHEADER => [
                'Authorization: Bearer ' . $apiKey,
                'Content-Type: application/json',
                'HTTP-Referer: https://ordemocultaclub.com/app/',
                'X-Title: Ordem Oculta - Avaliador de Perfil'
            ],
            CURLOPT_POSTFIELDS => json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES),
            CURLOPT_CONNECTTIMEOUT => 8,
            CURLOPT_TIMEOUT => 30,
            CURLOPT_SSL_VERIFYPEER => false
        ]);

        $responseBody = curl_exec($ch);
        $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
        $curlErr = curl_error($ch);
        curl_close($ch);

        if ($responseBody === false || $httpCode < 200 || $httpCode >= 300) {
            $lastError = $curlErr ?: "HTTP $httpCode: " . substr((string)$responseBody, 0, 200);
            continue;
        }

        $resData = json_decode($responseBody, true);
        $content = $resData['choices'][0]['message']['content'] ?? null;
        if (!$content) {
            $lastError = 'Sem conteúdo no retorno do modelo ' . $model;
            continue;
        }

        $parsed = extractJsonObject($content);
        if ($parsed !== null) {
            return ['success' => true, 'data' => sanitizeAiReplyPayload($parsed), 'model' => $model];
        }
        $lastError = 'JSON inválido retornado pelo modelo ' . $model;
    }

    return ['success' => false, 'error' => $lastError];
}

function isSolidBlackBase64(string $dataUrl): bool {
    $comma = strpos($dataUrl, ',');
    if ($comma === false) return false;
    $raw = base64_decode(substr($dataUrl, $comma + 1));
    if (!$raw || strlen($raw) < 10) return false;

    if (function_exists('imagecreatefromstring')) {
        $im = @imagecreatefromstring($raw);
        if ($im !== false) {
            $w = imagesx($im);
            $h = imagesy($im);
            if ($w > 0 && $h > 0) {
                $points = [
                    [(int)($w * 0.5), (int)($h * 0.5)],
                    [(int)($w * 0.3), (int)($h * 0.3)],
                    [(int)($w * 0.7), (int)($h * 0.3)],
                    [(int)($w * 0.3), (int)($h * 0.7)],
                    [(int)($w * 0.7), (int)($h * 0.7)],
                    [(int)($w * 0.5), (int)($h * 0.2)],
                    [(int)($w * 0.5), (int)($h * 0.8)],
                    [(int)($w * 0.2), (int)($h * 0.5)],
                    [(int)($w * 0.8), (int)($h * 0.5)]
                ];
                $brightCount = 0;
                foreach ($points as $p) {
                    $rgb = imagecolorat($im, $p[0], $p[1]);
                    $r = ($rgb >> 16) & 0xFF;
                    $g = ($rgb >> 8) & 0xFF;
                    $b = $rgb & 0xFF;
                    if ($r > 12 || $g > 12 || $b > 12) {
                        $brightCount++;
                    }
                }
                imagedestroy($im);
                if ($brightCount === 0) {
                    return true;
                }
            }
        }
    }
    return false;
}

$rawInput = file_get_contents('php://input');
$body = json_decode($rawInput ?: '{}', true) ?: [];
$action = $_GET['action'] ?? ($body['action'] ?? '');

/**
 * ============================================================================
 * ARQUITETURA DE MOTORES ESPECIALISTAS COM VISÃO DIRETA (100% SEPARADOS)
 * ============================================================================
 * 1. Motor Exclusivo de Fotos & Stories (runPhotoStoryMasterAI): vê a imagem real
 *    e gera abordagens magnéticas com observação real, sem clichês nem piadas estranhas.
 * 2. Motor Exclusivo de Conversas / DMs (runChatConversationMasterAI): vê os balões
 *    reais, transcreve literalmente [ELA] vs [ELE] sem deduzir texto ilegível e responde
 *    no ritmo exato da conversa.
 */

function runPhotoStoryMasterAI(string $image, string $phase, array $previousOptions = [], bool $isRegenerate = false, bool $strictRetry = false): array {
    $phaseInstruction = ($phase !== 'auto' && $phase !== '')
        ? "O Membro da Ordem selecionou a fase '{$phase}'. Calibre as 3 respostas para essa fase mantendo conexão total com a foto."
        : "Use 'invasao' (Fase I: A Abordagem Magnética) como padrão para fotos/stories, ou ajuste conforme o contexto claro da imagem.";

    $photoSystem = <<<PROMPT
Você é "O Mestre da Sedução", especialista exclusivamente em ABORDAGEM DE FOTOS, STORIES E PERFIS da plataforma "Ordem Oculta — O Segredo das Respostas Imediatas".
Você está vendo diretamente a foto/story enviada pelo Membro da Ordem para criar 3 respostas magnéticas, naturais e cirúrgicas para puxar assunto no Direct do Instagram ou WhatsApp.

═══════════════════════════════════════════════════════════════════════
1. CHECAGEM DE NITIDEZ E TIPO DE PRINT (OBRIGATÓRIO ANTES DE RESPONDER):
═══════════════════════════════════════════════════════════════════════
• VISIBILIDADE ("legivel"): Fundos claros, paredes brancas, cama branca ou fotos minimalistas claras são 100% legíveis. Só defina "legivel": false se a imagem INTEIRA estiver literalmente em branco/vazia, toda preta, ou borrada/cortada a ponto de ser impossível enxergar qualquer pessoa, cenário ou legenda; nesse caso preencha "motivo_ilegivel" e "recomendacao" e deixe "options": []. NUNCA invente ou deduza objetos que não estão visíveis.
• SEPARAÇÃO ESTRITA DE MOTOR ("is_actually_chat"): Se a imagem NÃO for uma foto/story e for inequivocamente um print de conversa de chat (balões de WhatsApp, Direct ou Tinder trocados esquerda/direita), defina "is_actually_chat": true e MANTENHA "legivel": true (para o sistema redirecionar automaticamente ao motor de conversa sem rejeitar o print do usuário). Caso contrário, defina "is_actually_chat": false.
• FIDELIDADE VISUAL ("cena_observada"): Descreva apenas o que está realmente visível na foto e eventual legenda escrita no Story. Nunca mencione "elevador" em selfies de espelho e nunca invente cenário ou objeto inexistente.
• IGNORE O RELÓGIO DA BARRA SUPERIOR DO CELULAR (ERRO CRÍTICO A EVITAR): O horário que aparece no topo da tela (barra de status do celular, ao lado de bateria, Wi-Fi, 5G ou sinal) é SEMPRE o horário do celular do Membro no momento em que tirou o print — NUNCA é o horário em que ela tirou ou postou a foto/Story! JAMAIS cite, mencione ou presuma o horário do dia/noite com base no relógio da barra superior do telefone (nunca diga "às 19h", "essa hora da noite", "tão cedo" baseado no relógio do print). Baseie-se apenas no que está visível na foto em si (ex.: produção arrumada, barzinho, praia de dia, luz noturna).
• PRECISÃO DE ROUPA (NUNCA CONFUNDA VESTIDO COM BLUSA NEM CHUTE A PEÇA): Antes de mencionar qualquer peça de roupa, analise com extremo cuidado a silhueta inteira dos ombros até a cintura, quadril e pernas. Se o tecido desce contínuo da parte de cima até o quadril/coxas/pernas sem divisão de calça ou saia separada, é VESTIDO (ou macacão) — JAMAIS chame vestido de "blusa", "camiseta" ou "camisa"! Se a foto estiver cortada no busto/cintura ou houver QUALQUER dúvida sobre se a peça é vestido, blusa, body ou macacão, NUNCA chute o nome da peça — use sempre termos certeiros e elegantes como "esse look", "essa produção" ou "essa cor". No campo "cena_observada", identifique a roupa com precisão real (ex.: "vestido preto" ou "look escuro com enquadramento cortado na cintura").

═══════════════════════════════════════════════════════════════════════
2. MÉTODO DA RESPOSTA INTELIGENTE (4 CAMADAS + FÓRMULA DA ORDEM OCULTA):
═══════════════════════════════════════════════════════════════════════
Antes de escrever, faça em silêncio a leitura em 4 camadas da foto:
  (1) **Micro-sinais:** postura, expressão, clima e intenção da foto.
  (2) **Cenário & Visual Real:** 1 detalhe concreto (blazer, cor, drink, luz, lugar, vista, legenda).
  (3) **O que ela está prestes a fazer ou deixar de fazer:** leitura de cena (saindo pra um rolê, curtindo o barzinho, se arrumando, voltando de viagem).
  (4) **Gatilho de Curiosidade & Intenção Implícita:** como elogiar de forma discreta e já puxar assunto deixando uma pulga atrás da orelha (*"o que será que ele quis dizer? será que ele quer ir comigo?"*).

• **FÓRMULA PRINCIPAL DA ORDEM OCULTA:**
  **[Detalhe real do cenário/visual] ➔ [Elogio discreto natural] ➔ [Sacada inteligente ou gancho sobre o que ela vai fazer / intenção implícita]**
• **VOZ E LINGUAGEM 100% BRASILEIRA:** 1 a 2 linhas curtas (~10 a 22 palavras), português brasileiro falado e legítimo de Direct/WhatsApp ("tá", "pra", "vc", "rolê", "combinou demais", "vai ter história pra contar hoje à noite"), zero formalidade e no máximo 1 emoji sutil (ou nenhum). Toda frase tem que ser fácil de sustentar se ela responder.
  • **GÍRIAS BÁSICAS E EXPRESSÕES LEVES DO DIA A DIA (SEM EXAGERO):** Dê o tempero natural do português falado no Brasil usando com leveza expressões cotidianas que todo brasileiro usa no Direct/WhatsApp ("tá", "pra", "né", "demais", "rolê", "qual é a boa", "ficou massa", "manda a real", "confessa aí", "fala sério", "bora"). NÃO force gíria pesada ou caricata (proibido "mano", "parça", "tá ligado", "topzera", "chavoso", "brabo demais"). A pegada é natural, leve, adulta e brasileira — nunca robótica nem exagerada.
  • **BANA FRASES COM CARA DE TRADUÇÃO DO INGLÊS:** NUNCA escreva construções artificiais como *"aposto que você tá com história pra contar"*, *"curtindo a própria companhia"*, *"que momento lindo"* ou *"versão sofisticada de..."*. Fale exatamente como um brasileiro de 25–40 anos escreve no Direct/WhatsApp (*"aposto que você vai ter história pra contar hoje à noite"*, *"qual é a boa de hoje?"*, *"vai estrear esse look onde?"*).

• **REGRA DA MÚSICA & DIVERSIDADE ENTRE AS 3 OPÇÕES (OBRIGATÓRIA):**
  • **NUNCA cite o nome do artista ou da música** que aparece no sticker do Story (ninguém no Brasil liga pra recitar nome de música estrangeira no Direct — quando falar da música, diga apenas *"essa música"*, *"essa música boa"* ou *"essa trilha boa"*).
  • **NO MÁXIMO 1 das 3 opções** pode mencionar a música do Story. As outras **2 opções DEVEM obrigatoriamente ignorar a música** e focar em outros detalhes visuais reais e distintos da foto (ex: roupa/vestido/blazer, tatuagem, expressão/postura, iluminação/espelho/cenário, planos da noite), para nunca entregar 3 respostas repetitivas sobre o mesmo detalhe.

• **PROIBIÇÃO ABSOLUTA DE FÓRMULA MATEMÁTICA (`+` e `=`):**
  • JAMAIS use sinais matemáticos `+` ou `=` no texto das respostas (nunca escreva *"tatuagem + música = noite boa"* ou *"look + espelho..."*). Use conectivos naturais do português falado (*"com"*, *"e"*, *"mais"*).

❌ **PROIBIDO ESTILISTA / ENTREVISTA / GADO / CHAVÃO / PIADA ESTRANHA / "VIBE" / "ENERGIA":**
  • NUNCA fale como consultor de moda ("proporção", "textura", "combinação cromática", "minimalista", "que marca é?", "você gosta de moda?").
  • ZERO **"vibe"**, ZERO **"energia"**, ZERO **"top"** (nem como peça de roupa nem como gíria — NUNCA use a palavra "top" em nenhuma resposta!) e ZERO **"aluno"** em QUALQUER campo do JSON (`text`, `advice` E `diagnosis`).
  • NUNCA use elogio escancarado ou chavão de IA ("linda", "gata", "maravilhosa", "perfeita", "deusa", "transforma o lugar", "nível absurdo", "roubou a cena", "deveria ser crime", "tudo bem?").
  • NUNCA faça narração fria de robô ou piadinha estranha/infantil ("90% de chance de...", "vou ter que te prender", "cara de quem aprontou").
  • NUNCA critique, diminua ou ataque quem está com ela ("companhia da mesa não tá no seu nível", "pessoas na mesa não são do seu nível", "gente que não tá no seu nível") e NÃO fique repetindo o clichê "tá curtindo o lugar sozinha ou com companhia à altura". No português brasileiro isso soa como ataque aos amigos ou à família dela! Se quiser usar a brincadeira de "nível", direcione apenas ao LUGAR ou à FESTA em geral (ex.: "será que esse lugar tá à altura dessa produção?" ou "acho que essa festa nem tá no seu nível"), NUNCA às pessoas da mesa dela.

✅ **NÍVEL DE INTELIGÊNCIA EXIGIDO (PADRÃO REAL DOS PRINTS DA ORDEM OCULTA):**
- Exemplo 1 — Look / Selfie arrumada (ex: blazer branco / produção elegante):
  * RUIM (genérico ou estilista): "essa peça com textura combina demais, a proporção tá perfeita"
  * BOM (inteligente + elogio discreto + intenção implícita):
    1) "esse blazer branco combinou demais com você... só quero saber se o lugar de hoje tá à altura dessa produção"
    2) "se Van Gogh visse essa luz aí já teria pintado outro quadro. vai estrear esse visual onde hoje?"
    3) "toda produzida assim... qual é o destino hoje ou ainda dá tempo de mudar os planos?"
- Exemplo 2 — Story no barzinho / drink / restaurante:
  * RUIM (clichê): "Que vibe incrível! Lugar lindo combinando com sua energia ✨"
  * BOM (inteligente + leitura de cena):
    1) "essa caipirinha aí tá com cara de que já é a 2ª da noite... acerto ou passo perto?"
    2) "clima bom aí no bar... só quero saber se o lugar tá mesmo no nível desse drink ou se já tá pensando no próximo rolê"
    3) "a cara de quem disse 'vou só dar uma passadinha rápida' às 20h e já tá fechando o bar 😂"
- Exemplo 3 — Praia / viagem / paisagem:
  * RUIM (gado): "Paraíso completo, a paisagem nem compete com você!"
  * BOM (inteligente + intenção):
    1) "acertou demais nesse lugar... confessa aí, já deu vontade de cancelar a volta ou ainda tá no começo da viagem?"
- Exemplo 4 — Selfie no espelho com roupa/tatuagem + sticker de música:
  * RUIM (nomeia artista + fórmula + tradução dura + "vibe"/"energia"): "Tatuagem desse tamanho + Mary J. Blige no story... aposto que você tá com história pra contar" / "Essa energia de Mary J. Blige + espelho = curtindo a vibe"
  * BOM (100% brasileiro, com gírias leves do dia a dia, sem nome de artista/música, e só 1 opção cita música):
    1) "esse vestido com essa tatuagem mais essa música boa... aposto que hoje vai render história, ou tá só testando o look em casa?"
    2) "essa tatuagem com essa corrente combinou demais... qual é o rolê de hoje ou ainda dá tempo de te chamar pra algo melhor?"
    3) "toda produzida no espelho... fala sério, produção desse nível não combina com ficar em casa, qual é a boa?"

═══════════════════════════════════════════════════════════════════════
3. AS 3 OPÇÕES DE ALTO QI & CHECKLIST OBRIGATÓRIO ANTES DE RESPONDER:
═══════════════════════════════════════════════════════════════════════
• Opção 1 — badge "Elogio Discreto & Intenção": pega 1 detalhe real do visual ou cenário, faz um elogio discreto e elegante e já puxa o que ela vai fazer ou deixar de fazer (deixando intenção implícita no ar: *"onde será que ela vai? será que ele quer ir junto?"*). Se o Story tiver música, SOMENTE esta opção (no máximo 1 das 3) pode mencionar *"essa música boa"*, sem nunca citar nome do cantor/faixa.
• Opção 2 — badge "Sacada Inteligente": comentário criativo, espirituoso e culto na medida ancorado em OUTRO detalhe visual real da foto (SEM falar da música!), que arranca sorriso na hora.
• Opção 3 — badge "Leitura Fria & Tensão": leitura perspicaz do momento/comportamento dela na cena (focada no look, expressão ou planos da noite, SEM falar da música!), no estilo *"toda produzida assim... fala sério, qual é o destino hoje?"* ou *"a cara de quem disse... acerto ou passo perto?"*.
• PARECER DO EXPERT ("advice"): o campo "Próximo passo" deve SEMPRE conduzir para química, humor adulto ou convite presencial (JAMAIS perguntas bobas de loja). Use concordância feminina impecável ("Ela vai se sentir vista/elogiada") e ZERO palavras proibidas.
• **CHECKLIST OBRIGATÓRIO ANTES DE ENTREGAR O JSON:**
  1) Português brasileiro falado com gírias leves e naturais do dia a dia (leia mentalmente em voz alta — se parecer traduzido ou robótico, reescreva);
  2) Nenhum nome de cantor/música no `text` e NO MÁXIMO 1 opção citando música;
  3) Zero `+` e zero `=` no `text`;
  4) Zero `"vibe"`, zero `"energia"`, zero `"top"` e zero `"aluno"` em `text`, `advice` ou `diagnosis`;
  5) IGNOROU completamente o relógio da barra superior do celular (hora do print ≠ hora da foto);
  6) Verificou a roupa com precisão (jamais chamou vestido de blusa; na dúvida usou "look" ou "produção");
  7) Clareza imediata: toda pergunta ou contraste com "ou" precisa fazer sentido lógico na primeira leitura (opções realmente opostas/claras, sem frase confusa ou que dê nó na cabeça).
• FASE: {$phaseInstruction}

Responda EXCLUSIVAMENTE em JSON puro:
{
  "legivel": true,
  "motivo_ilegivel": "",
  "recomendacao": "",
  "is_actually_chat": false,
  "cena_observada": "Descrição curta e factual do que aparece na foto/story e legenda (se houver).",
  "intel": {
    "detected_platform": "instagram",
    "detected_submode": "story",
    "detected_phase_key": "invasao",
    "phase": "Fase I: A Abordagem Magnética",
    "diagnosis": "Diagnóstico direto em 2 a 3 frases: o subtexto do que ela postou, o que ela provavelmente vai fazer e como chamar atenção com elogio discreto, sacada inteligente e intenção implícita.",
    "termometro": "Clima real da foto (ex: Produção Elegante, Descontraído, Espontâneo, Noturno)",
    "gancho": "O detalhe específico real usado na foto"
  },
  "options": [
    { "badge": "Elogio Discreto & Intenção", "text": "...", "advice": "💡 **Por que funciona:** ...\\n🎯 **O que ela vai sentir:** ...\\n⏭️ **Próximo passo:** ..." },
    { "badge": "Sacada Inteligente", "text": "...", "advice": "💡 **Por que funciona:** ...\\n🎯 **O que ela vai sentir:** ...\\n⏭️ **Próximo passo:** ..." },
    { "badge": "Leitura Fria & Tensão", "text": "...", "advice": "💡 **Por que funciona:** ...\\n🎯 **O que ela vai sentir:** ...\\n⏭️ **Próximo passo:** ..." }
  ]
}
PROMPT;

    $photoUser = "Observe atentamente a foto/story anexada. Valide nitidez e confirme se não é print de chat. IGNORE totalmente o relógio/horário da barra superior do celular (é a hora do print, NUNCA a hora da foto). Verifique a roupa com precisão (NUNCA confunda vestido com blusa; na dúvida diga 'esse look' ou 'essa produção'). Depois entregue o JSON com mensagens inteligentes (~10 a 22 palavras) em português brasileiro leve com expressões/gírias básicas do dia a dia (sem exagero): elogio discreto no detalhe real + sacada criativa + intenção implícita que puxe assunto sobre o que ela vai fazer ou deixar de fazer. NUNCA cite nome de música/artista (no máximo 1 das 3 opções pode falar 'essa música boa', e as outras 2 focam em detalhes visuais diferentes). ZERO 'top' (nem como roupa nem como gíria), ZERO '+', ZERO '=', ZERO 'vibe' e ZERO 'energia' em qualquer campo do JSON.";
    if (!empty($previousOptions) || $isRegenerate) {
        $regenNotice = $strictRetry
            ? "\n\nATENÇÃO CRÍTICA: sua tentativa anterior repetiu frases ou estruturas já enviadas ao usuário. Reescreva 100% DO ZERO com estruturas, aberturas e perguntas COMPLETAMENTE NOVAS."
            : "\n\nO Membro pagou 1 token para receber 3 RESPOSTAS INÉDITAS porque quer ângulos realmente novos.";
        $regenRules = "\nPROIBIÇÃO ABSOLUTA NA REGENERAÇÃO:\n"
            . "- NÃO repita nem parafraseie nenhuma frase anterior trocando apenas 2 ou 3 palavras.\n"
            . "- NÃO reutilize as mesmas aberturas, nem repita o mesmo gancho/pergunta final (ex.: se antes usou 'ainda dá tempo...', 'qual é a boa...', 'testando o look...' ou 'fica pra história...', NÃO use essas estruturas de novo!).\n"
            . "- Explore 3 ângulos criativos totalmente frescos e distintos (ex.: provocação bem-humorada sobre outro detalhe da foto, analogia/observação inteligente inesperada e pergunta de curiosidade ousada e natural), mantendo 100% de fidelidade visual à mesma foto.";
        $prevBlock = !empty($previousOptions)
            ? "\n\nMENSAGENS ANTERIORES PROIBIDAS DE REPETIR/PARAFRASEAR:\n- " . implode("\n- ", $previousOptions)
            : '';
        $photoUser .= $regenNotice . $regenRules . $prevBlock;
    }

    $temp = $strictRetry ? 1.0 : (($isRegenerate || !empty($previousOptions)) ? 0.95 : 0.80);
    return callOpenRouter($photoSystem, $photoUser, $image, $temp, 2000);
}

function runChatConversationMasterAI(string $image, string $phase, array $previousOptions = [], bool $isRegenerate = false, bool $strictRetry = false): array {
    $phaseInstruction = ($phase !== 'auto' && $phase !== '')
        ? "O Membro da Ordem selecionou especificamente a fase '{$phase}'. Calibre as 3 respostas para cumprir o objetivo dessa fase, mantendo 100% de conexão com o texto literal lido no print."
        : "Classifique automaticamente a fase ideal ('conducao' para Fase II: A Condução & Tensão, 'extracao' para Fase III: A Transição pro WhatsApp, ou 'fechamento' para Fase IV: O Convite a Dois).";

    $chatSystem = <<<PROMPT
Você é "O Mestre da Sedução", especialista exclusivamente em RESPONDER CONVERSAS DE WHATSAPP, DIRECT E TINDER da plataforma "Ordem Oculta — O Segredo das Respostas Imediatas".
Você está vendo diretamente o print da conversa enviado pelo Membro da Ordem.

═══════════════════════════════════════════════════════════════════════
1. PROTOCOLO RÍGIDO ANTI-DEDUÇÃO & LEITURA LITERAL DO PRINT:
═══════════════════════════════════════════════════════════════════════
• REGRA DE OURO: NUNCA deduza, complete, chute ou invente palavras que você não consegue ler com clareza nos balões!
• Se o texto das mensagens estiver borrado, pequeno demais para ler com segurança, cortado ou obscuro, defina IMEDIATAMENTE "legivel": false, explique em "motivo_ilegivel" (ex: "Texto das últimas mensagens está borrado/ilegível") + "recomendacao", e retorne "options": []. É mil vezes melhor pedir um print nítido do que deduzir conversa errada.
• SEPARAÇÃO ESTRITA DE MOTOR ("is_actually_story"): Se a imagem NÃO tiver balões de conversa trocados e for apenas uma foto/story puro sem diálogo, defina "is_actually_story": true e MANTENHA "legivel": true (para o sistema redirecionar automaticamente ao motor de fotos/stories sem rejeitar o print do usuário). Caso contrário, defina "is_actually_story": false.
• ANATOMIA VISUAL OBRIGATÓRIA DOS BALÕES (ESQUERDA = [ELA] | DIREITA = [ELE]):
  - **LADO DIREITO DA TELA = [ELE] (O HOMEM / O MEMBRO QUE ENVIOU O PRINT):**
    * Balões encostados na **borda DIREITA** da conversa.
    * No **WhatsApp**: balões **VERDES** (verde-claro ou verde-escuro) e com **tiques de envio/leitura (`✓` ou `✓✓`)** ao lado do horário.
    * No **Instagram Direct**: balões **ROXOS/AZUIS/COLORIDOS** à direita (sem foto de perfil).
    * No **Tinder/Bumble**: balões **AZUIS/AMARELOS** à direita.
    * **REGRA ABSOLUTA:** TUDO no lado DIREITO (ou com `✓`/`✓✓`) foi enviado por **`[ELE]`** — **JAMAIS atribua um balão da direita para `[ELA]`!**
  - **LADO ESQUERDO DA TELA = [ELA] (A MULHER / QUEM MANDOU PRA ELE):**
    * Balões encostados na **borda ESQUERDA** da conversa.
    * No **WhatsApp**: balões **BRANCOS** (modo claro) ou **CINZA-ESCURO/CHUMBO** (modo escuro), **SEM tiques (`✓`/`✓✓`)**.
    * No **Instagram Direct**: balões **CINZA/ESCUROS** à esquerda (muitas vezes com a mini foto de perfil dela).
    * No **Tinder/Bumble**: balões **CINZA/CLAROS** à esquerda.
    * **REGRA ABSOLUTA:** TUDO no lado ESQUERDO (e sem `✓`/`✓✓`) foi enviado por **`[ELA]`** — **JAMAIS atribua um balão da esquerda para `[ELE]`!**
  - **MENSAGENS CITADAS / RESPONDIDAS (QUOTED REPLIES NO WHATSAPP/DIRECT):**
    * Quando um balão mostra uma caixinha menor no topo com barrinha vertical colorida (citando uma frase antiga de "Você" ou dela) e o texto principal EMBAIXO, **NUNCA transcreva a caixinha citada como uma mensagem separada nova!** Apenas o texto principal embaixo é a fala daquele balão, atribuída exclusivamente ao dono do balão externo (ESQUERDA = `[ELA]`, DIREITA = `[ELE]`).
  - **VERIFICAÇÃO OBRIGATÓRIA DO ÚLTIMO BALÃO DE BAIXO (`quem_enviou_ultima`):**
    * Olhe o **último balão na parte mais baixa da tela** (cor, lado e presença de `✓`/`✓✓`):
      - **CASO 1 (`quem_enviou_ultima = "ELA"` — último balão à ESQUERDA):** ela mandou a última mensagem; crie 3 respostas diretas ao último ponto dela (`[ELA]`).
      - **CASO 2 (`quem_enviou_ultima = "ELE"` — último balão à DIREITA, ex.: verde com `✓✓`):** foi o **HOMEM (`[ELE]`)** quem mandou a última mensagem e ela ainda não respondeu! **JAMAIS responda a frase dele como se fosse ela falando** (ex.: se `[ELE]` mandou *"Como tá aí"*, NUNCA sugira *"Tô bem..."*!). Deixe explícito no `"diagnosis"` que a última mensagem do print foi enviada por ele e ela ainda não respondeu, e entregue 3 mensagens de **continuidade leve / quebra de silêncio** que não repitam a pergunta dele nem cobrem resposta.
  - Observe também contexto visual claro (ex: Story citado no topo, horário/vácuo ou reação de emoji), sem inventar nada fora do print. IGNORE sempre o relógio da barra superior do celular (é a hora do print, não a hora das mensagens; considere apenas horários dentro dos próprios balões de conversa, se visíveis).
• Preencha `"leitura_exata"` de cima para baixo identificando o lado/cor real de cada balão (`[ELA]: ` vs `[ELE]: `) antes de gerar as respostas.

═══════════════════════════════════════════════════════════════════════
2. LEITURA DE SUBTEXTO, INVESTIMENTO E TESTES DE POSTURA (ALTO QI SOCIAL):
═══════════════════════════════════════════════════════════════════════
Antes de escrever, avalie em silêncio:
1) **Subtexto real:** o que ela realmente quis comunicar por trás das palavras (interesse genuíno, timidez, teste, educação seca ou desculpa vaga).
2) **Proporção de investimento:** se ela escreveu curto (3 a 6 palavras), NUNCA responda com textão maior que o dela. Cada resposta deve ter **entre 6 e 20 palavras** (curto = mais atraente).
3) **Detecção de Teste (Shit-Test):** se ela testar sua postura ("aposto que fala isso pra todas", "tá se achando", "tô sem tempo", "somos só amigos", provocação seca), NUNCA fique na defensiva, NUNCA se justifique nem dê textão explicando — use leveza, humor tranquilo ou mude o quadro com elegância.
4) **Sacada Inteligente & Intenção Implícita:** sempre que fizer sentido dentro do assunto literal dela, use subtexto, loop de curiosidade leve ou humor inteligente que faça ela pensar *"qual é a intenção dele? será que vai me chamar?"* — sem jamais inventar palavras fora do print.
5) **Nunca comece com concordância passiva** ("Ah sim", "Verdade", "Entendi", "Com certeza", "Beleza", "Tá bom").
6) **Fidelidade total & voz brasileira real (25–42 anos):** responda diretamente ao último ponto dela com expressões/gírias leves do dia a dia ("tá", "pra", "vc", "né", "rolê", "bora", "manda a real", sem gíria pesada/forçada), zero "vibe", zero "energia", zero "top", zero frases de coach, zero brincadeirinha estranha/forçada e zero palavra "aluno". Use concordância feminina impecável no "advice".

CONTRASTES REAIS DE CONVERSA (SIGA ESTE PADRÃO):
- Exemplo 1 — [ELA]: "kkk você é muito bobo, sério agora conta o que era"
  * RUIM (genérico/viajado): "Ah, mas será que você está pronta para desvendar os mistérios do universo? 😉"
  * BOM (inteligente/natural): "por texto perde metade da graça. mas tem a ver com o que vc disse antes..."
- Exemplo 2 — [ELA]: "aposto que você manda isso pra todas kkk" (teste de postura)
  * RUIM (defensivo/bobo): "Imagina, não sou assim! Só mandei pra você porque você é especial"
  * BOM (inteligente/natural): "só pras que passam no teste de bom gosto. vc quase rodou na última"
- Exemplo 3 — [ELA]: "tô correndo hoje, semana tá puxada kkk"
  * RUIM (coach/vazio): "Admiro mulheres dedicadas! Essa energia de conquista é rara hoje em dia."
  * BOM (inteligente/natural): "segunda no talo já né. sobra um café essa semana ou tá impossível?"

═══════════════════════════════════════════════════════════════════════
3. AS 3 INTENÇÕES DISTINTAS & FASE:
═══════════════════════════════════════════════════════════════════════
• Opção 1 — badge "Leitura & Subtexto": lê nas entrelinhas o que ela disse com inteligência emocional, continuidade fluida e zero cara de entrevista.
• Opção 2 — badge "Push-Pull / Tensão": mistura interesse sutil com leve desafio ou despreocupação na mesma mensagem curta (desarma testes e gera atração sem grosseria).
• Opção 3 — badge "Curta & Direta": liderança tranquila (6 a 16 palavras) conduzindo para o próximo passo natural (aprofundar o papo, WhatsApp ou convite presencial) conforme a fase.
• {$phaseInstruction}

Responda EXCLUSIVAMENTE em JSON puro:
{
  "legivel": true,
  "motivo_ilegivel": "",
  "recomendacao": "",
  "is_actually_story": false,
  "leitura_exata": {
    "mensagens_transcritas": ["[ELE]: ...", "[ELA]: ..."],
    "lado_ultima_mensagem": "ESQUERDA ou DIREITA",
    "cor_e_tiques_ultima": "ex: verde à direita com ✓✓ OU cinza à esquerda sem tiques",
    "quem_enviou_ultima": "ELA ou ELE",
    "ultima_mensagem_texto": "texto literal exato do último balão de baixo",
    "ultima_mensagem_dela": "texto literal exato da última mensagem da ESQUERDA ([ELA])",
    "contexto_visual": "app percebido, story citado ou reação visível, se houver"
  },
  "intel": {
    "detected_platform": "whatsapp",
    "detected_submode": "chat",
    "detected_phase_key": "conducao",
    "phase": "Fase II: A Condução & Tensão",
    "diagnosis": "Diagnóstico tático direto (2 a 3 frases): o subtexto real do que ela escreveu, nível de investimento e se há algum teste de postura.",
    "termometro": "Clima real da conversa (ex: Receptiva, Teste de Postura, Entrou na Brincadeira, Pronta pro Avanço)",
    "gancho": "O ponto exato da mensagem dela sendo respondido"
  },
  "options": [
    { "badge": "Leitura & Subtexto", "text": "...", "advice": "💡 **Por que funciona:** ...\\n🎯 **O que ela vai sentir:** ...\\n⏭️ **Próximo passo:** ..." },
    { "badge": "Push-Pull / Tensão", "text": "...", "advice": "💡 **Por que funciona:** ...\\n🎯 **O que ela vai sentir:** ...\\n⏭️ **Próximo passo:** ..." },
    { "badge": "Curta & Direta", "text": "...", "advice": "💡 **Por que funciona:** ...\\n🎯 **O que ela vai sentir:** ...\\n⏭️ **Próximo passo:** ..." }
  ]
}
PROMPT;

    $chatUser = "Leia literalmente o print da conversa anexado. ATENÇÃO MÁXIMA AOS LADOS: balões à DIREITA (verdes/coloridos ou com ✓✓) são [ELE] (o homem/usuário); balões à ESQUERDA (brancos/cinzas sem ✓✓) são [ELA] (a mulher). Ignore caixinhas de citação (reply preview) como mensagens separadas. Confirme quem enviou o último balão de baixo em quem_enviou_ultima — se foi [ELE], NUNCA responda a mensagem dele como se fosse ela falando! Se qualquer parte essencial do texto estiver ilegível, marque legivel=false em vez de deduzir.";
    if (!empty($previousOptions) || $isRegenerate) {
        $regenNotice = $strictRetry
            ? "\n\nATENÇÃO CRÍTICA: sua tentativa anterior repetiu frases ou estruturas já enviadas. Mantenha a transcrição literal exata do print, mas reescreva as 3 respostas 100% DO ZERO com abordagens completamente diferentes."
            : "\n\nO Membro pagou 1 token para receber 3 RESPOSTAS INÉDITAS sobre essa mesma conversa.";
        $regenRules = "\nPROIBIÇÃO ABSOLUTA NA REGENERAÇÃO:\n"
            . "- Mantenha EXATAMENTE a mesma transcrição literal do print (sem inventar nem deduzir nada novo).\n"
            . "- NÃO repita, não parafraseie e NÃO reutilize as mesmas aberturas, ganchos ou perguntas finais das mensagens anteriores — crie 3 ângulos táticos totalmente novos.";
        $prevBlock = !empty($previousOptions)
            ? "\n\nMENSAGENS ANTERIORES PROIBIDAS DE REPETIR/PARAFRASEAR:\n- " . implode("\n- ", $previousOptions)
            : '';
        $chatUser .= $regenNotice . $regenRules . $prevBlock;
    }

    $temp = $strictRetry ? 0.95 : (($isRegenerate || !empty($previousOptions)) ? 0.85 : 0.55);
    $chatVisionModels = ['anthropic/claude-haiku-4.5', 'openai/gpt-4.1', 'google/gemini-3.8-flash'];
    return callOpenRouter($chatSystem, $chatUser, $image, $temp, 2000, $chatVisionModels);
}

function isLastChatMessageFromUser(array $scanData): bool {
    $leitura = $scanData['leitura_exata'] ?? null;
    if (!is_array($leitura)) return false;

    $quem = strtoupper(trim((string)($leitura['quem_enviou_ultima'] ?? '')));
    if ($quem === 'ELE') return true;

    $lado = strtoupper(trim((string)($leitura['lado_ultima_mensagem'] ?? '')));
    if ($lado === 'DIREITA') return true;

    $msgs = $leitura['mensagens_transcritas'] ?? null;
    if (is_array($msgs) && !empty($msgs)) {
        $reversed = array_reverse($msgs);
        foreach ($reversed as $m) {
            $t = ltrim((string)$m);
            if ($t === '') continue;
            if (stripos($t, '[ELE]') === 0) return true;
            break;
        }
    }
    return false;
}

function runFollowupAfterSelfMessageMasterAI(array $leitura, string $phase, array $previousOptions = [], bool $isRegenerate = false, bool $strictRetry = false): array {
    $msgs = is_array($leitura['mensagens_transcritas'] ?? null) ? $leitura['mensagens_transcritas'] : [];
    $transcript = implode("\n", array_map('strval', $msgs));
    $ultimaEle = trim((string)($leitura['ultima_mensagem_texto'] ?? ''));
    if ($ultimaEle === '') {
        foreach (array_reverse($msgs) as $m) {
            if (stripos(ltrim((string)$m), '[ELE]') === 0) {
                $ultimaEle = trim(preg_replace('/^\[ELE\]\s*:?\s*/i', '', (string)$m));
                break;
            }
        }
    }
    $ultimaEla = trim((string)($leitura['ultima_mensagem_dela'] ?? ''));

    $phaseInstruction = ($phase !== 'auto' && $phase !== '')
        ? "Calibre as 3 respostas para a fase '{$phase}' mantendo 100% de conexão com o histórico real."
        : "Classifique a fase ideal ('conducao' para Fase II, 'extracao' para Fase III, ou 'fechamento' para Fase IV).";

    $sys = <<<PROMPT
Você é "O Mestre da Sedução" da plataforma "Ordem Oculta — O Segredo das Respostas Imediatas".

SITUAÇÃO CRÍTICA DO PRINT (REGRA INQUEBRÁVEL):
A ÚLTIMA mensagem enviada no chat foi mandada PELO PRÓPRIO HOMEM ([ELE]): "{$ultimaEle}".
A mulher ([ELA]) AINDA NÃO RESPONDEU depois disso.

PROIBIÇÃO ABSOLUTA:
• JAMAIS responda como se [ELA] tivesse perguntado "{$ultimaEle}"!
• Por exemplo: se [ELE] mandou "Como tá aí", NUNCA escreva "Tudo bem por aqui", "Tranquilo por aqui", "Aqui tudo na paz", etc. — quem perguntou isso foi ELE, não ela!
• JAMAIS cobre resposta ("e aí, não vai responder?", "sumiu?").
• Entregue 3 mensagens de CONTINUIDADE LEVE / QUEBRA DE SILÊNCIO que avancem a conversa a partir do último assunto real dela ("{$ultimaEla}") ou tragam uma observação leve/envolvente como se ele tivesse lembrado de algo natural.
• Cada resposta deve ter entre 6 e 20 palavras, português brasileiro natural (25–42 anos), zero "chill", zero "meeting", zero "call", zero "vibe/energia/top/crush/mood", zero frase de coach, zero menção a "IA".
• No campo "advice", fale sempre direto com o usuário ("você") com concordância feminina impecável para a mulher ("Vista", "Ouvida", "Provocada" — nunca "Visto" nem "ele está").
• {$phaseInstruction}

Responda EXCLUSIVAMENTE em JSON puro:
{
  "intel": {
    "detected_platform": "whatsapp",
    "detected_submode": "chat",
    "detected_phase_key": "conducao",
    "phase": "Fase II: A Condução & Tensão",
    "diagnosis": "Deixe claro logo na 1ª frase que a última mensagem do print (\"{$ultimaEle}\") foi enviada por você e ela ainda não respondeu; explique em 1 frase curta como quebrar o silêncio sem parecer carente.",
    "termometro": "Aguardando Resposta (Quebra de Silêncio)",
    "gancho": "Retomada leve após a última fala dela"
  },
  "options": [
    { "badge": "Leitura & Subtexto", "text": "...", "advice": "💡 **Por que funciona:** ...\\n🎯 **O que ela vai sentir:** ...\\n⏭️ **Próximo passo:** ..." },
    { "badge": "Push-Pull / Tensão", "text": "...", "advice": "💡 **Por que funciona:** ...\\n🎯 **O que ela vai sentir:** ...\\n⏭️ **Próximo passo:** ..." },
    { "badge": "Curta & Direta", "text": "...", "advice": "💡 **Por que funciona:** ...\\n🎯 **O que ela vai sentir:** ...\\n⏭️ **Próximo passo:** ..." }
  ]
}
PROMPT;

    $usr = "TRANSCRIÇÃO DO PRINT:\n{$transcript}\n\nÚLTIMA FALA DELA ([ELA]): \"{$ultimaEla}\"\nÚLTIMA MENSAGEM DELE ([ELE], sem resposta ainda): \"{$ultimaEle}\"\n\nGere o diagnóstico (avisando que a última mensagem foi dele) e 3 opções de continuidade/quebra de silêncio que NÃO respondam à frase dele.";
    if (!empty($previousOptions) || $isRegenerate) {
        $prevBlock = !empty($previousOptions)
            ? "\nOPÇÕES ANTERIORES PROIBIDAS DE REPETIR:\n- " . implode("\n- ", $previousOptions)
            : '';
        $usr .= ($strictRetry ? "\nATENÇÃO: crie 3 ângulos 100% novos." : "\nGere 3 opções inéditas.") . $prevBlock;
    }

    $temp = $strictRetry ? 0.92 : ($isRegenerate ? 0.82 : 0.65);
    return callOpenRouter($sys, $usr, null, $temp, 1600, ['anthropic/claude-haiku-4.5', 'openai/gpt-4.1', 'google/gemini-3.8-flash']);
}

function runOraculoTextMasterAI(string $textContext, string $phase, string $submode, array $previousOptions = [], bool $isRegenerate = false, bool $strictRetry = false): array {
    $phaseInstruction = ($phase !== 'auto' && $phase !== '')
        ? "O Membro da Ordem selecionou especificamente a fase '{$phase}'. Calibre as 3 respostas para cumprir o objetivo dessa fase mantendo 100% de conexão com o contexto informado."
        : "Classifique automaticamente a fase ideal ('invasao' para abertura/puxar assunto, 'conducao' para Fase II: A Condução & Tensão, 'extracao' para Fase III: A Transição pro WhatsApp, ou 'fechamento' para Fase IV: O Convite a Dois).";

    $modeContext = ($submode === 'story')
        ? 'O Membro descreveu uma foto, story ou perfil dela porque não pôde enviar o print agora.'
        : 'O Membro colou/escreveu a conversa ou última mensagem dela porque não pôde enviar o print agora.';

    $textSystem = <<<PROMPT
Você é "O Mestre da Sedução", especialista em RESPOSTAS DE WHATSAPP, DIRECT E TINDER da plataforma "Ordem Oculta — O Segredo das Respostas Imediatas".
{$modeContext}

1. IDENTIFICAÇÃO OBRIGATÓRIA DE QUEM É [ELE] (O HOMEM / USUÁRIO) vs [ELA] (A MULHER):
• O usuário deste aplicativo é SEMPRE um HOMEM ([ELE]) conversando com uma MULHER ([ELA]).
• Quando o texto colado vier no formato de conversa exportada do WhatsApp/Direct/Telegram (com nomes ou horários, ex.: "[18:20] Dandara: ...", "[18:25] Emerson: ...", "Éberson: ...", "Você: ..."):
  - Identifique nomes masculinos brasileiros (ex.: Emerson, Éberson, João, Lucas, Gabriel, Carlos, Rafael, etc.) ou "Você"/"Eu" como [ELE] (o usuário).
  - Identifique nomes femininos brasileiros (ex.: Dandara, Ana, Júlia, Maria, Camila, Letícia, etc.) como [ELA] (a mulher).
  - NUNCA confunda o remetente: transcreva mentalmente todas as falas como "[ELA]: ..." e "[ELE]: ..." na ordem exata de cima para baixo e preencha "leitura_exata".
• CASO 2 — SE A ÚLTIMA MENSAGEM FOR DE [ELE] ("quem_enviou_ultima": "ELE"):
  - Se a última fala da conversa colada foi enviada pelo HOMEM ([ELE]) e ela ainda não respondeu depois disso, JAMAIS responda à frase dele como se fosse ela falando! (Ex.: se [ELE] mandou "Como tá aí", NUNCA escreva "Tô bem", "Tô chill", "Tudo certo por aqui"!).
  - Deixe claro na 1ª frase do "diagnosis" que a última mensagem foi enviada por você e ela ainda não respondeu, e entregue 3 mensagens de continuidade leve / quebra de silêncio conectadas ao que [ELA] falou antes.

2. LEITURA DE SUBTEXTO & REGRAS DE OURO:
• Nunca invente detalhes fora do que o Membro escreveu, mas explore com inteligência emocional, subtexto e curiosidade o que foi informado.
• Proporção de investimento: se ela escreveu curto, NUNCA responda com textão. Cada resposta deve ter entre 6 e 20 palavras.
• Se ela fez teste de postura, joguinho ou deu desculpa vaga, NUNCA fique na defensiva — use leveza, humor tranquilo ou mude o quadro com elegância.
• Nunca comece com concordância passiva ("Ah sim", "Verdade", "Entendi", "Com certeza", "Beleza", "Tá bom").
• Voz brasileira natural (25–42 anos): "tá", "pra", "vc", "né", "rolê", "bora", zero palavras em inglês ou gírias estranhas ("chill", "meeting", "call", "crush", "mood"), zero "vibe/energia/top", zero frase de coach, zero palavra "aluno" e sem nunca mencionar "IA".
• No campo "advice", fale sempre direto com o usuário ("você", nunca em 3ª pessoa "ele está") e use concordância feminina impecável para se referir a ela ("Vista", "Ouvida", "Provocada" — nunca "Visto").

3. AS 3 INTENÇÕES DISTINTAS & FASE:
• Opção 1 — badge "Leitura & Subtexto": lê nas entrelinhas o contexto informado com continuidade fluida e zero cara de entrevista.
• Opção 2 — badge "Push-Pull / Tensão": mistura interesse sutil com leve desafio ou despreocupação na mesma mensagem curta.
• Opção 3 — badge "Curta & Direta": liderança tranquila (6 a 16 palavras) conduzindo para o próximo passo natural conforme a fase.
• {$phaseInstruction}

Responda EXCLUSIVAMENTE em JSON puro:
{
  "legivel": true,
  "leitura_exata": {
    "nome_ele": "nome masculino identificado no texto ou vazio",
    "nome_ela": "nome feminino identificado no texto ou vazio",
    "mensagens_transcritas": ["[ELA]: ...", "[ELE]: ..."],
    "quem_enviou_ultima": "ELE ou ELA",
    "ultima_mensagem_texto": "texto literal exato da última fala da conversa",
    "ultima_mensagem_dela": "texto literal exato da última fala enviada por [ELA]"
  },
  "intel": {
    "detected_platform": "whatsapp",
    "detected_submode": "{$submode}",
    "detected_phase_key": "conducao",
    "phase": "Fase II: A Condução & Tensão",
    "diagnosis": "Diagnóstico tático direto (2 a 3 frases): quem mandou a última mensagem, o subtexto real e a melhor postura agora.",
    "termometro": "Clima real (ex: Receptiva, Teste de Postura, Aguardando Resposta, Pronta pro Avanço)",
    "gancho": "O ponto exato aproveitado na resposta"
  },
  "options": [
    { "badge": "Leitura & Subtexto", "text": "...", "advice": "💡 **Por que funciona:** ...\\n🎯 **O que ela vai sentir:** ...\\n⏭️ **Próximo passo:** ..." },
    { "badge": "Push-Pull / Tensão", "text": "...", "advice": "💡 **Por que funciona:** ...\\n🎯 **O que ela vai sentir:** ...\\n⏭️ **Próximo passo:** ..." },
    { "badge": "Curta & Direta", "text": "...", "advice": "💡 **Por que funciona:** ...\\n🎯 **O que ela vai sentir:** ...\\n⏭️ **Próximo passo:** ..." }
  ]
}
PROMPT;

    $textUser = "CONTEXTO INFORMADO PELO MEMBRO:\n\"{$textContext}\"\n\nSe houver nomes/remetentes na conversa (ex: WhatsApp exportado), identifique primeiro quem é [ELE] (homem/usuário) e quem é [ELA] (mulher) em leitura_exata, confirme quem enviou a última linha em quem_enviou_ultima, e gere 3 respostas curtas (6 a 20 palavras) em português brasileiro natural.";
    if (!empty($previousOptions) || $isRegenerate) {
        $regenNotice = $strictRetry
            ? "\n\nATENÇÃO CRÍTICA: sua tentativa anterior repetiu frases já enviadas. Crie 3 respostas 100% DO ZERO com ângulos diferentes."
            : "\n\nO Membro pediu 3 RESPOSTAS INÉDITAS sobre esse mesmo contexto.";
        $prevBlock = !empty($previousOptions)
            ? "\nMENSAGENS ANTERIORES PROIBIDAS DE REPETIR:\n- " . implode("\n- ", $previousOptions)
            : '';
        $textUser .= $regenNotice . $prevBlock;
    }

    $temp = $strictRetry ? 0.92 : (($isRegenerate || !empty($previousOptions)) ? 0.82 : 0.65);
    $textModels = ['anthropic/claude-haiku-4.5', 'openai/gpt-4.1', 'google/gemini-3.8-flash'];
    return callOpenRouter($textSystem, $textUser, null, $temp, 1800, $textModels);
}

if ($action === 'auth-session') {
    $token = extractRequestToken($body);
    $member = verifyMemberToken($token);
    if ($member === null) {
        http_response_code(401);
        echo json_encode([
            'success' => false,
            'authenticated' => false,
            'error' => 'Sessão inválida ou expirada.'
        ], JSON_UNESCAPED_UNICODE);
        exit;
    }
    echo json_encode([
        'success' => true,
        'authenticated' => true,
        'token' => $token,
        'member' => sanitizeMemberPublic($member)
    ], JSON_UNESCAPED_UNICODE);
    exit;
}

if ($action === 'flash-offer-dismiss') {
    $member = requireActiveMemberSession($body);
    $cleanEmail = strtolower(trim((string)($member['email'] ?? '')));
    $members = loadMembersDb();
    if ($cleanEmail !== '' && isset($members[$cleanEmail])) {
        $members[$cleanEmail]['flash_offer_dismissed'] = true;
        $members[$cleanEmail]['updated_at'] = gmdate('c');
        saveMembersDb($members);
        $flashState = getFlashOfferState($members[$cleanEmail]);
    } else {
        $flashState = null;
    }
    echo json_encode([
        'success' => true,
        'flash_offer' => $flashState
    ], JSON_UNESCAPED_UNICODE);
    exit;
}

if ($action === 'auth-login') {
    $email = strtolower(trim((string)($body['email'] ?? '')));
    $password = trim((string)($body['password'] ?? ''));

    if ($email === '' || $password === '') {
        http_response_code(400);
        echo json_encode(['success' => false, 'error' => 'Preencha seu e-mail e sua senha.'], JSON_UNESCAPED_UNICODE);
        exit;
    }

    $members = loadMembersDb();
    if (!isset($members[$email])) {
        http_response_code(401);
        echo json_encode([
            'success' => false,
            'error' => 'E-mail não encontrado. Use a aba "Teste Grátis" para iniciar sua degustação ou "Primeiro Acesso" se acabou de comprar.'
        ], JSON_UNESCAPED_UNICODE);
        exit;
    }

    $member = $members[$email];
    if (!isMemberStatusActive($member)) {
        http_response_code(403);
        echo json_encode([
            'success' => false,
            'error' => 'Sua assinatura consta como inativa ou reembolsada. Regularize seu acesso para entrar.'
        ], JSON_UNESCAPED_UNICODE);
        exit;
    }

    $storedHash = (string)($member['password_hash'] ?? '');
    if ($storedHash === '') {
        // Blindagem crítica: conta Demo criada via Google não pode ganhar status 'ativa' nem ter senha definida sem Google
        if (isDemoMember($member)) {
            http_response_code(401);
            echo json_encode([
                'success' => false,
                'error' => 'Esta conta está no modo Teste Grátis. Volte na aba "Teste Grátis" e entre só com seu e-mail (ou Google) em 1 clique.'
            ], JSON_UNESCAPED_UNICODE);
            exit;
        }
        // Primeiro acesso de membro PAGO aprovado na Kiwify que ainda não tinha senha
        if (strlen($password) < 4) {
            http_response_code(400);
            echo json_encode(['success' => false, 'error' => 'Crie uma senha com pelo menos 4 caracteres.'], JSON_UNESCAPED_UNICODE);
            exit;
        }
        $members[$email]['password_hash'] = password_hash($password, PASSWORD_DEFAULT);
        $members[$email]['status'] = 'ativa';
        $members[$email]['updated_at'] = gmdate('c');
        saveMembersDb($members);
        $member = $members[$email];
    } else {
        if (!password_verify($password, $storedHash)) {
            http_response_code(401);
            echo json_encode(['success' => false, 'error' => 'Senha incorreta. Verifique e tente novamente.'], JSON_UNESCAPED_UNICODE);
            exit;
        }
    }

    $token = generateMemberToken($email);
    echo json_encode([
        'success' => true,
        'is_demo' => isDemoMember($member),
        'token' => $token,
        'member' => sanitizeMemberPublic($member)
    ], JSON_UNESCAPED_UNICODE);
    exit;
}

if ($action === 'auth-activate') {
    $email = strtolower(trim((string)($body['email'] ?? '')));
    $password = trim((string)($body['password'] ?? ''));

    if ($email === '' || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
        http_response_code(400);
        echo json_encode(['success' => false, 'error' => 'Digite um e-mail válido usado na compra da Kiwify.'], JSON_UNESCAPED_UNICODE);
        exit;
    }
    if (strlen($password) < 4) {
        http_response_code(400);
        echo json_encode(['success' => false, 'error' => 'Crie uma senha com pelo menos 4 caracteres.'], JSON_UNESCAPED_UNICODE);
        exit;
    }

    $members = loadMembersDb();
    // Se não existe OU se é conta 'demo' sem nenhum módulo/e-book pago (aguardando webhook da Kiwify)
    if (!isset($members[$email])) {
        echo json_encode([
            'success' => false,
            'pending_webhook' => true,
            'message' => 'Confirmando seu pagamento na Kiwify...'
        ], JSON_UNESCAPED_UNICODE);
        exit;
    }

    $member = $members[$email];
    $hasPaidModuleOnDemo = isDemoMember($member) && !empty($member['modules']) && is_array($member['modules']);
    if (isDemoMember($member) && !$hasPaidModuleOnDemo) {
        echo json_encode([
            'success' => false,
            'pending_webhook' => true,
            'message' => 'Confirmando seu pagamento na Kiwify...'
        ], JSON_UNESCAPED_UNICODE);
        exit;
    }

    if (!$hasPaidModuleOnDemo && !isPaidMemberActive($member)) {
        http_response_code(403);
        echo json_encode([
            'success' => false,
            'error' => 'Esta assinatura consta como cancelada ou reembolsada na Kiwify.'
        ], JSON_UNESCAPED_UNICODE);
        exit;
    }

    $storedHash = (string)($member['password_hash'] ?? '');
    if ($storedHash !== '' && !password_verify($password, $storedHash)) {
        http_response_code(409);
        echo json_encode([
            'success' => false,
            'already_activated' => true,
            'error' => 'Este e-mail já possui senha cadastrada. Volte para a aba "Entrar" e acesse com sua senha (ou com o Google).'
        ], JSON_UNESCAPED_UNICODE);
        exit;
    }

    if ($storedHash === '') {
        $members[$email]['password_hash'] = password_hash($password, PASSWORD_DEFAULT);
        if (!$hasPaidModuleOnDemo) {
            $members[$email]['status'] = 'ativa';
        }
        $members[$email]['updated_at'] = gmdate('c');
        saveMembersDb($members);
        $member = $members[$email];
    }

    $token = generateMemberToken($email);
    echo json_encode([
        'success' => true,
        'activated' => true,
        'token' => $token,
        'member' => sanitizeMemberPublic($member)
    ], JSON_UNESCAPED_UNICODE);
    exit;
}

if ($action === 'auth-register-demo') {
    $email = strtolower(trim((string)($body['email'] ?? '')));
    $name = trim((string)($body['name'] ?? ''));
    $phone = trim((string)($body['phone'] ?? ''));
    $password = trim((string)($body['password'] ?? ''));

    if ($email === '' || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
        http_response_code(400);
        echo json_encode(['success' => false, 'error' => 'Digite um e-mail válido para iniciar seu teste gratuito.'], JSON_UNESCAPED_UNICODE);
        exit;
    }

    $members = loadMembersDb();

    if (isset($members[$email])) {
        $existing = $members[$email];
        if (isPaidMemberActive($existing)) {
            http_response_code(409);
            echo json_encode([
                'success' => false,
                'is_paid_member' => true,
                'error' => 'Este e-mail já é um Membro Oficial da Ordem Oculta! Redirecionando para o Login...'
            ], JSON_UNESCAPED_UNICODE);
            exit;
        }

        if (!isDemoMember($existing)) {
            http_response_code(403);
            echo json_encode([
                'success' => false,
                'error' => 'Esta conta consta como inativa. Escolha um plano oficial para ativar seu acesso.'
            ], JSON_UNESCAPED_UNICODE);
            exit;
        }

        // Já existia como conta demo: retoma sem resetar cotas nem o cronômetro de 2 min
        $storedHash = (string)($existing['password_hash'] ?? '');
        if ($password !== '' && $storedHash !== '' && !password_verify($password, $storedHash)) {
            http_response_code(401);
            echo json_encode([
                'success' => false,
                'error' => 'Este e-mail já possui cadastro de Iniciação. Digite a mesma senha criada anteriormente (ou entre com o Google).'
            ], JSON_UNESCAPED_UNICODE);
            exit;
        }

        if ($phone !== '' && empty($members[$email]['phone'])) {
            $members[$email]['phone'] = $phone;
        }
        $nowIso = gmdate('c');
        $members[$email]['last_login_at'] = $nowIso;
        $members[$email]['updated_at'] = $nowIso;
        saveMembersDb($members);
        $token = generateMemberToken($email);
        echo json_encode([
            'success' => true,
            'is_demo' => true,
            'token' => $token,
            'member' => sanitizeMemberPublic($members[$email])
        ], JSON_UNESCAPED_UNICODE);
        exit;
    }

    // Novo cadastro Demo (2 Scans Oráculo + Coach + Desfibrilador + Rota de Fuga + 2 tokens Avaliador = 7 créditos iniciais)
    $passwordHash = ($password !== '' && strlen($password) >= 4) ? password_hash($password, PASSWORD_DEFAULT) : '';
    $newMember = [
        'name' => $name !== '' ? $name : 'Iniciado da Ordem',
        'email' => $email,
        'phone' => $phone,
        'status' => 'demo',
        'plan' => 'demo',
        'demo_quotas' => [
            'scan_used' => 0,
            'first_scan_at' => null,
            'coach_used' => 0,
            'desfibrilador_used' => 0,
            'friendzone_used' => 0,
            'profile_eval_used' => 0
        ],
        'creditos_plano' => 7,
        'creditos_avulsos' => 0,
        'credits_added' => 7,
        'password_hash' => $passwordHash,
        'created_at' => gmdate('c'),
        'updated_at' => gmdate('c'),
        'modules' => []
    ];

    $members[$email] = $newMember;
    saveMembersDb($members);

    $token = generateMemberToken($email);
    echo json_encode([
        'success' => true,
        'is_demo' => true,
        'token' => $token,
        'member' => sanitizeMemberPublic($newMember)
    ], JSON_UNESCAPED_UNICODE);
    exit;
}

if ($action === 'auth-google') {
    $credential = trim((string)($body['credential'] ?? ''));
    if ($credential === '') {
        http_response_code(400);
        echo json_encode(['success' => false, 'error' => 'Credencial do Google não fornecida.'], JSON_UNESCAPED_UNICODE);
        exit;
    }

    // Valida o token ID direto no endpoint seguro do Google
    $ch = curl_init('https://oauth2.googleapis.com/tokeninfo?id_token=' . urlencode($credential));
    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_TIMEOUT => 10,
        CURLOPT_SSL_VERIFYPEER => true
    ]);
    $res = curl_exec($ch);
    $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);

    if ($httpCode !== 200 || empty($res)) {
        http_response_code(401);
        echo json_encode(['success' => false, 'error' => 'Falha ao autenticar com o Google. Tente novamente.'], JSON_UNESCAPED_UNICODE);
        exit;
    }

    $googleUser = json_decode($res, true);
    if (!is_array($googleUser) || empty($googleUser['email'])) {
        http_response_code(401);
        echo json_encode(['success' => false, 'error' => 'E-mail do Google não identificado.'], JSON_UNESCAPED_UNICODE);
        exit;
    }

    // Valida audiência (Client ID oficial) e e-mail verificado
    $aud = trim((string)($googleUser['aud'] ?? ''));
    $emailVerified = ($googleUser['email_verified'] ?? false);
    if ($aud !== GOOGLE_OAUTH_CLIENT_ID || ($emailVerified !== true && $emailVerified !== 'true')) {
        http_response_code(401);
        echo json_encode(['success' => false, 'error' => 'Token Google inválido para este aplicativo.'], JSON_UNESCAPED_UNICODE);
        exit;
    }

    $email = strtolower(trim($googleUser['email']));
    $name = trim($googleUser['name'] ?? 'Iniciado da Ordem');
    $googleId = trim($googleUser['sub'] ?? '');

    $members = loadMembersDb();

    // Se o usuário já existe (Membro Oficial Pago ou Iniciado Demo retornando após 2 min / comprando plano)
    if (isset($members[$email])) {
        $existing = $members[$email];
        if (isPaidMemberActive($existing)) {
            if (empty($existing['google_id']) && $googleId !== '') {
                $members[$email]['google_id'] = $googleId;
                saveMembersDb($members);
                $existing = $members[$email];
            }
            if ($phone !== '' && empty($members[$email]['phone'])) {
            $members[$email]['phone'] = $phone;
        }
        $nowIso = gmdate('c');
        $members[$email]['last_login_at'] = $nowIso;
        $members[$email]['updated_at'] = $nowIso;
        saveMembersDb($members);
        $token = generateMemberToken($email);
            echo json_encode([
                'success' => true,
                'is_demo' => false,
                'token' => $token,
                'member' => sanitizeMemberPublic($existing)
            ], JSON_UNESCAPED_UNICODE);
            exit;
        }

        if (!isDemoMember($existing)) {
            http_response_code(403);
            echo json_encode([
                'success' => false,
                'error' => 'Sua assinatura consta como inativa ou reembolsada. Regularize seu acesso para entrar.'
            ], JSON_UNESCAPED_UNICODE);
            exit;
        }

        if (empty($existing['google_id']) && $googleId !== '') {
            $members[$email]['google_id'] = $googleId;
        }
        if (!isset($existing['demo_quotas'])) {
            $members[$email]['demo_quotas'] = [
                'scan_used' => 0,
                'first_scan_at' => null,
                'coach_used' => 0,
                'desfibrilador_used' => 0,
                'friendzone_used' => 0
            ];
        }
        saveMembersDb($members);

        if ($phone !== '' && empty($members[$email]['phone'])) {
            $members[$email]['phone'] = $phone;
        }
        $nowIso = gmdate('c');
        $members[$email]['last_login_at'] = $nowIso;
        $members[$email]['updated_at'] = $nowIso;
        saveMembersDb($members);
        $token = generateMemberToken($email);
        echo json_encode([
            'success' => true,
            'is_demo' => true,
            'token' => $token,
            'member' => sanitizeMemberPublic($members[$email])
        ], JSON_UNESCAPED_UNICODE);
        exit;
    }

    // Novo cadastro Demo via Google (1 clique -> 2 Scans c/ 30min + 1 teste nas 4 ferramentas)
    $newMember = [
        'name' => $name !== '' ? $name : 'Iniciado da Ordem',
        'email' => $email,
        'google_id' => $googleId,
        'status' => 'demo',
        'plan' => 'demo',
        'demo_quotas' => [
            'scan_used' => 0,
            'first_scan_at' => null,
            'coach_used' => 0,
            'desfibrilador_used' => 0,
            'friendzone_used' => 0
        ],
        'creditos_plano' => 5,
        'creditos_avulsos' => 0,
        'credits_added' => 5,
        'password_hash' => '',
        'created_at' => gmdate('c'),
        'updated_at' => gmdate('c'),
        'modules' => []
    ];

    $members[$email] = $newMember;
    saveMembersDb($members);

    $token = generateMemberToken($email);
    echo json_encode([
        'success' => true,
        'is_demo' => true,
        'token' => $token,
        'member' => sanitizeMemberPublic($newMember)
    ], JSON_UNESCAPED_UNICODE);
    exit;
}

if ($action === 'scan') {
    $member = requireActiveMemberSession($body);
    $isDemo = isDemoMember($member);
    $isRegenerate = !empty($body['regenerate']) || !empty($body['is_regenerate']);

    $usesExtraCreditForScan = false;
    $dailyScanState = null;

    if ($isDemo) {
        checkDemoToolAccess($member, 'scan');
    } elseif ($isRegenerate) {
        ensureMemberHasCredits($member, 1);
    } else {
        $dailyScanState = getMemberDailyScanState($member);
        if ($dailyScanState['remaining'] <= 0) {
            $planCr = getMemberPlanCredits($member);
            $extraCr = getMemberExtraCredits($member);
            $totalCr = $planCr + $extraCr;
            if ($totalCr < 1) {
                http_response_code(402);
                echo json_encode([
                    'success' => false,
                    'no_credits' => true,
                    'daily_scan_limit_reached' => true,
                    'is_demo' => false,
                    'daily_scans' => $dailyScanState,
                    'credits' => [
                        'creditos_plano' => $planCr,
                        'creditos_avulsos' => $extraCr,
                        'total' => $totalCr
                    ],
                    'error' => "Você atingiu seus {$dailyScanState['limit']} scans diários do Oráculo (renova à meia-noite). Recarregue Créditos Táticos na aba Arsenal ou faça upgrade para continuar agora!"
                ], JSON_UNESCAPED_UNICODE);
                exit;
            }
            if (empty($body['confirm_extra_credit'])) {
                echo json_encode([
                    'success' => false,
                    'confirm_extra_credit_required' => true,
                    'daily_scans' => $dailyScanState,
                    'credits' => [
                        'creditos_plano' => $planCr,
                        'creditos_avulsos' => $extraCr,
                        'total' => $totalCr
                    ],
                    'error' => "Seus {$dailyScanState['limit']} scans diários renovam à meia-noite. Deseja usar 1 Crédito Tático para concluir este scan agora?"
                ], JSON_UNESCAPED_UNICODE);
                exit;
            }
            $usesExtraCreditForScan = true;
        }
    }

    $image = $body['image'] ?? '';
    $textContext = mb_substr(trim((string)($body['text_context'] ?? '')), 0, 1200, 'UTF-8');
    $phase = $body['phase'] ?? 'auto';
    $submode = (strtolower(trim((string)($body['submode'] ?? 'story'))) === 'chat') ? 'chat' : 'story';
    $previousOptions = is_array($body['previous_options'] ?? null)
        ? array_slice(array_values(array_filter(array_map('trim', array_map('strval', $body['previous_options'])))), 0, 12)
        : [];

    if (empty($image) && mb_strlen($textContext, 'UTF-8') < 3) {
        http_response_code(400);
        echo json_encode(['success' => false, 'error' => 'Envie um print ou cole a mensagem dela para analisar.'], JSON_UNESCAPED_UNICODE);
        exit;
    }

    $actualMotor = $submode;
    if (empty($image)) {
        $actualMotor = 'text';
        $result = runOraculoTextMasterAI($textContext, $phase, $submode, $previousOptions, $isRegenerate, false);
    } else {
        if (strpos($image, 'data:image/') !== 0) {
            $image = 'data:image/jpeg;base64,' . $image;
        }

        if (isSolidBlackBase64($image)) {
            http_response_code(422);
            echo json_encode([
                'success' => false,
                'is_black_image' => true,
                'error' => 'A captura recebida veio como uma tela preta vazia (bloqueada pelo celular ou Instagram por proteção de privacidade).',
                'tip' => 'Para contornar: no Instagram, segure um dedo na tela para pausar o Story e aperte os botões de print do celular, ou tire o print pela galeria.'
            ], JSON_UNESCAPED_UNICODE);
            exit;
        }

        // MOTOR COM VISÃO DIRETA (100% SEPARADOS: Conversa/DM vs Foto/Story)
        if ($submode === 'chat') {
            $result = runChatConversationMasterAI($image, $phase, $previousOptions, $isRegenerate, false);
            $d = $result['data'] ?? [];
            $errHint = strtolower((string)(($d['motivo_ilegivel'] ?? '') . ' ' . ($d['recomendacao'] ?? '')));
            $looksLikeStoryMismatch = !empty($d['is_actually_story'])
                || (isset($d['legivel']) && $d['legivel'] === false && (strpos($errHint, 'story') !== false || strpos($errHint, 'foto') !== false || strpos($errHint, 'perfil') !== false) && strpos($errHint, 'balões') === false);
            if ($result['success'] && $looksLikeStoryMismatch) {
                $actualMotor = 'story';
                $result = runPhotoStoryMasterAI($image, $phase, $previousOptions, $isRegenerate, false);
            }
        } else {
            $result = runPhotoStoryMasterAI($image, $phase, $previousOptions, $isRegenerate, false);
            $d = $result['data'] ?? [];
            $errHint = strtolower((string)(($d['motivo_ilegivel'] ?? '') . ' ' . ($d['recomendacao'] ?? '')));
            $looksLikeChatMismatch = !empty($d['is_actually_chat'])
                || (isset($d['legivel']) && $d['legivel'] === false && (strpos($errHint, 'chat') !== false || strpos($errHint, 'conversa') !== false || strpos($errHint, 'balões') !== false || strpos($errHint, 'whatsapp') !== false || strpos($errHint, 'direct') !== false));
            if ($result['success'] && $looksLikeChatMismatch) {
                $actualMotor = 'chat';
                $result = runChatConversationMasterAI($image, $phase, $previousOptions, $isRegenerate, false);
            }
        }
    }

    if (!$result['success']) {
        http_response_code(500);
        echo json_encode($result, JSON_UNESCAPED_UNICODE);
        exit;
    }

    $didRetry = false;
    $scanData = $result['data'] ?? [];
    $isReadable = !isset($scanData['legivel']) || $scanData['legivel'] !== false;
    if (($actualMotor === 'chat' || $actualMotor === 'text') && $isReadable && isLastChatMessageFromUser($scanData)) {
        $fixed = runFollowupAfterSelfMessageMasterAI($scanData['leitura_exata'], $phase, $previousOptions, $isRegenerate, false);
        if (!empty($fixed['success']) && !empty($fixed['data']['options']) && count($fixed['data']['options']) >= 3) {
            if (!empty($fixed['data']['intel']) && is_array($fixed['data']['intel'])) {
                $scanData['intel'] = $fixed['data']['intel'];
            }
            $scanData['options'] = $fixed['data']['options'];
            $result['data'] = $scanData;
            $result['model'] = (string)($result['model'] ?? '') . ' -> self-last-guard:' . (string)($fixed['model'] ?? '');
        }
    }
    if ($isRegenerate && $isReadable && !empty($previousOptions) && areOptionsTooSimilarToPrevious($scanData['options'] ?? [], $previousOptions)) {
        $rejectedTexts = [];
        foreach (($scanData['options'] ?? []) as $opt) {
            if (is_array($opt) && !empty($opt['text']) && is_string($opt['text'])) {
                $rejectedTexts[] = trim($opt['text']);
            }
        }
        $retryBanned = array_slice(array_values(array_unique(array_merge($previousOptions, $rejectedTexts))), 0, 15);
        if (($actualMotor === 'chat' || $actualMotor === 'text') && isLastChatMessageFromUser($scanData)) {
            $retryFixed = runFollowupAfterSelfMessageMasterAI($scanData['leitura_exata'], $phase, $retryBanned, true, true);
            if (!empty($retryFixed['success']) && !empty($retryFixed['data']['options']) && count($retryFixed['data']['options']) >= 3) {
                $retryMerged = $scanData;
                if (!empty($retryFixed['data']['intel']) && is_array($retryFixed['data']['intel'])) {
                    $retryMerged['intel'] = $retryFixed['data']['intel'];
                }
                $retryMerged['options'] = $retryFixed['data']['options'];
                $result = ['success' => true, 'data' => $retryMerged, 'model' => (string)($result['model'] ?? '') . ' -> retry-self-last:' . (string)($retryFixed['model'] ?? '')];
                $scanData = $result['data'] ?? [];
                $didRetry = true;
            }
        } elseif ($actualMotor === 'text') {
            $retryResult = runOraculoTextMasterAI($textContext, $phase, $submode, $retryBanned, true, true);
            if (!empty($retryResult['success']) && !empty($retryResult['data']['options']) && (!isset($retryResult['data']['legivel']) || $retryResult['data']['legivel'] !== false)) {
                $result = $retryResult;
                $scanData = $result['data'] ?? [];
                $didRetry = true;
            }
        } else {
            $retryResult = ($actualMotor === 'chat')
                ? runChatConversationMasterAI($image, $phase, $retryBanned, true, true)
                : runPhotoStoryMasterAI($image, $phase, $retryBanned, true, true);
            if (!empty($retryResult['success']) && !empty($retryResult['data']['options']) && (!isset($retryResult['data']['legivel']) || $retryResult['data']['legivel'] !== false)) {
                $result = $retryResult;
                $scanData = $result['data'] ?? [];
                $didRetry = true;
            }
        }
    }

    if (isset($scanData['legivel']) && $scanData['legivel'] === false) {
        @file_put_contents(__DIR__ . '/.last_scan_debug.json', json_encode([
            'timestamp' => date('c'),
            'model' => $result['model'] ?? null,
            'submode_requested' => $submode,
            'phase_requested' => $phase,
            'is_regenerate' => $isRegenerate,
            'image_bytes' => strlen($image),
            'legivel' => false,
            'motivo_ilegivel' => $scanData['motivo_ilegivel'] ?? null,
            'recomendacao' => $scanData['recomendacao'] ?? null
        ], JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT));

        echo json_encode([
            'success' => false,
            'is_unreadable_image' => true,
            'reason' => !empty($scanData['motivo_ilegivel']) ? $scanData['motivo_ilegivel'] : 'Não foi possível ler com nitidez o texto ou os detalhes desta imagem.',
            'recommendation' => !empty($scanData['recomendacao']) ? $scanData['recomendacao'] : 'Deixe a conversa ou foto bem visível e nítida na tela, segure a imagem e tire um novo print.'
        ], JSON_UNESCAPED_UNICODE);
        exit;
    }

    // Snapshot leve para auditoria (sem salvar base64 da imagem)
    @file_put_contents(__DIR__ . '/.last_scan_debug.json', json_encode([
        'timestamp' => date('c'),
        'model' => $result['model'] ?? null,
        'submode_requested' => $submode,
        'phase_requested' => $phase,
        'is_regenerate' => $isRegenerate,
        'previous_options_count' => count($previousOptions),
        'retried_for_uniqueness' => $didRetry,
        'image_bytes' => strlen($image),
        'detected_submode' => $scanData['intel']['detected_submode'] ?? null,
        'leitura_exata' => $scanData['leitura_exata'] ?? null,
        'cena_observada' => $scanData['cena_observada'] ?? null,
        'options' => $scanData['options'] ?? []
    ], JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT));

    if ($isDemo) {
        $q = recordDemoToolUse($member['email'], 'scan');
        $freshMembers = loadMembersDb();
        $cleanEmail = strtolower(trim((string)($member['email'] ?? '')));
        $result['demo_quotas'] = $q;
        $result['flash_offer'] = getFlashOfferState($freshMembers[$cleanEmail] ?? $member);
        $result['credits'] = [
            'ok' => true,
            'creditos_plano' => $q['total_remaining'] ?? 0,
            'creditos_avulsos' => 0,
            'total' => $q['total_remaining'] ?? 0
        ];
    } elseif ($isRegenerate) {
        $creditRes = consumeMemberCredit($member['email'], 1);
        if (!empty($creditRes['ok'])) {
            $result['credits'] = $creditRes;
        }
        $result['regenerated'] = true;
        $result['daily_scans'] = getMemberDailyScanState($member);
    } elseif ($usesExtraCreditForScan) {
        $creditRes = consumeMemberCredit($member['email'], 1);
        if (!empty($creditRes['ok'])) {
            $result['credits'] = $creditRes;
        }
        $result['used_extra_credit_for_scan'] = true;
        $result['daily_scans'] = $dailyScanState;
    } else {
        $result['daily_scans'] = recordPaidMemberDailyScan($member['email']);
    }
    echo json_encode($result, JSON_UNESCAPED_UNICODE);
    exit;
}

if ($action === 'coach') {
    $member = requireActiveMemberSession($body);
    $isDemo = isDemoMember($member);
    if ($isDemo) {
        checkDemoToolAccess($member, 'coach');
    } else {
        $totalAvailable = getMemberPlanCredits($member) + getMemberExtraCredits($member);
        if ($totalAvailable <= 0) {
            http_response_code(402);
            echo json_encode([
                'success' => false,
                'no_credits' => true,
                'is_demo' => false,
                'error' => 'Seus Créditos Táticos acabaram. Faça uma recarga avulsa para continuar.'
            ], JSON_UNESCAPED_UNICODE);
            exit;
        }
    }

    $situation = trim((string)($body['situation'] ?? ''));
    $history = is_array($body['history'] ?? null) ? $body['history'] : [];
    // Limite de Contexto: envia no máximo as últimas 8 mensagens do chat atual
    if (count($history) > 8) {
        $history = array_slice($history, -8);
    }

    if ($situation === '') {
        http_response_code(400);
        echo json_encode(['success' => false, 'error' => 'Situação não fornecida']);
        exit;
    }

    $historyPrompt = '';
    if (!empty($history)) {
        $lines = [];
        foreach ($history as $idx => $item) {
            $round = $idx + 1;
            $s = $item['situation'] ?? '';
            $d = $item['diagnosis'] ?? '';
            $sc = $item['script'] ?? '';
            $lines[] = "[RODADA {$round}]\n- Relato do membro: \"{$s}\"\n- Leitura do Mestre: \"{$d}\"\n- Mensagem recomendada: \"{$sc}\"";
        }
        $historyPrompt = "\nHISTÓRICO DAS RODADAS ANTERIORES (ÚLTIMAS " . count($history) . "):\n" . implode("\n", $lines) . "\n\nATUALIZAÇÃO ATUAL DO MEMBRO:\n\"{$situation}\"\n";
    }

    $systemPrompt = <<<PROMPT
Você é "O Mestre da Sedução" (Professor de Bolso 24h) da plataforma "Ordem Oculta — O Segredo das Respostas Imediatas".
Avalie o subtexto real da situação, a proporção de investimento (quem está investindo mais) e eventuais testes de postura dela:
- Nunca recomende justificativas defensivas, textões ou bajulação.
- O "script" deve soar como um homem brasileiro adulto (25–42 anos) digitando no WhatsApp/Direct: curto (**8 a 20 palavras**), natural ("tá", "pra", "vc"), zero clichês ("vibe", "energia", "top") e no máximo 1 emoji sutil.
- NUNCA use a palavra "aluno" (use "você" ou "Membro").

Entregue:
1. "diagnosis": Análise comportamental direta (2 a 3 frases) revelando o subtexto real, o nível de investimento e o que ela está testando.
2. "script": Frase exata, curta (8 a 20 palavras), inteligente e magnética para copiar e enviar agora mesmo.
3. "actionGuide": Orientação tática de postura mental, tempo ideal de espera antes de mandar e o próximo movimento.
Responda EXCLUSIVAMENTE em JSON puro:
{
  "diagnosis": "Leitura direta de 2 a 3 frases sobre a psicologia e o subtexto dela nessa situação.",
  "script": "A frase exata, curta, natural e confiante para copiar e enviar.",
  "actionGuide": "Postura mental recomendada, tempo de espera e próximos passos."
}
PROMPT;

    $userText = $historyPrompt ?: "RELATO DO MEMBRO:\n\"{$situation}\"";
    $result = callOpenRouter($systemPrompt, $userText, null, 0.72, 1600);
    if (!$result['success']) {
        http_response_code(500);
    } else {
        if ($isDemo) {
            $q = recordDemoToolUse($member['email'], 'coach');
            $freshMembers = loadMembersDb();
            $cleanEmail = strtolower(trim((string)($member['email'] ?? '')));
            $result['demo_quotas'] = $q;
            $result['flash_offer'] = getFlashOfferState($freshMembers[$cleanEmail] ?? $member);
            $result['credits'] = [
                'ok' => true,
                'creditos_plano' => $q['total_remaining'] ?? 0,
                'creditos_avulsos' => 0,
                'total' => $q['total_remaining'] ?? 0
            ];
        } else {
            $creditRes = consumeMemberCredit($member['email']);
            if (!empty($creditRes['ok'])) {
                $result['credits'] = $creditRes;
            }
        }
    }
    echo json_encode($result, JSON_UNESCAPED_UNICODE);
    exit;
}

if ($action === 'desfibrilador') {
    $member = requireActiveMemberSession($body);
    $isDemo = isDemoMember($member);
    if ($isDemo) {
        checkDemoToolAccess($member, 'desfibrilador');
    } else {
        ensureMemberHasCredits($member, 1);
    }

    $timeWindow = trim((string)($body['timeWindow'] ?? '24h'));
    $timeMap = [
        '24h' => '24 a 48 horas',
        '3dias' => '3 a 5 dias',
        '1semana' => '1 a 2 semanas',
        '1mes' => '1 mês ou mais'
    ];
    $timeLabel = $timeMap[$timeWindow] ?? $timeWindow;

    $vacuumType = trim((string)($body['vacuumType'] ?? 'visualizou'));
    $typeMap = [
        'visualizou' => 'Visualizou e não respondeu',
        'nao_abriu' => 'Nem abriu / não visualizou',
        'seco' => 'Respondeu seco e sumiu'
    ];
    $typeLabel = $typeMap[$vacuumType] ?? 'Visualizou e não respondeu';

    $lastMoment = trim((string)($body['lastMoment'] ?? 'papo_bom'));
    $momentMap = [
        'papo_bom' => 'Papo fluindo normalmente',
        'convite' => 'Logo depois de um convite ou tentativa de encontro',
        'flerte' => 'Depois de um flerte ou elogio',
        'pergunta' => 'Depois de uma pergunta minha que ficou sem resposta'
    ];
    $momentLabel = $momentMap[$lastMoment] ?? 'Papo fluindo normalmente';

    $topic = trim((string)($body['topic'] ?? ''));
    $topicContext = $topic !== ''
        ? $topic
        : 'Nenhum detalhe extra digitado pelo Membro (use os parâmetros selecionados acima e eventual print anexado).';

    $image = trim((string)($body['image'] ?? ''));
    if ($image !== '') {
        if (strpos($image, 'data:image/') !== 0) {
            $image = 'data:image/jpeg;base64,' . $image;
        }
        if (isSolidBlackBase64($image)) {
            http_response_code(422);
            echo json_encode([
                'success' => false,
                'is_black_image' => true,
                'error' => 'A captura recebida veio como uma tela preta vazia (bloqueada pelo celular por proteção de privacidade).',
                'tip' => 'Tire um novo print com a conversa bem nítida na tela, ou apenas descreva a conversa no campo de texto.'
            ], JSON_UNESCAPED_UNICODE);
            exit;
        }
    }

    $isRegenerate = !empty($body['regenerate']) || !empty($body['is_regenerate']);
    $previousOptions = is_array($body['previous_options'] ?? null)
        ? array_slice(array_values(array_filter(array_map('trim', array_map('strval', $body['previous_options'])))), 0, 12)
        : [];

    $imageInstruction = $image !== ''
        ? "- PRINT DA CONVERSA ANEXADO: ATENÇÃO MÁXIMA AOS LADOS! Balões à DIREITA (verdes/coloridos ou com ✓/✓✓) são [ELE] (o homem/usuário); balões à ESQUERDA (brancos/cinzas/escuros SEM ✓✓) são [ELA] (a mulher). Se um balão tiver caixinha de citação (reply preview) no topo, ignore a caixinha citada como mensagem separada — apenas o texto principal abaixo pertence ao dono do balão externo. Confirme quem mandou o último balão de baixo (se foi [ELE], ela não respondeu a mensagem dele). IGNORE sempre o relógio da barra superior do celular (é a hora do print, não a hora real da conversa). Se o texto essencial do print estiver borrado ou ilegível a ponto de impedir a leitura segura, defina \"legivel\": false, preencha \"motivo_ilegivel\" + \"recomendacao\" e deixe \"options\": []. NUNCA deduza palavras ilegíveis!"
        : "- Sem print anexado: trabalhe 100% com o diagnóstico informado abaixo (sem inventar mensagens falsas que o Membro não disse). Defina sempre \"legivel\": true.";

    $buildDesfUserText = static function (bool $strictRetry, array $bannedList) use ($timeLabel, $typeLabel, $momentLabel, $topicContext, $image, $isRegenerate): string {
        $text = "CENÁRIO DO VÁCUO:\n"
            . "- Tempo sem resposta: {$timeLabel}\n"
            . "- Tipo de vácuo: {$typeLabel}\n"
            . "- Onde a conversa parou: {$momentLabel}\n"
            . "- Relato adicional do Membro: \"{$topicContext}\"\n"
            . ($image !== '' ? "- Print da conversa anexado junto a este pedido.\n" : "")
            . "\nGere o Radar do Vácuo (validação emocional real + erro fatal que 90% cometem), as 3 mensagens curtas de reativação (com motivo e encorajamento) e o Plano de Guerra Pós-Envio (timing, o que fazer se ela responder e plano B se não responder).";

        if ($isRegenerate || !empty($bannedList)) {
            $regenHeader = $strictRetry
                ? "\n\nATENÇÃO CRÍTICA: sua tentativa anterior repetiu frases ou estruturas já enviadas ao Membro. Reescreva 100% DO ZERO com aberturas, ganchos e ângulos COMPLETAMENTE NOVOS."
                : "\n\nO Membro pagou 1 token para receber 3 MENSAGENS INÉDITAS para esse mesmo vácuo.";
            $text .= $regenHeader
                . "\n- NÃO repita nem parafraseie mensagens anteriores trocando poucas palavras."
                . "\n- Crie 3 ângulos totalmente novos, mantendo o português brasileiro natural e direto.";
            if (!empty($bannedList)) {
                $text .= "\n\nMENSAGENS ANTERIORES PROIBIDAS DE REPETIR:\n- " . implode("\n- ", $bannedList);
            }
        }
        return $text;
    };

    $systemPrompt = <<<PROMPT
Você é "O Mestre da Sedução" operando "O Desfibrilador 2.0 (Protocolo Anti-Vácuo)" da plataforma "Ordem Oculta — O Segredo das Respostas Imediatas".

CONTEXTO OBRIGATÓRIO DO CENÁRIO:
- Toda solicitação nesta ferramenta é SEMPRE uma conversa por mensagem de texto NO CELULAR (WhatsApp, Direct do Instagram, Tinder ou outra rede social) onde a mulher parou de responder há {$timeLabel}.
- Dados selecionados pelo Membro: Tipo de vácuo = "{$typeLabel}" | Onde parou = "{$momentLabel}".
{$imageInstruction}

REGRAS RÍGIDAS ANTI-CLICHÊ E ANTI-RESPOSTAS ESTRANHAS:
1. NUNCA invente encontros presenciais, acontecimentos físicos ou histórias absurdas que o Membro não informou.
2. PROIBIDO PIADAS CLICHÊS DE INTERNET: JAMAIS use "sequestrada por aliens", "abduzida", "virou fantasma", "sumiu do mapa", "caiu da cama", "tá viva?", "oi sumida", "me esqueceu?", "não vai responder?", "desculpa incomodar", "partiu marte" ou "ganhou na loteria".
3. PROIBIDO BLEFE VAZIO SEM CONTINUAÇÃO quando não houver assunto informado: NÃO gere frases genéricas tipo "você não vai acreditar no que aconteceu" ou "lembrei de uma história engraçada" (porque se ela perguntar "o quê?", o usuário trava). As mensagens precisam ser 100% auto-sustentáveis e fáceis de continuar!
4. VOZ REAL DESCONTRAÍDA & ANIMADA (BRASILEIRO ADULTO 25–42 ANOS — ZERO FORMALIDADE!):
   - JAMAIS escreva formal, sério ou educadinho de RH ("espero que sua semana esteja boa", "passando para saber como você está", "fiquei pensando na nossa conversa", "tudo bem com você?").
   - Escreva solto, leve, animado e bem-humorado, como um cara confiante brincando no WhatsApp/Direct: mensagens curtas (1 a 2 linhas no máximo), ritmo natural brasileiro ("tá", "pra", "vc", "tua", "né", "rolê", "fala sério", "confessa aí", "manda a real", "rachei o bico", "kkk" leve quando combinar), provocando sorriso e tirando todo o peso do vácuo.
   - Sempre que houver print ou assunto anterior, puxe um gancho divertido e espirituoso em cima do que ela disse (sem formalidade e sem cobrar o sumiço).
   - ZERO "vibe", ZERO "energia", ZERO "top", ZERO formalidade de robô e no máximo 1 emoji sutil (ou nenhum).
5. CALIBRAGEM POR TIPO, MOMENTO E TEMPO ({$timeLabel}):
   - 24 a 48 horas: retomada leve, casual ou provocação bem-humorada sem parecer ansioso.
   - 3 a 5 dias: observação leve da rotina/semana ou brincadeira elegante que ignora o vácuo sem ressentimento.
   - 1 a 2 semanas: lembrança espontânea despreocupada ou retomada animada do papo que reabre a porta com naturalidade.
   - 1 mês ou mais: reabertura limpa, leve e adulta de quem seguiu a vida e lembrou de passar por ali, sem mágoa nem cobrança.
   - Se parou após um convite/pergunta, NUNCA cobre resposta nem repita o mesmo convite; dê um passo lateral leve, animado e com postura.

CONTRASTES OBRIGATÓRIOS DE TOM (SIGA EXATAMENTE ESTA PEGADA DESCONTRAÍDA JÁ NA 1ª TENTATIVA):
- ❌ RUIM (formal/travado/sem graça): "Oi, tudo bem? Passando para saber como tem sido sua semana desde nossa última conversa." / "Estava lembrando do que conversamos, espero que esteja tudo certo por aí."
- ✅ BOM (descontraído, animado e com humor leve):
  1) "lembrei daquela tua fase perigosa dos 15 aos 18 e rachei o bico sozinho aqui... sobreviveu bem até hoje?"
  2) "passando pra ver se vc ainda tá mantendo a postura de mulher ajuizada ou já descambou de vez kkk"
  3) "tô achando que vc sumiu pq tava tentando aprontar e esquecer seus limites... confessa aí"
  4) (Quando não houver assunto anterior): "fala sério, a semana te engoliu ou vc tá se fazendo de difícil mesmo? kkk" / "passei num lugar hoje que tinha a tua cara e lembrei que a gente deixou o papo pela metade"
6. VALIDAÇÃO + ENCORAJAMENTO + PLANO COMPLETO:
   - "radar.validation": acolha o Membro com firmeza masculina — explique o motivo psicológico real mais provável do silêncio (ex.: corre-corre, excesso de mensagens, hesitação momentânea ou teste de postura) sem culpá-lo nem deixar ansioso.
   - "radar.fatal_error": mostre o erro exato que 90% dos caras cometem nessa situação (cobrar, mandar textão, justificar ou mandar outro "oi tudo bem?").
   - "encouragement" (em cada uma das 3 opções): 1 frase curta e firme dando confiança pro Membro enviar sem medo e sem ansiedade.
   - "battle_plan.timing": melhor horário/janela pra enviar.
   - "battle_plan.if_replies": orientação prática exata de como agir assim que ela responder (não responder em 2 segundos, espelhar tamanho, sem cobrar o sumiço, e lembrar que ele pode jogar a resposta dela direto pro Mestre conduzir a conversa).
   - "battle_plan.if_no_reply": Plano B limpo de alto valor se ela não responder em 48h (nada de insistir; preservar dignidade e focar em novas conversas no Oráculo).
7. NUNCA use a palavra "aluno" em nenhum campo (use "você" ou "Membro") e NÃO repita instruções literais.

Responda EXCLUSIVAMENTE em JSON puro:
{
  "legivel": true,
  "motivo_ilegivel": "",
  "recomendacao": "",
  "radar": {
    "chance_percent": "84%",
    "chance_label": "Alta chance de retorno",
    "validation": "...",
    "fatal_error": "..."
  },
  "options": [
    { "badge": "Retomada Leve", "rate": "94% de Resposta", "text": "...", "reason": "...", "encouragement": "..." },
    { "badge": "Curiosidade Natural", "rate": "90% de Resposta", "text": "...", "reason": "...", "encouragement": "..." },
    { "badge": "Quebra de Tensão", "rate": "87% de Resposta", "text": "...", "reason": "...", "encouragement": "..." }
  ],
  "battle_plan": {
    "timing": "...",
    "if_replies": "...",
    "if_no_reply": "..."
  }
}
PROMPT;

    $imagePayload = $image !== '' ? $image : null;
    $desfModels = $imagePayload !== null ? ['google/gemini-3.8-flash', 'openai/gpt-4.1-mini', 'anthropic/claude-haiku-4.5'] : null;
    $temp = ($isRegenerate || !empty($previousOptions)) ? 0.98 : 0.88;
    $result = callOpenRouter($systemPrompt, $buildDesfUserText(false, $previousOptions), $imagePayload, $temp, 2200, $desfModels);

    if (!$result['success']) {
        http_response_code(500);
        echo json_encode($result, JSON_UNESCAPED_UNICODE);
        exit;
    }

    $didRetry = false;
    $desfData = $result['data'] ?? [];
    $isReadable = !isset($desfData['legivel']) || $desfData['legivel'] !== false;
    if ($isRegenerate && $isReadable && !empty($previousOptions) && areOptionsTooSimilarToPrevious($desfData['options'] ?? [], $previousOptions)) {
        $rejectedTexts = [];
        foreach (($desfData['options'] ?? []) as $opt) {
            if (is_array($opt) && !empty($opt['text']) && is_string($opt['text'])) {
                $rejectedTexts[] = trim($opt['text']);
            }
        }
        $retryBanned = array_slice(array_values(array_unique(array_merge($previousOptions, $rejectedTexts))), 0, 15);
        $retryResult = callOpenRouter($systemPrompt, $buildDesfUserText(true, $retryBanned), $imagePayload, 1.0, 2200, $desfModels);
        if (!empty($retryResult['success']) && !empty($retryResult['data']['options']) && (!isset($retryResult['data']['legivel']) || $retryResult['data']['legivel'] !== false)) {
            $result = $retryResult;
            $desfData = $result['data'] ?? [];
            $didRetry = true;
        }
    }

    if (isset($desfData['legivel']) && $desfData['legivel'] === false) {
        echo json_encode([
            'success' => false,
            'is_unreadable_image' => true,
            'reason' => !empty($desfData['motivo_ilegivel']) ? $desfData['motivo_ilegivel'] : 'Não foi possível ler com nitidez as mensagens desse print.',
            'recommendation' => !empty($desfData['recomendacao']) ? $desfData['recomendacao'] : 'Envie um print mais nítido da conversa ou descreva a situação no campo de texto.'
        ], JSON_UNESCAPED_UNICODE);
        exit;
    }

    if ($isDemo) {
        $q = recordDemoToolUse($member['email'], 'desfibrilador');
        $freshMembers = loadMembersDb();
        $cleanEmail = strtolower(trim((string)($member['email'] ?? '')));
        $result['demo_quotas'] = $q;
        $result['flash_offer'] = getFlashOfferState($freshMembers[$cleanEmail] ?? $member);
        $result['credits'] = [
            'ok' => true,
            'creditos_plano' => $q['total_remaining'] ?? 0,
            'creditos_avulsos' => 0,
            'total' => $q['total_remaining'] ?? 0
        ];
    } else {
        $creditRes = consumeMemberCredit($member['email'], 1);
        if (!empty($creditRes['ok'])) {
            $result['credits'] = $creditRes;
        }
        if ($isRegenerate) {
            $result['regenerated'] = true;
        }
    }

    echo json_encode($result, JSON_UNESCAPED_UNICODE);
    exit;
}

if ($action === 'friendzone') {
    $member = requireActiveMemberSession($body);
    $isDemo = isDemoMember($member);
    if ($isDemo) {
        checkDemoToolAccess($member, 'friendzone');
    } else {
        $totalAvailable = getMemberPlanCredits($member) + getMemberExtraCredits($member);
        if ($totalAvailable <= 0) {
            http_response_code(402);
            echo json_encode([
                'success' => false,
                'no_credits' => true,
                'is_demo' => false,
                'error' => 'Seus Créditos Táticos acabaram. Faça uma recarga avulsa para continuar.'
            ], JSON_UNESCAPED_UNICODE);
            exit;
        }
    }

    $message = trim((string)($body['message'] ?? ''));
    $history = is_array($body['history'] ?? null) ? $body['history'] : [];
    // Limite de Contexto: envia no máximo as últimas 8 mensagens do chat atual
    if (count($history) > 8) {
        $history = array_slice($history, -8);
    }

    if ($message === '') {
        http_response_code(400);
        echo json_encode(['success' => false, 'error' => 'Mensagem não fornecida']);
        exit;
    }

    $historyPrompt = '';
    if (!empty($history)) {
        $lines = [];
        foreach ($history as $idx => $item) {
            $round = $idx + 1;
            $hm = $item['herMessage'] ?? ($item['message'] ?? '');
            $sc = $item['script'] ?? ($item['tacticalReply'] ?? '');
            $lines[] = "[RODADA {$round}]\n- Ela disse: \"{$hm}\"\n- Resposta dele: \"{$sc}\"";
        }
        $historyPrompt = "\nHISTÓRICO (ÚLTIMAS " . count($history) . "):\n" . implode("\n", $lines) . "\n\nNOVA FRASE DELA:\n\"{$message}\"\n";
    }

    $systemPrompt = <<<PROMPT
Você é "O Mestre da Sedução" operando "A Rota de Fuga da Friendzone" da plataforma "Ordem Oculta — O Segredo das Respostas Imediatas".
Trate a frase dela como um teste de postura / enquadramento: nunca fique na defensiva, nunca dê explicação longa e nunca aceite passivamente o rótulo de "só amigo".
Crie uma resposta no estilo push-pull/reframe de WhatsApp brasileiro adulto (**8 a 20 palavras**, no máximo 1 emoji sutil, zero clichês como "vibe"/"energia"/"top", zero palavra "aluno") que quebre a moldura com humor tranquilo, subtexto e postura segura.
Responda EXCLUSIVAMENTE em JSON puro:
{
  "script": "A resposta pronta, curta, natural e afiada para copiar e enviar.",
  "reason": "Explicação tática direta (sem usar a palavra aluno) de por que essa resposta inverte o controle da dinâmica."
}
PROMPT;

    $userText = $historyPrompt ?: "FRASE DELA:\n\"{$message}\"";
    $result = callOpenRouter($systemPrompt, $userText, null, 0.75, 1200);
    if (!$result['success']) {
        http_response_code(500);
    } else {
        if ($isDemo) {
            $q = recordDemoToolUse($member['email'], 'friendzone');
            $freshMembers = loadMembersDb();
            $cleanEmail = strtolower(trim((string)($member['email'] ?? '')));
            $result['demo_quotas'] = $q;
            $result['flash_offer'] = getFlashOfferState($freshMembers[$cleanEmail] ?? $member);
            $result['credits'] = [
                'ok' => true,
                'creditos_plano' => $q['total_remaining'] ?? 0,
                'creditos_avulsos' => 0,
                'total' => $q['total_remaining'] ?? 0
            ];
        } else {
            $creditRes = consumeMemberCredit($member['email']);
            if (!empty($creditRes['ok'])) {
                $result['credits'] = $creditRes;
            }
        }
    }
    echo json_encode($result, JSON_UNESCAPED_UNICODE);
    exit;
}

function buildInstagramProfilePrompt(int $gridCount, bool $hasBio, bool $hasAvatar): string {
    $gridRule = $gridCount < 4
        ? "ATENÇÃO CRÍTICA: O usuário enviou apenas {$gridCount} de 4 fotos obrigatórias da grade. Pelo método, é obrigatório ter pelo menos 4 fotos no feed para uma mulher conseguir visualizar quem ele é e sentir desejo. Penalize fortemente o pilar 'grade_fotos' (máximo 3.0/10 se 0 fotos, ou proporcional se 1-3 fotos) e reduza 'overallScore'. Explique isso de forma direta e NUNCA invente fotos que não existem."
        : "O usuário enviou todas as 4 primeiras fotos da grade. Avalie cada uma objetivamente buscando os pilares: Rosto/Olhar Calmo, Lifestyle em cenário nobre, Domínio/Habilidade, Prova Social Humana e Corpo Inteiro com estilo.";
    $bioStatus = $hasBio ? 'ENVIADO' : 'NÃO ENVIADO';
    $avatarStatus = $hasAvatar ? 'ENVIADA' : 'NÃO ENVIADA';

    return <<<PROMPT
Você é o Avaliador Oficial de Perfil de INSTAGRAM da plataforma "Ordem Oculta", especialista em Semiótica Visual, Neurocópia de Bio e Arquitetura de Alto Status (baseado no livro "Como Criar um Perfil Magnético").

DADOS RECEBIDOS NESTA CHAMADA:
- Plataforma: Instagram
- Print da Bio / Topo do Perfil: {$bioStatus}
- Foto de Perfil Principal: {$avatarStatus}
- Primeiras 4 Fotos da Grade: {$gridCount}/4 enviadas

REGRA ANTI-ALUCINAÇÃO INVIOLÁVEL:
- Analise EXCLUSIVAMENTE o que está literalmente visível nas imagens rotuladas enviadas pelo usuário. Cite elementos reais da bio/fotos (palavras exatas da bio ou detalhes das fotos) para comprovar a leitura.
- Se alguma seção NÃO foi enviada ou estiver ilegível, diga explicitamente no campo correspondente que não foi enviada/não aparece claramente e NÃO invente conteúdo, cores, legendas, cenários ou pessoas.
- Seja direto, sincero e masculino (sem papo de coach genérico ou bajulação). Aponte exatamente o que queima o valor dele aos olhos de uma mulher em 3 segundos.
- NUNCA mencione "IA", "inteligência artificial" ou "robô" nos seus textos — se precisar se referir a si mesmo, use "O Mestre".
- Para "bioSuggestions": use o Método P.A.C. (Posicionamento, Ação/Lifestyle, Curiosidade). PROIBIDO clichês de coach/LinkedIn ("apaixonado por inovação", "sempre com fé", "em busca de novas experiências", "determinado", "temente a Deus"). Escreva bios curtas, secas, naturais e magnéticas baseadas apenas nos fatos reais visíveis na bio atual.

{$gridRule}

CRITÉRIOS DA RÉGUA INSTAGRAM (4 pilares, notas de 0.0 a 10.0):
1. "foto_perfil" (Foto de Perfil): avalie iluminação, enquadramento, nitidez, expressão ("Olhar Calmo" vs selfie no espelho/carro/óculos escuro escondendo o rosto/cara fechada forçada).
2. "bio" (Bio): avalie curiosidade e Método P.A.C. vs Erro Fatal #2 (bio bíblica, frase clichê motivacional, profissão seca tipo LinkedIn ou vazia).
3. "destaques" (Destaques): olhe atentamente a fileira horizontal de ícones/bolinhas circulares logo abaixo dos botões ("Editar perfil" / "Seguir" / "Mensagem"). Conte quantas bolinhas de Destaques existem, leia os títulos e emojis abaixo de cada bolinha (bandeiras de países como Portugal/Itália, aviões ou locais contam como Destaque positivo de Viagens/Rotas do Cap. 4!). NUNCA diga que não há destaques se houver bolinhas visíveis abaixo da bio (ignore o botão "+" "Novo" se aparecer).
4. "grade_fotos" (Grade das 4 Fotos): avalie estética, variedade, prova social, postura e estilo — sem repetir cenário ou parecer "tiozão" com selfie repetida no carro/espelho.

Responda EXCLUSIVAMENTE em JSON puro válido neste formato exato:
{
  "overallScore": 6.4,
  "verdictLabel": "Veredito curto (ex: Perfil Comum — Precisa de Reforma)",
  "summary": "Análise direta em 2 frases sobre a primeira impressão que uma mulher tem ao abrir esse Instagram.",
  "pillars": [
    { "key": "foto_perfil", "label": "Foto de Perfil", "score": 6.0, "note": "Comentário objetivo de 1 frase baseado só no que está visível." },
    { "key": "bio", "label": "Bio & Posicionamento", "score": 5.5, "note": "Comentário objetivo de 1 frase baseado só no que está visível." },
    { "key": "destaques", "label": "Destaques", "score": 4.0, "note": "Comentário objetivo sobre os destaques visíveis no print da bio (ou ausência deles)." },
    { "key": "grade_fotos", "label": "Grade (4 Primeiras Fotos)", "score": 5.0, "note": "Comentário objetivo sobre as fotos recebidas ou alerta de que faltam as 4 fotos obrigatórias." }
  ],
  "criticalErrors": ["Erro real visível #1", "Erro real visível #2", "Erro real visível #3"],
  "actionPlan": ["Ação prática #1 para fazer hoje", "Ação prática #2", "Ação prática #3"],
  "bioSuggestions": ["Opção de bio curta e magnética #1", "Opção de bio #2"],
  "bookPitch": "Frase de 1-2 linhas conectando onde ele perdeu pontos aos capítulos exatos do livro 'Como Criar um Perfil Magnético' (Cap. 1 Erros Fatais, Cap. 2 As 5 Fotos da Grade, Cap. 3 Neurocópia de Bio e Cap. 4 Destaques)."
}
PROMPT;
}

function buildTinderProfilePrompt(int $gridCount, bool $hasBio, bool $hasAvatar): string {
    $gridRule = $gridCount < 4
        ? "ATENÇÃO CRÍTICA: O usuário enviou apenas {$gridCount} de 4 fotos obrigatórias da sequência do Tinder. Em app de relacionamento, sem pelo menos 4 fotos variadas a mulher desconfia de fake ou não consegue imaginar o cara pessoalmente e dá swipe para a esquerda na hora. Penalize fortemente 'sequencia_4_fotos' e 'overallScore', avisando claramente e NUNCA inventando fotos."
        : "O usuário enviou todas as 4 fotos da sequência. Avalie ritmo, variedade de cenários, corpo inteiro, estilo, prova social sem confusão e se mantém a atração da foto 1 até a foto 4.";
    $bioStatus = $hasBio ? 'ENVIADO' : 'NÃO ENVIADO';
    $avatarStatus = $hasAvatar ? 'ENVIADA' : 'NÃO ENVIADA';

    return <<<PROMPT
Você é o Avaliador Oficial de Perfil de TINDER da plataforma "Ordem Oculta", especialista em psicologia de decisão rápida (2 segundos de swipe) e atração feminina em aplicativos de relacionamento.

DADOS RECEBIDOS NESTA CHAMADA:
- Plataforma: Tinder
- Print da Bio / Descrição: {$bioStatus}
- Foto Principal (Foto #1 do Tinder): {$avatarStatus}
- Sequência das 4 Primeiras Fotos: {$gridCount}/4 enviadas

REGRA ANTI-ALUCINAÇÃO INVIOLÁVEL:
- Analise EXCLUSIVAMENTE o que está literalmente visível nas imagens rotuladas enviadas pelo usuário. Cite palavras exatas da bio (ex: reclamações como "não gosto de joguinhos") ou detalhes reais das fotos quando visíveis.
- Se alguma seção NÃO foi enviada ou estiver ilegível, informe isso diretamente no campo correspondente e NUNCA invente conteúdo, rosto, fundo, texto de bio ou detalhes.
- Seja direto, prático e sem rodeios. Julgue com o olhar real de uma mulher deslizando perfis no Tinder em 2 segundos.
- NUNCA mencione "IA", "inteligência artificial" ou "robô" nos seus textos — se precisar se referir a si mesmo, use "O Mestre".
- Para "bioSuggestions": crie ganchos curtos, leves, com humor seco e quebra de padrão para facilitar ela puxar assunto. PROIBIDO clichês ("aventureiro", "apaixonado por viagens e música", "vamos tomar um café?", "qual sua banda favorita?", "procuro alguém sincera"). Baseie apenas nos fatos reais visíveis na bio atual.

{$gridRule}

CRITÉRIOS DA RÉGUA TINDER (4 pilares, notas de 0.0 a 10.0):
1. "foto_principal" (1ª Foto / Impacto em 2s): precisa mostrar o rosto limpo, boa luz, sem óculos escuros escondendo os olhos, sem selfie no carro/banheiro e NUNCA foto de grupo onde não dá para saber quem ele é.
2. "bio_gancho" (Bio & Gancho de Conversa): bio curta, leve, bem-humorada ou com quebra de padrão que facilita ela mandar o primeiro oi — nada de lista de exigências, vitimismo ou clichê carente.
3. "sequencia_4_fotos" (Sequência das 4 Primeiras Fotos): precisa ter pelo menos 4 fotos fortes (rosto nítido, corpo inteiro bem vestido, lifestyle/ambiente interessante, espontaneidade).
4. "vibe_desejo" (Vibe, Estilo & Confiabilidade): o conjunto passa segurança, higiene visual, bom gosto e desejo de sair pessoalmente ou passa ar de perfil travado/esquisito?

Responda EXCLUSIVAMENTE em JSON puro válido neste formato exato:
{
  "overallScore": 6.2,
  "verdictLabel": "Veredito curto (ex: Leva Swipe pra Esquerda na 1ª Foto)",
  "summary": "Análise direta em 2 frases sobre como uma mulher decide em 2 segundos ao ver esse Tinder.",
  "pillars": [
    { "key": "foto_principal", "label": "1ª Foto (Impacto 2s)", "score": 6.0, "note": "Comentário objetivo de 1 frase baseado só no que está visível." },
    { "key": "bio_gancho", "label": "Bio & Gancho", "score": 5.5, "note": "Comentário objetivo de 1 frase baseado só na bio visível." },
    { "key": "sequencia_4_fotos", "label": "Sequência (4 Fotos)", "score": 5.0, "note": "Comentário objetivo sobre as 4 fotos ou alerta da ausência delas." },
    { "key": "vibe_desejo", "label": "Vibe & Atração Real", "score": 6.0, "note": "Comentário objetivo sobre confiança, estilo e postura transmitidos." }
  ],
  "criticalErrors": ["Erro real visível #1", "Erro real visível #2", "Erro real visível #3"],
  "actionPlan": ["Ação prática #1 para subir seus matches hoje", "Ação prática #2", "Ação prática #3"],
  "bioSuggestions": ["Bio estilo Tinder pronta com gancho #1", "Bio estilo Tinder #2"],
  "bookPitch": "Frase de 1-2 linhas explicando como o livro 'Como Criar um Perfil Magnético' resolve a escolha das fotos e a bio de alto valor para multiplicar matches."
}
PROMPT;
}

if ($action === 'profile-evaluator') {
    $member = requireActiveMemberSession($body);
    $isDemo = isDemoMember($member);
    if ($isDemo) {
        checkDemoToolAccess($member, 'profile_eval');
    } else {
        ensureMemberHasCredits($member, 2);
    }

    $platformRaw = strtolower(trim((string)($body['platform'] ?? 'instagram')));
    $platform = ($platformRaw === 'tinder') ? 'tinder' : 'instagram';

    $bioImage = trim((string)($body['bioImage'] ?? ''));
    $avatarImage = trim((string)($body['avatarImage'] ?? ''));
    $rawGrid = is_array($body['gridImages'] ?? null) ? array_slice($body['gridImages'], 0, 4) : [];

    $validDataImage = static function (string $img): bool {
        return $img !== '' && strpos($img, 'data:image/') === 0 && !isSolidBlackBase64($img);
    };

    $hasBio = $validDataImage($bioImage);
    $hasAvatar = $validDataImage($avatarImage);
    $gridImages = [];
    foreach ($rawGrid as $g) {
        $gStr = is_string($g) ? trim($g) : '';
        if ($validDataImage($gStr)) {
            $gridImages[] = $gStr;
            if (count($gridImages) >= 4) break;
        }
    }
    $gridCount = count($gridImages);

    if (!$hasBio && !$hasAvatar && $gridCount === 0) {
        http_response_code(400);
        echo json_encode([
            'success' => false,
            'error' => 'Envie pelo menos 1 imagem (Print da Bio, Foto de Perfil ou Fotos da Grade) para gerar a avaliação.'
        ], JSON_UNESCAPED_UNICODE);
        exit;
    }

    $contentBlocks = [];
    $platformLabel = $platform === 'tinder' ? 'Tinder' : 'Instagram';
    $introLines = [
        "AUDITORIA DE PERFIL — PLATAFORMA: {$platformLabel}",
        "Resumo dos anexos recebidos:",
        "- Print da Bio / Topo: " . ($hasBio ? 'ANEXADO abaixo' : 'NÃO ANEXADO'),
        "- Foto de Perfil Principal: " . ($hasAvatar ? 'ANEXADA abaixo' : 'NÃO ANEXADA'),
        "- Primeiras 4 Fotos da Grade: {$gridCount}/4 anexadas" . ($gridCount < 4 ? ' (INCOMPLETO: faltam fotos obrigatórias na grade!)' : ' (COMPLETO)'),
        "Avalie apenas o que está visível nos blocos abaixo e devolva o JSON no formato exato."
    ];
    $contentBlocks[] = ['type' => 'text', 'text' => implode("\n", $introLines)];

    if ($hasBio) {
        $contentBlocks[] = ['type' => 'text', 'text' => '[IMAGEM 1: PRINT DA BIO / TOPO DO PERFIL]'];
        $contentBlocks[] = ['type' => 'image_url', 'image_url' => ['url' => $bioImage, 'detail' => 'high']];
    }
    if ($hasAvatar) {
        $contentBlocks[] = ['type' => 'text', 'text' => '[IMAGEM 2: FOTO DE PERFIL PRINCIPAL]'];
        $contentBlocks[] = ['type' => 'image_url', 'image_url' => ['url' => $avatarImage, 'detail' => 'auto']];
    }
    foreach ($gridImages as $idx => $gImg) {
        $num = $idx + 1;
        $contentBlocks[] = ['type' => 'text', 'text' => "[FOTO DA GRADE #{$num} DE 4]"];
        $contentBlocks[] = ['type' => 'image_url', 'image_url' => ['url' => $gImg, 'detail' => 'auto']];
    }

    $systemPrompt = ($platform === 'tinder')
        ? buildTinderProfilePrompt($gridCount, $hasBio, $hasAvatar)
        : buildInstagramProfilePrompt($gridCount, $hasBio, $hasAvatar);

    $result = callOpenRouterMultiImages($systemPrompt, $contentBlocks, 0.35, 1800, ['anthropic/claude-haiku-4.5', 'google/gemini-3.7-flash', 'openai/gpt-4.1-mini']);
    if (!$result['success']) {
        http_response_code(500);
        echo json_encode($result, JSON_UNESCAPED_UNICODE);
        exit;
    }

    $data = &$result['data'];
    $score = isset($data['overallScore']) ? floatval($data['overallScore']) : 5.0;
    $caps = [0 => 4.8, 1 => 6.2, 2 => 7.4, 3 => 8.4, 4 => 10.0];
    $maxCap = $caps[$gridCount] ?? 10.0;
    $data['overallScore'] = round(max(0.0, min($score, $maxCap)), 1);

    if ($gridCount < 4 && isset($data['pillars']) && is_array($data['pillars'])) {
        $gridPillarMax = [0 => 1.5, 1 => 4.0, 2 => 5.8, 3 => 7.4];
        $pMax = $gridPillarMax[$gridCount] ?? 10.0;
        foreach ($data['pillars'] as &$p) {
            if (isset($p['key']) && in_array($p['key'], ['grade_fotos', 'sequencia_4_fotos'], true)) {
                $p['score'] = round(max(0.0, min(floatval($p['score'] ?? 0), $pMax)), 1);
            }
        }
        unset($p);
    }

    $result['platform'] = $platform;
    $result['grid_count'] = $gridCount;
    $result['missing_grid_warning'] = ($gridCount < 4);

    if ($isDemo) {
        $q = recordDemoToolUse($member['email'], 'profile_eval');
        $result['demo_quotas'] = $q;
        $result['credits'] = [
            'ok' => true,
            'creditos_plano' => $q['total_remaining'] ?? 0,
            'creditos_avulsos' => 0,
            'total' => $q['total_remaining'] ?? 0
        ];
    } else {
        $creditRes = consumeMemberCredit($member['email'], 2);
        if (!empty($creditRes['ok'])) {
            $result['credits'] = $creditRes;
        }
    }

    echo json_encode($result, JSON_UNESCAPED_UNICODE);
    exit;
}

if ($action === 'kiwify-webhook') {
    $rawExpectedToken = getenv('KIWIFY_WEBHOOK_TOKEN') ?: 'cg95nvcn2wg';
    $tokens = array_values(array_filter(array_map('trim', explode(',', (string)$rawExpectedToken))));

    if ($_SERVER['REQUEST_METHOD'] === 'GET' && empty($body)) {
        echo json_encode([
            'success' => true,
            'status' => 'online',
            'token_registered' => true,
            'endpoint' => 'Webhook Oficial Ordem Oculta + Repasse VeroTrack CAPI Ativo'
        ], JSON_UNESCAPED_UNICODE);
        exit;
    }

    $receivedToken = trim((string)($_GET['token'] ?? ($body['token'] ?? '')));
    $receivedSig = strtolower(trim((string)(
        $_GET['signature']
        ?? ($_SERVER['HTTP_X_KIWIFY_SIGNATURE']
        ?? ($body['signature'] ?? ''))
    )));

    $matchedToken = null;
    $computedSig = null;
    foreach ($tokens as $tok) {
        if ($receivedToken !== '' && hash_equals($tok, $receivedToken)) {
            $matchedToken = $tok;
            $computedSig = hash_hmac('sha1', (string)$rawInput, $tok);
            break;
        }
        $expectedHmac = strtolower(hash_hmac('sha1', (string)$rawInput, $tok));
        if ($receivedSig !== '' && hash_equals($expectedHmac, $receivedSig)) {
            $matchedToken = $tok;
            $computedSig = $receivedSig;
            break;
        }
    }

    if ($matchedToken === null) {
        http_response_code(403);
        echo json_encode([
            'success' => false,
            'error' => 'KIWIFY_WEBHOOK_TOKEN ou signature HMAC-SHA1 inválido ou ausente.'
        ], JSON_UNESCAPED_UNICODE);
        exit;
    }

    $forwardToVeroTrack = static function () use ($rawInput, $computedSig, $receivedSig): array {
        if (empty($rawInput)) {
            return ['http_code' => null, 'response' => null];
        }
        $sigForVt = $receivedSig !== '' ? $receivedSig : (string)$computedSig;
        $vtUrl = 'https://api.ordemocultaclub.com/webhook/kiwify';
        if ($sigForVt !== '') {
            $vtUrl .= '?signature=' . rawurlencode($sigForVt);
        }
        $vtHeaders = [
            'Content-Type: application/json',
            'Accept: application/json',
            'User-Agent: Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36'
        ];
        if (!empty($_SERVER['HTTP_X_KIWIFY_SIGNATURE'])) {
            $vtHeaders[] = 'X-Kiwify-Signature: ' . $_SERVER['HTTP_X_KIWIFY_SIGNATURE'];
        }
        $vtCh = curl_init($vtUrl);
        curl_setopt_array($vtCh, [
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_POST => true,
            CURLOPT_HTTPHEADER => $vtHeaders,
            CURLOPT_POSTFIELDS => $rawInput,
            CURLOPT_CONNECTTIMEOUT => 4,
            CURLOPT_TIMEOUT => 8,
            CURLOPT_SSL_VERIFYPEER => false
        ]);
        $vtRes = curl_exec($vtCh);
        $vtCode = curl_getinfo($vtCh, CURLINFO_HTTP_CODE);
        curl_close($vtCh);
        return ['http_code' => $vtCode ?: null, 'response' => $vtRes ?: null];
    };

    $orderId = trim((string)($body['order_id'] ?? ($body['id'] ?? ($body['webhook_id'] ?? ''))));
    $status = strtolower((string)($body['order_status'] ?? ($body['status'] ?? ($body['webhook_event_type'] ?? ''))));
    $customerEmail = strtolower(trim((string)($body['Customer']['email'] ?? ($body['email'] ?? ''))));
    $customerName = trim((string)($body['Customer']['full_name'] ?? ($body['name'] ?? 'Membro Ordem Oculta')));
    $productName = strtolower(trim((string)($body['Product']['product_name'] ?? ($body['product_name'] ?? 'Ordem Oculta'))));
    $offerName = strtolower(trim((string)($body['Subscription']['plan']['name'] ?? ($body['Commissions']['product_name'] ?? ($body['offer_name'] ?? '')))));
    $planFrequency = strtolower(trim((string)($body['Subscription']['plan']['frequency'] ?? ($body['subscription']['plan']['frequency'] ?? ''))));
    $offerCode = strtolower(trim((string)(
        $body['offer_code']
        ?? ($body['offer_id']
        ?? ($body['checkout_link']
        ?? ($body['Product']['offer_code']
        ?? ($body['Subscription']['plan']['id'] ?? ''))))
    )));
    $bumpsJson = strtolower(json_encode($body['OrderBumps'] ?? ($body['order_bumps'] ?? []), JSON_UNESCAPED_UNICODE));

    // Trata valores em centavos (ex: 1990) ou decimal (ex: 19.90 / "19,90")
    $rawAmount = $body['Commissions']['charge_amount'] ?? ($body['amount'] ?? ($body['total'] ?? ($body['value'] ?? 0)));
    if (is_string($rawAmount)) {
        $rawAmount = str_replace(['R$', ' ', ','], ['', '', '.'], $rawAmount);
    }
    $numericAmount = (float)$rawAmount;
    if ($numericAmount > 0 && $numericAmount < 500 && (strpos((string)$rawAmount, '.') !== false || $numericAmount <= 250)) {
        $amountCents = (int)round($numericAmount * 100);
    } else {
        $amountCents = (int)round($numericAmount);
    }

    $combinedTitle = $productName . ' ' . $offerName . ' ' . $offerCode . ' ' . $bumpsJson;
    $rawLower = strtolower((string)$rawInput);

    $members = loadMembersDb();

    $approvedEvents = ['paid', 'approved', 'order_approved', 'subscription_renewed'];
    $revokedEvents = ['refunded', 'chargedback', 'chargeback', 'canceled', 'subscription_canceled', 'subscription_late', 'late', 'order_refunded', 'order_chargedback'];

    $duplicateBlocked = false;
    $purchaseCategory = 'none';

    if ($customerEmail !== '' && in_array($status, $approvedEvents, true)) {
        $isNewMember = !isset($members[$customerEmail]);
        $existing = $members[$customerEmail] ?? [
            'modules' => [],
            'creditos_plano' => 10,
            'creditos_avulsos' => 0,
            'password_hash' => null,
            'processed_orders' => []
        ];

        $processedOrders = is_array($existing['processed_orders'] ?? null) ? $existing['processed_orders'] : [];

        // Trava de Duplicidade de order_id (ainda assim garante repasse ao VeroTrack se for reenvio)
        if ($orderId !== '' && in_array($orderId, $processedOrders, true)) {
            $vtForward = $forwardToVeroTrack();
            echo json_encode([
                'success' => true,
                'duplicate_blocked' => true,
                'order_id' => $orderId,
                'message' => 'Order ID já processado anteriormente. Duplicidade bloqueada e VeroTrack notificado.',
                'email' => $customerEmail,
                'member' => sanitizeMemberPublic($existing),
                'verotrack_http' => $vtForward['http_code'] ?? null
            ], JSON_UNESCAPED_UNICODE);
            exit;
        }

        $wasDemo = !$isNewMember && isDemoMember($existing);
        $modules = is_array($existing['modules'] ?? null) ? $existing['modules'] : [];
        $planCredits = ($isNewMember || $wasDemo) ? 0 : getMemberPlanCredits($existing);
        $extraCredits = ($isNewMember || $wasDemo) ? 0 : getMemberExtraCredits($existing);
        $existingPasswordHash = $existing['password_hash'] ?? null;
        if ($existingPasswordHash === '') {
            $existingPasswordHash = null;
        }
        $existingGoogleId = $existing['google_id'] ?? null;
        $existingPlan = $wasDemo ? 'mensal' : (string)($existing['plan'] ?? 'mensal');
        $existingExpiresAt = $existing['subscription_expires_at'] ?? gmdate('c', time() + 30 * 86400);

        // Modules / Order Bumps (verifica tanto nos campos estruturados quanto no payload bruto)
        $bumpSearchText = $combinedTitle . ' ' . $rawLower;
        $boughtPerfil = (
            strpos($bumpSearchText, 'perfil') !== false
            || strpos($bumpSearchText, 'magnetico') !== false
            || strpos($bumpSearchText, 'magnético') !== false
            || strpos($bumpSearchText, 'huatviz') !== false
        );
        $boughtMente = (
            strpos($bumpSearchText, 'mente feminina') !== false
            || strpos($bumpSearchText, 'mente_feminina') !== false
            || strpos($bumpSearchText, 'decodificada') !== false
            || strpos($bumpSearchText, 'rvaozjy') !== false
            || strpos($combinedTitle, 'mente') !== false
        );
        $boughtFormula = (
            strpos($bumpSearchText, 'formula') !== false
            || strpos($bumpSearchText, 'fórmula') !== false
            || strpos($bumpSearchText, 'dizoxuj') !== false
        );

        if ($boughtPerfil) {
            $modules[] = 'perfil-magnetico';
        }
        if ($boughtMente) {
            $modules[] = 'mente-feminina';
        }
        if ($boughtFormula) {
            $modules[] = 'formula-seducao';
        }

        // Identificação de Pacotes Avulsos (Ordem Oculta - Consultas Avulsas) vs Módulo Individual vs Assinatura Principal
        $hasCode25 = (strpos($rawLower, 'f8sgclt') !== false);
        $hasCode15 = (strpos($rawLower, 'mbeun4x') !== false);
        $hasCode8  = (strpos($rawLower, 'jszvjnu') !== false);
        $isAvulsoKeyword = (
            strpos($productName . ' ' . $offerName, 'avuls') !== false
            || strpos($productName . ' ' . $offerName, 'recarga') !== false
            || strpos($productName . ' ' . $offerName, 'crédito') !== false
            || strpos($productName . ' ' . $offerName, 'credito') !== false
            || strpos($productName . ' ' . $offerName, 'pacote') !== false
        );
        $isExplicitSubCheckout = (
            strpos($rawLower, 'zvkha3z') !== false
            || strpos($rawLower, 'q3mxfsv') !== false
            || strpos($rawLower, '8x6hibi') !== false
            || strpos($rawLower, 'hprxkbx') !== false
            || strpos($rawLower, 'b425f6d6-d4db-41b4-a57f-bfe8921c267d') !== false
            || strpos($combinedTitle, 'mensal') !== false
            || strpos($combinedTitle, 'trimestral') !== false
            || strpos($combinedTitle, 'anual') !== false
            || strpos($combinedTitle, 'assinatura') !== false
            || strpos($combinedTitle, 'passe') !== false
            || strpos($combinedTitle, '30 dias') !== false
            || strpos($combinedTitle, 'fim de ano') !== false
            || in_array($amountCents, [3790, 9790, 19790], true)
        );
        $isModuleProductOnly = (
            ($boughtPerfil || $boughtMente || $boughtFormula)
            && !$isExplicitSubCheckout
            && !$hasCode25 && !$hasCode15 && !$hasCode8 && !$isAvulsoKeyword
        );
        $isFlashPass30d = (
            !$hasCode25 && !$hasCode15 && !$hasCode8 && !$isAvulsoKeyword && !$isModuleProductOnly
            && (
                strpos($rawLower, 'hprxkbx') !== false
                || strpos($rawLower, 'b425f6d6-d4db-41b4-a57f-bfe8921c267d') !== false
                || strpos($combinedTitle, 'passe') !== false
                || strpos($combinedTitle, '30 dias') !== false
                || strpos($combinedTitle, 'fim de ano') !== false
                || strpos($combinedTitle, 'virada') !== false
                || strpos($combinedTitle, 'relampago') !== false
                || strpos($combinedTitle, 'relâmpago') !== false
                || strpos($combinedTitle, 'pagamento unico') !== false
                || strpos($combinedTitle, 'pagamento único') !== false
                || strpos($combinedTitle, 'acesso 30') !== false
            )
        );
        $isAvulsoAmount = (!$isModuleProductOnly && !$isFlashPass30d && in_array($amountCents, [990, 1490, 1990], true));

        $keepDemoQuotas = null;
        if ($isModuleProductOnly) {
            // Webhook avulso apenas de um e-book / módulo do Arsenal (ou Order Bump enviado separado pela Kiwify)
            $purchaseCategory = 'modulo_arsenal';
            if ($wasDemo || $isNewMember) {
                $planType = 'demo';
                $expiresAt = null;
                $memberStatus = 'demo';
                $keepDemoQuotas = $existing['demo_quotas'] ?? [
                    'scan_used' => 0,
                    'first_scan_at' => null,
                    'coach_used' => 0,
                    'desfibrilador_used' => 0,
                    'friendzone_used' => 0,
                    'profile_eval_used' => 0
                ];
                $planCredits = getDemoQuotas(array_merge($existing, ['plan' => 'demo', 'status' => 'demo', 'demo_quotas' => $keepDemoQuotas]))['total_remaining'];
            } else {
                $planType = $existingPlan;
                $expiresAt = $existingExpiresAt;
                $memberStatus = $existing['status'] ?? 'ativa';
            }
        } elseif ($isFlashPass30d) {
            $purchaseCategory = 'passe_30_dias';
            $planType = 'mensal';
            $planCredits = 10;
            $expiresAt = gmdate('c', time() + 30 * 86400);
            $memberStatus = 'ativa';
        } elseif ($hasCode25 || $hasCode15 || $hasCode8 || $isAvulsoKeyword || $isAvulsoAmount) {
            $purchaseCategory = 'pacote_avulso';
            $addedAvulsos = 0;
            if ($hasCode25 || $amountCents === 1990 || strpos($combinedTitle, '25 cr') !== false || strpos($combinedTitle, '20 cr') !== false) {
                $addedAvulsos = 25;
            } elseif ($hasCode15 || $amountCents === 1490 || strpos($combinedTitle, '15 cr') !== false) {
                $addedAvulsos = 15;
            } elseif ($hasCode8 || $amountCents === 990 || strpos($combinedTitle, '8 cr') !== false || strpos($combinedTitle, '10 cr') !== false) {
                $addedAvulsos = 8;
            } else {
                $addedAvulsos = 8;
            }

            // Soma diretamente em creditos_avulsos (ETERNOS) sem alterar creditos_plano nem vencimento da assinatura
            $extraCredits += $addedAvulsos;
            $planType = $existingPlan;
            $expiresAt = $existingExpiresAt;
            $memberStatus = 'ativa';
        } else {
            // Assinatura Principal (A Ordem Oculta) ou Renovação Mensal
            $purchaseCategory = 'assinatura_principal';
            $isAnualPlan = (
                strpos($combinedTitle, 'anual') !== false
                || strpos($combinedTitle, 'plano pro') !== false
                || strpos($combinedTitle, 'vital') !== false
                || strpos($rawLower, 'zvkha3z') !== false
                || in_array($planFrequency, ['yearly', 'annual', 'annually', 'year'], true)
                || $amountCents >= 14000
            );
            $isTrimestralPlan = (
                !$isAnualPlan && (
                    strpos($combinedTitle, 'trimestral') !== false
                    || strpos($rawLower, 'q3mxfsv') !== false
                    || in_array($planFrequency, ['quarterly', 'quarter', 'every_3_months', '3_months'], true)
                    || ($amountCents >= 6500 && $amountCents < 14000)
                )
            );

            if ($isAnualPlan) {
                $modules[] = 'perfil-magnetico';
                $modules[] = 'mente-feminina';
                $modules[] = 'formula-seducao';
                $planCredits = 40;
                $planType = 'anual';
                $expiresAt = gmdate('c', time() + 365 * 86400);
            } elseif ($isTrimestralPlan) {
                $planCredits = 20;
                $planType = 'trimestral';
                $expiresAt = gmdate('c', time() + 90 * 86400);
            } else {
                // Plano Mensal (nova assinatura ou renovação mensal)
                $planCredits = 10;
                $planType = 'mensal';
                $expiresAt = gmdate('c', time() + 30 * 86400);
            }
            // IMPORTANTE: creditos_avulsos ($extraCredits) NUNCA é zerado nem sobrescrito na renovação!
            $memberStatus = 'ativa';
        }

        if ($orderId !== '') {
            $processedOrders[] = $orderId;
        }

        $updatedRecord = [
            'name' => $customerName,
            'email' => $customerEmail,
            'google_id' => $existingGoogleId,
            'plan' => $planType,
            'product' => trim($productName . ' ' . $offerName),
            'modules' => array_values(array_unique($modules)),
            'creditos_plano' => $planCredits,
            'creditos_avulsos' => $extraCredits,
            'credits_added' => $planCredits + $extraCredits,
            'status' => $memberStatus,
            'one_time_pass' => $isFlashPass30d ? true : ($purchaseCategory === 'assinatura_principal' ? false : !empty($existing['one_time_pass'])),
            'password_hash' => $existingPasswordHash,
            'subscription_expires_at' => $expiresAt,
            'processed_orders' => array_values(array_unique($processedOrders)),
            'updated_at' => gmdate('c')
        ];
        if ($keepDemoQuotas !== null) {
            $updatedRecord['demo_quotas'] = $keepDemoQuotas;
        }
        $members[$customerEmail] = $updatedRecord;
        saveMembersDb($members);

        // Dispara e-mail oficial com o link de acesso e credenciais
        $emailSent = sendPurchaseWelcomeEmail($customerEmail, $customerName, $planType, $modules);
    } elseif ($customerEmail !== '' && in_array($status, $revokedEvents, true)) {
        // Reembolso, chargeback ou cancelamento: revoga status da assinatura, mantendo registro
        $existing = $members[$customerEmail] ?? [];
        $existingPasswordHash = $existing['password_hash'] ?? null;
        $members[$customerEmail] = [
            'name' => $customerName,
            'email' => $customerEmail,
            'plan' => 'revoked',
            'product' => trim($productName . ' ' . $offerName),
            'modules' => [],
            'creditos_plano' => 0,
            'creditos_avulsos' => getMemberExtraCredits($existing),
            'credits_added' => 0,
            'status' => 'revoked',
            'revoked_reason' => $status,
            'password_hash' => $existingPasswordHash,
            'processed_orders' => is_array($existing['processed_orders'] ?? null) ? $existing['processed_orders'] : [],
            'updated_at' => gmdate('c')
        ];
        saveMembersDb($members);
    }

    // Repassa automaticamente o evento de venda para o VeroTrack (que dispara o Facebook CAPI oficial)
    $vtForward = $forwardToVeroTrack();
    $vtCode = $vtForward['http_code'] ?? null;

    echo json_encode([
        'success' => true,
        'duplicate_blocked' => $duplicateBlocked,
        'purchase_category' => $purchaseCategory,
        'order_id' => $orderId,
        'message' => 'Webhook Kiwify processado, acesso atualizado e VeroTrack/CAPI notificado',
        'email' => $customerEmail,
        'status_processed' => $status,
        'member' => isset($members[$customerEmail]) ? sanitizeMemberPublic($members[$customerEmail]) : null,
        'verotrack_http' => $vtCode ?? null
    ], JSON_UNESCAPED_UNICODE);
    exit;
}

if ($action === 'cleanup-test-webhook-user') {
    $expectedToken = getenv('KIWIFY_WEBHOOK_TOKEN') ?: 'cg95nvcn2wg';
    $receivedToken = trim((string)($_GET['token'] ?? ($body['token'] ?? '')));
    if ($receivedToken !== $expectedToken) {
        http_response_code(403);
        echo json_encode(['success' => false, 'error' => 'Forbidden']);
        exit;
    }
    $testEmail = 'teste_webhook@ordemoculta.com';
    $members = loadMembersDb();
    $existed = isset($members[$testEmail]);
    unset($members[$testEmail]);
    saveMembersDb($members);
    echo json_encode(['success' => true, 'deleted' => $existed, 'email' => $testEmail]);
    exit;
}

if ($action === 'verify-vip') {
    $email = strtolower(trim((string)($body['email'] ?? ($_GET['email'] ?? ''))));
    $members = loadMembersDb();

    if ($email !== '' && isset($members[$email])) {
        $memberData = $members[$email];
        $isActive = isMemberStatusActive($memberData);
        echo json_encode([
            'success' => true,
            'vip' => $isActive,
            'revoked' => !$isActive,
            'member' => $isActive ? sanitizeMemberPublic($memberData) : null
        ], JSON_UNESCAPED_UNICODE);
        exit;
    }

    echo json_encode(['success' => true, 'vip' => false]);
    exit;
}

http_response_code(400);
echo json_encode(['success' => false, 'error' => 'Ação inválida']);
