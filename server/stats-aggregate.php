<?php
/**
 * 统计聚合接口 — 供仪表盘调用
 * 返回所有用户的汇总数据 JSON
 */
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');

$baseDir = __DIR__ . '/stats';

if (!is_dir($baseDir)) {
    echo json_encode(['error' => 'No stats data yet']);
    exit;
}

// 遍历所有用户
$subDirs = scandir($baseDir);
$users = [];

foreach ($subDirs as $sub) {
    if ($sub === '.' || $sub === '..' || strlen($sub) !== 2) continue;
    $subPath = $baseDir . '/' . $sub;
    if (!is_dir($subPath)) continue;

    $userDirs = scandir($subPath);
    foreach ($userDirs as $uid) {
        if ($uid === '.' || $uid === '..') continue;
        $userDir = $subPath . '/' . $uid;
        if (!is_dir($userDir)) continue;

        $summaryFile = $userDir . '/summary.json';
        if (file_exists($summaryFile)) {
            $raw = file_get_contents($summaryFile);
            $summary = json_decode($raw, true);
            if ($summary) {
                $summary['uid'] = $uid;
                $users[] = $summary;
            }
        }
    }
}

// 全局汇总
$total = [
    'user_count'      => count($users),
    'total_sessions'  => 0,
    'total_pings'     => 0,
    'total_duration'  => 0,
    'total_crashes'   => 0,
    'total_launches'  => 0,
    'versions'        => [],
    'platforms'       => [],
    'crashes'         => [],
    'recent_crashes'  => [],
    'first_seen'      => null,
    'last_seen'       => null,
];

foreach ($users as $u) {
    $total['total_sessions'] += isset($u['session_count']) ? (int)$u['session_count'] : 0;
    $total['total_pings']    += isset($u['total_pings']) ? (int)$u['total_pings'] : 0;
    $total['total_duration'] += isset($u['total_duration']) ? (int)$u['total_duration'] : 0;
    $total['total_crashes']  += isset($u['total_crashes']) ? (int)$u['total_crashes'] : 0;
    $total['total_launches'] += isset($u['launch_count']) ? (int)$u['launch_count'] : 0;

    // 版本分布
    if (isset($u['versions'])) {
        foreach ($u['versions'] as $ver => $cnt) {
            $total['versions'][$ver] = (isset($total['versions'][$ver]) ? $total['versions'][$ver] : 0) + $cnt;
        }
    }
    // 平台分布
    if (isset($u['platforms'])) {
        foreach ($u['platforms'] as $plat => $cnt) {
            $total['platforms'][$plat] = (isset($total['platforms'][$plat]) ? $total['platforms'][$plat] : 0) + $cnt;
        }
    }
    // 崩溃分布
    if (isset($u['crashes'])) {
        foreach ($u['crashes'] as $ct => $cnt) {
            $total['crashes'][$ct] = (isset($total['crashes'][$ct]) ? $total['crashes'][$ct] : 0) + $cnt;
        }
    }
    // 最近崩溃
    if (isset($u['recent_crashes'])) {
        foreach ($u['recent_crashes'] as $cr) {
            $cr['uid'] = isset($u['uid']) ? substr($u['uid'], 0, 8) : '?';
            $total['recent_crashes'][] = $cr;
        }
    }

    // 时间范围
    if (isset($u['first_seen'])) {
        if (!$total['first_seen'] || $u['first_seen'] < $total['first_seen']) {
            $total['first_seen'] = $u['first_seen'];
        }
    }
    if (isset($u['last_seen'])) {
        if (!$total['last_seen'] || $u['last_seen'] > $total['last_seen']) {
            $total['last_seen'] = $u['last_seen'];
        }
    }
}

// 最近崩溃按时间倒序
usort($total['recent_crashes'], function ($a, $b) {
    return strcmp($b['ts'], $a['ts']);
});
$total['recent_crashes'] = array_slice($total['recent_crashes'], 0, 20);

echo json_encode($total, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT);
