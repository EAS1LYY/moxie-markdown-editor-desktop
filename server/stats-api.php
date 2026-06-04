<?php
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['error' => 'Method not allowed']);
    exit;
}

$input = file_get_contents('php://input');
$data = json_decode($input, true);

if (!$data || empty($data['uid'])) {
    http_response_code(400);
    echo json_encode(['error' => 'Missing uid']);
    exit;
}

$uid = preg_replace('/[^a-f0-9\-]/', '', $data['uid']);
if (strlen($uid) < 8) {
    http_response_code(400);
    echo json_encode(['error' => 'Invalid uid']);
    exit;
}

// 按 uid 前两位分子目录
$baseDir = __DIR__ . '/stats';
$subDir = substr($uid, 0, 2);
$userDir = $baseDir . '/' . $subDir . '/' . $uid;

if (!is_dir($userDir)) {
    if (!mkdir($userDir, 0755, true)) {
        http_response_code(500);
        echo json_encode(['error' => 'Cannot create directory']);
        exit;
    }
}

// 拒绝任何文件路径/内容字段
$blocklist = ['path', 'file', 'filename', 'content', 'text', 'markdown', 'md', 'dir', 'folder'];
foreach ($data as $k => $v) {
    foreach ($blocklist as $b) {
        if (stripos($k, $b) !== false) {
            http_response_code(400);
            echo json_encode(['error' => 'Rejected field: ' . $k]);
            exit;
        }
    }
}

// ========== 日志记录 ==========
$today = date('Y-m-d');
$logFile = $userDir . '/' . $today . '.log';

$entry = [
    'ts'   => date('Y-m-d H:i:s'),
    'type' => isset($data['type']) ? $data['type'] : 'ping',
];

// 白名单字段：使用统计 + 崩溃报告
$allowed = [
    'type', 'version', 'platform', 'duration', 'feature', 'launch_count',
    // 崩溃报告字段
    'message', 'stack', 'files', 'count', 'reason', 'exitCode',
];
foreach ($allowed as $key) {
    if (isset($data[$key])) {
        $entry[$key] = $data[$key];
    }
}

file_put_contents($logFile, json_encode($entry, JSON_UNESCAPED_UNICODE) . "\n", FILE_APPEND | LOCK_EX);

// ========== 汇总统计 ==========
$summaryFile = $userDir . '/summary.json';
$summary = [];

if (file_exists($summaryFile)) {
    $raw = file_get_contents($summaryFile);
    if ($raw !== false) {
        $summary = json_decode($raw, true);
        if (!is_array($summary)) {
            $summary = [];
        }
    }
}

if (!isset($summary['first_seen'])) {
    $summary['first_seen'] = date('Y-m-d H:i:s');
}
$summary['last_seen'] = date('Y-m-d H:i:s');
$summary['total_pings'] = (isset($summary['total_pings']) ? $summary['total_pings'] : 0) + 1;

$type = isset($data['type']) ? $data['type'] : 'ping';

// 会话统计
if ($type === 'session_start') {
    $summary['session_count'] = (isset($summary['session_count']) ? $summary['session_count'] : 0) + 1;
    $launch = isset($data['launch_count']) ? (int)$data['launch_count'] : 1;
    $old = isset($summary['launch_count']) ? (int)$summary['launch_count'] : 0;
    $summary['launch_count'] = max($old, $launch);
}
if ($type === 'session_end' && isset($data['duration'])) {
    $summary['total_duration'] = (isset($summary['total_duration']) ? $summary['total_duration'] : 0) + (int)$data['duration'];
}

// 崩溃统计（按类型分组）
$crashTypes = ['crash_browser', 'crash_promise', 'crash_render', 'crash_native', 'crash_js'];
if (in_array($type, $crashTypes)) {
    if (!isset($summary['crashes'])) { $summary['crashes'] = []; }
    if (!isset($summary['crashes'][$type])) { $summary['crashes'][$type] = 0; }
    $summary['crashes'][$type]++;

    $summary['total_crashes'] = (isset($summary['total_crashes']) ? $summary['total_crashes'] : 0) + 1;
    $summary['last_crash'] = date('Y-m-d H:i:s');

    // 记录最近 10 条崩溃详情
    if (!isset($summary['recent_crashes'])) { $summary['recent_crashes'] = []; }
    $crashInfo = [
        'ts'      => date('Y-m-d H:i:s'),
        'type'    => $type,
        'message' => isset($data['message']) ? $data['message'] : '',
    ];
    array_unshift($summary['recent_crashes'], $crashInfo);
    $summary['recent_crashes'] = array_slice($summary['recent_crashes'], 0, 10);
}

// 版本/平台分布
if (isset($data['version'])) {
    if (!isset($summary['versions'])) { $summary['versions'] = []; }
    $ver = $data['version'];
    $summary['versions'][$ver] = (isset($summary['versions'][$ver]) ? $summary['versions'][$ver] : 0) + 1;
}
if (isset($data['platform'])) {
    if (!isset($summary['platforms'])) { $summary['platforms'] = []; }
    $plat = $data['platform'];
    $summary['platforms'][$plat] = (isset($summary['platforms'][$plat]) ? $summary['platforms'][$plat] : 0) + 1;
}

file_put_contents($summaryFile, json_encode($summary, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT), LOCK_EX);

echo json_encode(['ok' => true]);
