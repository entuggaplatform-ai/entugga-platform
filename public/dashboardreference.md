<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1.0"/>
<title>Dashboard Cards — All 3 Screens</title>
<link href="https://fonts.googleapis.com/css2?family=DM+Sans:opsz,wght@9..40,300;9..40,400;9..40,500;9..40,600;9..40,700&display=swap" rel="stylesheet"/>
<script src="https://cdnjs.cloudflare.com/ajax/libs/Chart.js/4.4.1/chart.umd.js"></script>
<style>
*,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
body{font-family:'DM Sans',sans-serif;background:#e9ebf0;padding:24px;color:#111;font-size:13px}

.section-label{font-size:10px;font-weight:700;color:#999;letter-spacing:1.5px;text-transform:uppercase;margin:32px 0 10px;padding-left:2px}

/* ── Universal 4-col grid, same tight gap everywhere ── */
.grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}

/* ── Card: compact sizing matching screenshot 2 ── */
.card{background:#fff;border-radius:14px;padding:12px 14px;position:relative;box-shadow:0 1px 6px rgba(0,0,0,0.07);overflow:hidden}

/* span helpers */
.s2{grid-column:span 2}.s3{grid-column:span 3}.s4{grid-column:span 4}
.r2{grid-row:span 2}

/* typography */
.lbl{font-size:10px;color:#a0a0b0;font-weight:400;margin-bottom:1px;line-height:1.3}
.num{font-size:24px;font-weight:700;line-height:1.1;color:#111;letter-spacing:-0.5px}
.num-sm{font-size:18px;font-weight:700;line-height:1.1;color:#111}
.title{font-size:13px;font-weight:700;color:#111;margin-bottom:4px}
.sub{font-size:10px;color:#bbb;margin-top:1px}

/* badges */
.bdg{display:inline-flex;align-items:center;gap:2px;font-size:9px;font-weight:700;padding:2px 5px;border-radius:20px;white-space:nowrap}
.up{color:#16a34a;background:#dcfce7}
.dn{color:#dc2626;background:#fee2e2}
.neu{color:#64748b;background:#f1f5f9}

/* icon box absolute top-right */
.ico{width:30px;height:30px;border-radius:7px;display:flex;align-items:center;justify-content:center;position:absolute;top:12px;right:12px}

/* flex */
.fx{display:flex}.fxc{display:flex;flex-direction:column}
.ac{align-items:center}.jb{justify-content:space-between}
.g4{gap:4px}.g6{gap:6px}.g8{gap:8px}.g10{gap:10px}.g12{gap:12px}
.mt2{margin-top:2px}.mt4{margin-top:4px}.mt6{margin-top:6px}.mt8{margin-top:8px}.mt10{margin-top:10px}
.mb4{margin-bottom:4px}.mb6{margin-bottom:6px}

/* shapes */
.dot{width:8px;height:8px;border-radius:50%;flex-shrink:0}
.sq{width:8px;height:8px;border-radius:2px;flex-shrink:0}
.divider{height:0.5px;background:#f0f0f5;margin:6px 0}
.prog-track{height:5px;border-radius:3px;background:#f0f0f5;overflow:hidden}
.prog-fill{height:100%;border-radius:3px}
.seg-track{height:6px;border-radius:3px;background:transparent;display:flex;gap:2px;overflow:hidden}
.avatar{width:26px;height:26px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:9px;font-weight:700;color:#fff;flex-shrink:0}
.star{color:#f59e0b}
.chip{background:#111;color:#fff;border-radius:5px;padding:2px 6px;font-size:9px;font-weight:700;line-height:1.3;display:inline-block;position:relative}
.chip::after{content:'';position:absolute;bottom:-4px;left:50%;transform:translateX(-50%);border:4px solid transparent;border-top-color:#111;border-bottom:0}
.chart-wrap{position:relative;width:100%}
.hcell{width:22px;height:22px;border-radius:5px;flex-shrink:0}

/* schedule rows */
.srow{display:flex;gap:6px;padding:4px 0;border-bottom:0.5px solid #f4f4f6;align-items:center}
.srow:last-child{border-bottom:none}
.stime{font-size:9px;color:#bbb;width:32px;flex-shrink:0}
.stxt{font-size:10px;color:#333;flex:1}
.chk{width:13px;height:13px;border-radius:3px;border:1.5px solid #ddd;flex-shrink:0;display:flex;align-items:center;justify-content:center}
.chk.on{background:#2563eb;border-color:#2563eb}
.chk.on::after{content:'✓';color:#fff;font-size:8px}

/* gantt */
.gbar{height:5px;border-radius:3px;margin:2px 0}

/* abs micro bars */
.abar{width:5px;border-radius:2px;flex-shrink:0}

/* sales rows */
.srow2{display:flex;align-items:center;gap:6px;padding:5px 0;border-bottom:0.5px solid #f4f4f6}
.srow2:last-child{border-bottom:none}

/* ══ SECTION 3 — Health styles ══ */
.ndot{width:9px;height:9px;border-radius:50%;background:#b5f23d;flex-shrink:0}
.health-big{font-size:28px;font-weight:700;color:#111;letter-spacing:-1px;line-height:1}
.card-dark{background:#111!important}
.card-dark .lbl{color:#666}
.card-dark .num,.card-dark .num-sm,.card-dark .health-big,.card-dark .title{color:#fff}
.card-dark .sub{color:#555}
.card-dark .divider{background:#222}

.breath-circle{width:72px;height:72px;border-radius:50%;background:#b5f23d;display:flex;flex-direction:column;align-items:center;justify-content:center;flex-shrink:0}
.workout-thumb{width:62px;height:70px;border-radius:8px;background:#e8e8e8;overflow:hidden;flex-shrink:0;display:flex;align-items:center;justify-content:center;font-size:22px}
.cb-row{display:flex;align-items:center;gap:5px;padding:4px 0;border-bottom:0.5px solid #f4f4f6}
.cb-row:last-child{border-bottom:none}
.cb-circle{width:14px;height:14px;border-radius:50%;border:1.5px solid #ddd;flex-shrink:0;display:flex;align-items:center;justify-content:center}
.cb-circle.done{background:#111;border-color:#111}
.cb-circle.done::after{content:'✓';color:#fff;font-size:8px}
.wbar{width:3px;border-radius:2px;background:#b5f23d;flex-shrink:0}
.spo2-ring{width:48px;height:48px;border-radius:50%;border:4px solid #b5f23d;display:flex;align-items:center;justify-content:center;flex-shrink:0}
.tab-pill{display:inline-flex;gap:3px;background:#f4f4f6;border-radius:20px;padding:2px}
.tab{font-size:9px;font-weight:500;padding:2px 7px;border-radius:16px;cursor:pointer;color:#888;white-space:nowrap}
.tab.active{background:#111;color:#fff}
.body-fig{width:50px;height:85px;border-radius:7px;background:#ececec;display:flex;align-items:center;justify-content:center;font-size:18px;flex-shrink:0}
</style>
</head>
<body>

<!-- ══════════════════════════════════════
     SECTION 1 — HR DASHBOARD
     All cards compact, 4-col grid, rows fully populated
══════════════════════════════════════ -->
<div class="section-label">Screenshot 1 — HR Dashboard</div>
<div class="grid">

  <!-- ROW 1: 4 stat cards -->

  <!-- 1. Head Count -->
  <div class="card">
    <div class="ico" style="background:#2563eb">
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="7" r="4"/><path d="M5.5 21a8.4 8.4 0 0 1 13 0"/></svg>
    </div>
    <div class="lbl">Head Count</div>
    <div class="num">327</div>
    <div class="sub">New Hires</div>
    <div class="mt4"><span class="bdg up">▲ 4.7%</span></div>
  </div>

  <!-- 2. HR to Employee -->
  <div class="card">
    <div class="ico" style="background:#0891b2">
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></svg>
    </div>
    <div class="lbl">HR to Employee</div>
    <div class="num">75</div>
    <div class="sub">Human resources</div>
    <div class="mt4"><span class="bdg dn">▼ 1.2%</span></div>
  </div>

  <!-- 3. Status Breakdown -->
  <div class="card">
    <div class="lbl">Status Breakdown</div>
    <div class="fx g8 ac mt2">
      <div class="fxc"><div class="num">1,350</div><div class="sub">Employees</div></div>
      <div class="fxc ac" style="margin-left:auto"><div class="num-sm" style="color:#16a34a">87</div><div class="sub">Probation</div></div>
      <div class="fxc ac"><div class="num-sm" style="color:#f59e0b">46</div><div class="sub">Pending</div></div>
    </div>
  </div>

  <!-- 4. Metrics Rating -->
  <div class="card">
    <div class="lbl">Performance Evaluation</div>
    <div class="fx ac g6 mt4">
      <span class="star" style="font-size:18px">★</span>
      <span class="num">7.8</span>
      <span class="lbl" style="margin:0">avg</span>
    </div>
    <div class="seg-track mt6">
      <div style="width:38%;background:#2563eb;border-radius:3px;height:6px"></div>
      <div style="width:25%;background:#a3e635;border-radius:3px;height:6px"></div>
      <div style="width:18%;background:#1a1a2e;border-radius:3px;height:6px"></div>
      <div style="width:8%;background:#d1d5db;border-radius:3px;height:6px"></div>
    </div>
    <div class="fx g6 mt4" style="flex-wrap:wrap">
      <span class="fx ac g4" style="font-size:9px;color:#555"><span class="sq" style="background:#2563eb"></span>Exc 38%</span>
      <span class="fx ac g4" style="font-size:9px;color:#555"><span class="sq" style="background:#a3e635"></span>Good 25%</span>
      <span class="fx ac g4" style="font-size:9px;color:#555"><span class="sq" style="background:#1a1a2e"></span>Fair 18%</span>
    </div>
  </div>

  <!-- ROW 2: Track Team | Contact Gauge | Top 5 Rating -->

  <!-- 5. Track Team bar chart -->
  <div class="card s2">
    <div class="lbl">Employee Count by Department</div>
    <div class="title">Track your team</div>
    <div class="chart-wrap" style="height:110px">
      <canvas id="teamBar"></canvas>
    </div>
  </div>

  <!-- 6. Contact Status gauge -->
  <div class="card">
    <div class="lbl">Employment Agreement Tracker</div>
    <div class="title mb4">Contact status</div>
    <div style="position:relative;height:70px;display:flex;justify-content:center">
      <canvas id="contactGauge" style="position:absolute;top:0;left:0;width:100%;height:100%"></canvas>
      <div style="position:absolute;bottom:0;left:50%;transform:translateX(-50%);text-align:center">
        <div class="num-sm">800</div><div style="font-size:9px;color:#aaa">Total</div>
      </div>
    </div>
    <div class="fx g6 mt4 ac" style="justify-content:center;flex-wrap:wrap">
      <span class="fx ac g4" style="font-size:9px;color:#555"><span class="dot" style="background:#2563eb"></span>Perm 80%</span>
      <span class="fx ac g4" style="font-size:9px;color:#555"><span class="dot" style="background:#a3e635"></span>Cont 11.5%</span>
      <span class="fx ac g4" style="font-size:9px;color:#555"><span class="dot" style="background:#1a1a2e"></span>PT 8.5%</span>
    </div>
  </div>

  <!-- 7. Top 5 Rating -->
  <div class="card">
    <div class="lbl">Top Satisfaction Score</div>
    <div class="title mb4">Top 5 Rating</div>
    <div class="fxc g4">
      <div class="fx ac g6 jb"><div class="avatar" style="background:#c084fc">AJ</div><div class="fxc" style="flex:1"><span style="font-size:10px;font-weight:600">Alice Johnson</span><span style="font-size:9px;color:#7c3aed">Software Engineer</span></div><span class="star" style="font-size:10px">★</span><span style="font-size:10px;font-weight:700">8.5</span></div>
      <div class="fx ac g6 jb"><div class="avatar" style="background:#34d399">EK</div><div class="fxc" style="flex:1"><span style="font-size:10px;font-weight:600">Elisabeth Kim</span><span style="font-size:9px;color:#059669">HR Generalist</span></div><span class="star" style="font-size:10px">★</span><span style="font-size:10px;font-weight:700">7.8</span></div>
      <div class="fx ac g6 jb"><div class="avatar" style="background:#60a5fa">ML</div><div class="fxc" style="flex:1"><span style="font-size:10px;font-weight:600">Mark Lee</span><span style="font-size:9px;color:#2563eb">DevOps Specialist</span></div><span class="star" style="font-size:10px">★</span><span style="font-size:10px;font-weight:700">7.8</span></div>
      <div class="fx ac g6 jb"><div class="avatar" style="background:#fb923c">TR</div><div class="fxc" style="flex:1"><span style="font-size:10px;font-weight:600">Theodorus Ronald</span><span style="font-size:9px;color:#7c3aed">Software Engineer</span></div><span class="star" style="font-size:10px">★</span><span style="font-size:10px;font-weight:700">7.2</span></div>
      <div class="fx ac g6 jb"><div class="avatar" style="background:#f87171">BC</div><div class="fxc" style="flex:1"><span style="font-size:10px;font-weight:600">Bessie Cooper</span><span style="font-size:9px;color:#7c3aed">Software Engineer</span></div><span class="star" style="font-size:10px">★</span><span style="font-size:10px;font-weight:700">7.2</span></div>
    </div>
  </div>

  <!-- ROW 3: All 4 cols filled -->

  <!-- 8. Absenteeism -->
  <div class="card">
    <div class="lbl">Identify employees with absences</div>
    <div class="title mb4">Absenteeism</div>
    <div class="fx jb" style="font-size:9px;color:#888;margin-bottom:5px">
      <span><b style="color:#111">45</b> Annual</span><span><b style="color:#111">165</b> Personal</span><span><b style="color:#111">65</b> Other</span>
    </div>
    <div class="fx g4 ac" style="height:32px">
      <div class="fx" id="absBarsBlue" style="gap:2px"></div>
      <div class="fx" id="absBarsGreen" style="gap:2px;margin-left:3px"></div>
      <div class="fx" id="absBarsDark" style="gap:2px;margin-left:3px"></div>
    </div>
    <div class="fx g8 mt4">
      <span class="fx ac g4" style="font-size:9px;color:#555"><span class="dot" style="background:#2563eb"></span>Annual</span>
      <span class="fx ac g4" style="font-size:9px;color:#555"><span class="dot" style="background:#a3e635"></span>Personal</span>
      <span class="fx ac g4" style="font-size:9px;color:#555"><span class="dot" style="background:#1a1a2e"></span>Other</span>
    </div>
  </div>

  <!-- 9. Absence Heatmap -->
  <div class="card">
    <div class="lbl">Absence Heatmap</div>
    <div class="fx g4 mb4 mt2">
      <span style="width:22px"></span>
      <span style="font-size:9px;color:#aaa;width:22px;text-align:center">M</span>
      <span style="font-size:9px;color:#aaa;width:22px;text-align:center">T</span>
      <span style="font-size:9px;color:#aaa;width:22px;text-align:center">W</span>
      <span style="font-size:9px;color:#aaa;width:22px;text-align:center">T</span>
      <span style="font-size:9px;color:#aaa;width:22px;text-align:center">F</span>
    </div>
    <div id="heatmap1" class="fxc g4"></div>
  </div>

  <!-- 10. Recruitment Funnel -->
  <div class="card">
    <div class="lbl">Recruitment Funnel</div>
    <div class="title mb4">New Hire Pipeline</div>
    <div class="fxc g4">
      <div><div style="font-size:9px;color:#888;margin-bottom:2px">Applied <b style="color:#111">240</b></div><div class="prog-track"><div class="prog-fill" style="width:100%;background:#2563eb"></div></div></div>
      <div><div style="font-size:9px;color:#888;margin-bottom:2px">Screened <b style="color:#111">180</b></div><div class="prog-track"><div class="prog-fill" style="width:75%;background:#0891b2"></div></div></div>
      <div><div style="font-size:9px;color:#888;margin-bottom:2px">Interviewed <b style="color:#111">90</b></div><div class="prog-track"><div class="prog-fill" style="width:37%;background:#a3e635"></div></div></div>
      <div><div style="font-size:9px;color:#888;margin-bottom:2px">Offered <b style="color:#111">45</b></div><div class="prog-track"><div class="prog-fill" style="width:19%;background:#f59e0b"></div></div></div>
      <div><div style="font-size:9px;color:#888;margin-bottom:2px">Hired <b style="color:#111">32</b></div><div class="prog-track"><div class="prog-fill" style="width:13%;background:#16a34a"></div></div></div>
    </div>
  </div>

  <!-- 11. Dept Donut -->
  <div class="card">
    <div class="lbl">Department Distribution</div>
    <div class="title mb4">By Department</div>
    <div class="fx g8 ac">
      <div style="position:relative;width:70px;height:70px;flex-shrink:0">
        <canvas id="deptDonut"></canvas>
        <div style="position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);text-align:center">
          <div style="font-size:13px;font-weight:700;color:#111">327</div>
          <div style="font-size:8px;color:#aaa">total</div>
        </div>
      </div>
      <div class="fxc g4" style="flex:1">
        <span class="fx ac g4" style="font-size:9px;color:#555"><span class="sq" style="background:#2563eb"></span>Sales 22%</span>
        <span class="fx ac g4" style="font-size:9px;color:#555"><span class="sq" style="background:#0891b2"></span>Support 18%</span>
        <span class="fx ac g4" style="font-size:9px;color:#555"><span class="sq" style="background:#a3e635"></span>Finance 20%</span>
        <span class="fx ac g4" style="font-size:9px;color:#555"><span class="sq" style="background:#f59e0b"></span>Design 15%</span>
        <span class="fx ac g4" style="font-size:9px;color:#555"><span class="sq" style="background:#1a1a2e"></span>Dev 25%</span>
      </div>
    </div>
  </div>

</div><!-- end section 1 -->


<!-- ══════════════════════════════════════
     SECTION 2 — ANALYTICS DASHBOARD
══════════════════════════════════════ -->
<div class="section-label">Screenshot 2 — Analytics Dashboard</div>
<div class="grid">

  <!-- 1. Left to goal -->
  <div class="card">
    <div class="lbl">Left to goal</div>
    <div class="num">$4 463</div>
    <div style="position:relative;height:75px;margin:4px 0">
      <canvas id="goalGauge" style="position:absolute;top:0;left:0;width:100%;height:100%"></canvas>
      <div style="position:absolute;bottom:0;left:50%;transform:translateX(-50%);text-align:center">
        <div class="num-sm">72%</div><div style="font-size:9px;color:#aaa">Received $24 400</div>
      </div>
    </div>
  </div>

  <!-- 2. Revenue sparkline -->
  <div class="card">
    <div class="fx jb ac mb4"><div class="lbl" style="margin:0">Revenue</div><span class="bdg dn">▼ 12.2%</span></div>
    <div class="num mb4">$21 434</div>
    <div class="fx" style="justify-content:flex-end;margin-bottom:2px"><div class="chip">$3 450<br><span style="font-size:8px;font-weight:400">24.22</span></div></div>
    <div class="chart-wrap" style="height:44px"><canvas id="revenueBar"></canvas></div>
  </div>

  <!-- 3. Server errors -->
  <div class="card">
    <div class="fx jb ac"><div class="lbl" style="margin:0">Server errors</div><span class="bdg neu">0%</span></div>
    <div class="num mb4">46</div>
    <div class="divider"></div>
    <div class="fx jb" style="font-size:9px;color:#aaa;margin-bottom:3px"><span>Last errors</span><span>Error code</span></div>
    <div class="fxc" style="font-size:10px;color:#555;gap:3px">
      <div class="fx jb"><span>4:20 / Mar 18</span><span style="color:#aaa">Out of Service 408</span></div>
      <div class="fx jb"><span>3:41 / Mar 18</span><span style="color:#aaa">Temp Suspended 512</span></div>
      <div class="fx jb"><span>2:13 / Mar 17</span><span style="color:#aaa">Not Found 404</span></div>
    </div>
  </div>

  <!-- 4. Visits donut -->
  <div class="card">
    <div class="fx jb ac"><div class="lbl" style="margin:0">Visits</div><span class="bdg up">▲ 4.2%</span></div>
    <div class="num mb4">12 563</div>
    <div class="fx g8 ac">
      <div style="position:relative;width:64px;height:64px;flex-shrink:0"><canvas id="visitsDonut"></canvas></div>
      <div class="fxc g4">
        <span class="fx ac g4" style="font-size:9px;color:#555"><span class="dot" style="background:#f87171"></span>OSX</span>
        <span class="fx ac g4" style="font-size:9px;color:#555"><span class="dot" style="background:#60a5fa"></span>Windows</span>
        <span class="fx ac g4" style="font-size:9px;color:#555"><span class="dot" style="background:#4ade80"></span>Android</span>
        <span class="fx ac g4" style="font-size:9px;color:#555"><span class="dot" style="background:#c084fc"></span>iOS</span>
      </div>
    </div>
  </div>

  <!-- 5. Active users area -->
  <div class="card">
    <div class="fx jb ac"><div class="lbl" style="margin:0">Active users</div><span class="bdg up">▲ 4.2%</span></div>
    <div class="num mb4">2 345</div>
    <div class="fx" style="margin-bottom:2px"><div class="chip" style="margin-left:35%">$3 450<br><span style="font-size:8px;font-weight:400">24.22</span></div></div>
    <div class="chart-wrap" style="height:48px"><canvas id="activeUsersLine"></canvas></div>
  </div>

  <!-- 6. Mobile vs Desktop -->
  <div class="card">
    <div class="fx jb ac"><div class="lbl" style="margin:0">Visits</div><span class="bdg up">▲ 4.2%</span></div>
    <div class="num mb4">2 345</div>
    <div class="divider"></div>
    <div class="fx jb ac mt4">
      <div class="fxc ac g4"><span style="font-size:9px;color:#aaa">📱 Mobile</span><span class="num-sm">28%</span><span style="font-size:9px;color:#aaa">1 422</span></div>
      <span style="font-size:11px;font-weight:700;color:#aaa">VS</span>
      <div class="fxc ac g4"><span style="font-size:9px;color:#aaa">🖥 Desktop</span><span class="num-sm">72%</span><span style="font-size:9px;color:#aaa">2 422</span></div>
    </div>
    <div class="prog-track mt6" style="display:flex;overflow:hidden;background:transparent;gap:0">
      <div style="width:28%;background:#f59e0b;height:5px;border-radius:3px 0 0 3px"></div>
      <div style="width:72%;background:#2563eb;height:5px;border-radius:0 3px 3px 0"></div>
    </div>
  </div>

  <!-- 7. Today schedule -->
  <div class="card">
    <div class="fx jb ac mb4">
      <div><div class="lbl" style="margin:0">Today</div><div class="num-sm">21 aug</div></div>
      <span style="font-size:10px;color:#2563eb;font-weight:600;cursor:pointer">Show all</span>
    </div>
    <div class="srow"><span class="stime">19:00</span><span class="stxt">Meeting with Angela</span><div class="chk on"></div></div>
    <div class="srow"><span class="stime">21:15</span><span class="stxt">Cooperative work with "Team"</span><div class="chk"></div></div>
    <div class="srow"><span class="stime">22:42</span><span class="stxt">Send UX report to Norman</span><div class="chk"></div></div>
  </div>

  <!-- 8. Productivity Gantt -->
  <div class="card">
    <div class="fx jb ac"><div class="lbl" style="margin:0">Today productivity</div><span class="bdg neu">0%</span></div>
    <div class="num mb4">5 hr 24 m</div>
    <div class="fx jb" style="font-size:8px;color:#aaa;margin-bottom:2px"><span>Mon</span><span>Tue</span><span>Wed</span><span>Thu</span><span>Fri</span><span>Sat</span><span>Sun</span></div>
    <div class="fxc g4">
      <div><div class="gbar" style="width:55%;background:#2563eb;margin-left:10%"></div></div>
      <div><div class="gbar" style="width:30%;background:#60a5fa;margin-left:35%"></div></div>
      <div><div class="gbar" style="width:40%;background:#4ade80;margin-left:20%"></div></div>
    </div>
    <div class="fx g8 mt4">
      <span class="fx ac g4" style="font-size:9px;color:#555"><span class="dot" style="background:#2563eb"></span>Design</span>
      <span class="fx ac g4" style="font-size:9px;color:#555"><span class="dot" style="background:#60a5fa"></span>Dev</span>
      <span class="fx ac g4" style="font-size:9px;color:#555"><span class="dot" style="background:#4ade80"></span>Comms</span>
    </div>
  </div>

  <!-- 9. Avg Salary Radar -->
  <div class="card">
    <div class="lbl">Avg. salary</div>
    <div class="fx g8 mb4">
      <span class="fx ac g4" style="font-size:9px;color:#555"><span class="dot" style="background:#2563eb"></span>Team Alpha</span>
      <span class="fx ac g4" style="font-size:9px;color:#555"><span class="dot" style="background:#4ade80"></span>Team Beta</span>
    </div>
    <div class="chart-wrap" style="height:145px"><canvas id="salaryRadar"></canvas></div>
  </div>

  <!-- 10. Sales Top -->
  <div class="card">
    <div class="title mb4">Sales top</div>
    <div class="fx jb" style="font-size:9px;color:#aaa;padding-bottom:3px;border-bottom:0.5px solid #f0f0f5"><span>Employee</span><span>Revenue</span></div>
    <div class="srow2"><div class="avatar" style="background:#f59e0b">DR</div><div class="fxc" style="flex:1"><span style="font-size:10px;font-weight:600">Darlene Robertson</span><span style="font-size:9px;color:#aaa">Sales @ ls.store</span></div><span style="font-size:9px;color:#16a34a;font-weight:700">+12.3%</span><span style="font-size:11px;font-weight:700;color:#111;margin-left:4px">$3 463</span></div>
    <div class="srow2"><div class="avatar" style="background:#60a5fa">RE</div><div class="fxc" style="flex:1"><span style="font-size:10px;font-weight:600">Ralph Edwards</span><span style="font-size:9px;color:#aaa">Sales manager</span></div><span style="font-size:9px;color:#dc2626;font-weight:700">-3.3%</span><span style="font-size:11px;font-weight:700;color:#111;margin-left:4px">$2 481</span></div>
    <div class="srow2"><div class="avatar" style="background:#f87171">EH</div><div class="fxc" style="flex:1"><span style="font-size:10px;font-weight:600">Esther Howard</span><span style="font-size:9px;color:#aaa">Lead of Sales</span></div><span style="font-size:9px;color:#dc2626;font-weight:700">-1.34%</span><span style="font-size:11px;font-weight:700;color:#111;margin-left:4px">$1 513</span></div>
    <div class="srow2"><div class="avatar" style="background:#a78bfa">SN</div><div class="fxc" style="flex:1"><span style="font-size:10px;font-weight:600">Savannah Nguyen</span><span style="font-size:9px;color:#aaa">Sales @ salo.design</span></div><span style="font-size:9px;color:#16a34a;font-weight:700">+5.3%</span><span style="font-size:11px;font-weight:700;color:#111;margin-left:4px">$3 463</span></div>
  </div>

  <!-- 11. Daily Visits grouped bar (spans 2) -->
  <div class="card s2">
    <div class="fx jb ac mb4">
      <div class="title" style="margin:0">Daily visits</div>
      <div class="fx g10"><span class="fx ac g4" style="font-size:9px;color:#555"><span class="dot" style="background:#a78bfa"></span>Mobile</span><span class="fx ac g4" style="font-size:9px;color:#555"><span class="dot" style="background:#4ade80"></span>Desktop</span></div>
    </div>
    <div class="chart-wrap" style="height:150px"><canvas id="dailyVisitsBar"></canvas></div>
  </div>

</div><!-- end section 2 -->


<!-- ══════════════════════════════════════
     SECTION 3 — HEALTH RECORDS DASHBOARD (AI-BL)
     Lime + dark aesthetic
══════════════════════════════════════ -->
<div class="section-label">Screenshot 3 — AI-BL Health Records Dashboard</div>
<div class="grid">

  <!-- ROW 1 -->

  <!-- 1. Wellness / KCAL -->
  <div class="card">
    <div class="fx ac g6 mb4"><span class="ndot"></span><span style="font-size:11px;font-weight:700;color:#111">Wellness</span></div>
    <div class="lbl">KCAL Totally</div>
    <div class="health-big" style="font-size:26px">19,365</div>
    <div class="mt4"><span class="bdg up">▲ 16%</span></div>
    <div class="divider mt6"></div>
    <div style="font-size:9px;color:#aaa;margin-bottom:6px">Perfect wellness metrics based on blockchain</div>
    <div class="fx jb">
      <div class="fxc"><div class="num-sm">265</div><div style="font-size:9px;color:#aaa">KCAL Burned</div></div>
      <div class="fxc"><div class="num-sm">8</div><div style="font-size:9px;color:#aaa">Workouts</div><span class="bdg up" style="font-size:8px;margin-top:2px">▲24% · 2d</span></div>
    </div>
  </div>

  <!-- 2. Analytics Tracker bar (spans 2) -->
  <div class="card s2">
    <div class="fx jb ac mb4">
      <div class="fx ac g8">
        <div class="fx ac g6"><span class="ndot"></span><span style="font-size:11px;font-weight:700">Analytics</span></div>
        <div class="fx ac g10">
          <div class="fxc ac"><div class="num-sm">09.45<span style="font-size:10px;color:#aaa">am</span></div><span class="bdg up" style="font-size:8px">▲ 30min</span></div>
          <div class="fxc ac"><div class="num-sm">98.57°<span style="font-size:10px;color:#aaa">F</span></div><span class="bdg up" style="font-size:8px">▲ 0.7%</span></div>
        </div>
      </div>
    </div>
    <div class="tab-pill mb6">
      <span class="tab active">Tracker</span>
      <span class="tab">MedicalAnalytics</span>
      <span class="tab">FitnessMetrics</span>
      <span class="tab">AI Healthcare</span>
    </div>
    <div class="chart-wrap" style="height:110px"><canvas id="trackerBar"></canvas></div>
  </div>

  <!-- 3. Progress / Running -->
  <div class="card">
    <div class="fx jb ac mb4"><div class="fx ac g6"><span class="ndot"></span><span style="font-weight:700;font-size:12px">Progress</span></div><span style="font-size:14px;color:#aaa;cursor:pointer">···</span></div>
    <div class="fx g8 ac mb4">
      <div class="workout-thumb">🏃</div>
      <div class="fxc" style="flex:1">
        <div class="lbl">Running</div>
        <div style="font-size:24px;font-weight:700;color:#111;line-height:1">139</div>
        <div class="fx g4 mt4" style="flex-wrap:wrap">
          <span class="bdg neu" style="font-size:8px">Running</span>
          <span class="bdg neu" style="font-size:8px">Workout</span>
        </div>
      </div>
    </div>
    <div class="divider"></div>
    <div style="font-weight:600;font-size:11px;margin:3px 0">Checkbox</div>
    <div class="cb-row"><div class="cb-circle"></div><span style="font-size:10px;flex:1">0.5h45s</span><span style="font-size:9px;color:#aaa">Workout</span><span class="bdg neu" style="font-size:8px;margin-left:3px">▶ 1/8</span></div>
    <div class="cb-row"><div class="cb-circle"></div><span style="font-size:10px;flex:1">Apple</span><span style="font-size:9px;color:#aaa">Fruit Juice</span><span class="bdg neu" style="font-size:8px;margin-left:3px">▶ 1/2</span></div>
    <div class="cb-row"><div class="cb-circle done"></div><span style="font-size:10px;flex:1">4.596m</span><span style="font-size:9px;color:#aaa">Running</span><span class="bdg up" style="font-size:8px;margin-left:3px">▲ 139</span></div>
    <div class="cb-row"><div class="cb-circle"></div><span style="font-size:10px;flex:1">3,000ml</span><span style="font-size:9px;color:#aaa">Water</span><span style="font-size:9px;color:#2563eb;margin-left:3px">More ↗</span></div>
  </div>

  <!-- ROW 2 -->

  <!-- 4. Exposure CTA -->
  <div class="card" style="background:linear-gradient(135deg,#f8ffe8,#f0ffd4);overflow:hidden">
    <div style="width:8px;height:8px;border-radius:50%;background:#b5f23d;margin-bottom:6px"></div>
    <div style="font-size:14px;font-weight:700;color:#111;line-height:1.3;margin-bottom:6px">Get more exposure and monitor with precision</div>
    <div style="font-size:10px;color:#666;line-height:1.5;margin-bottom:10px">Experience a new era of healthcare with our AI-powered blockchain platform. Keep a watchful eye on your heart's BPM like never before.</div>
    <div class="fx g6">
      <button style="background:#111;color:#fff;border:none;border-radius:20px;padding:5px 12px;font-size:10px;font-weight:700;cursor:pointer;font-family:inherit">★ Get App</button>
      <button style="background:transparent;border:none;color:#555;font-size:10px;cursor:pointer;font-weight:500;font-family:inherit">Learn more</button>
    </div>
    <div style="position:absolute;top:-16px;right:-16px;width:70px;height:70px;border-radius:50%;background:#b5f23d;opacity:0.3"></div>
  </div>

  <!-- 5. Take a Breath (spans 2) -->
  <div class="card s2">
    <div class="fx g10 ac">
      <div class="fxc" style="flex:1">
        <div style="font-size:13px;font-weight:700;color:#111;margin-bottom:3px">TAKE A BREATH NOW</div>
        <div style="font-size:10px;color:#aaa;margin-bottom:6px">35,m2 &nbsp; Breath Level is Normal now, 12</div>
        <div class="fx ac g3" style="height:28px;margin-bottom:6px" id="waveform"></div>
        <div class="fx ac g8">
          <div class="fxc"><div style="font-size:9px;color:#aaa">db</div><div style="font-size:20px;font-weight:700;color:#111;letter-spacing:-1px">10.57</div></div>
          <div class="fxc" style="margin-left:auto;text-align:right"><div style="font-size:9px;color:#aaa">CHECKUP.</div><div style="font-size:9px;font-weight:700;color:#111">AI BASED MODEL</div></div>
        </div>
      </div>
      <div class="breath-circle"><div style="font-size:11px;font-weight:700;color:#111;text-align:center">89<br><span style="font-size:9px;font-weight:400">bpm</span></div></div>
      <div class="fxc ac g4">
        <div class="body-fig">👤</div>
        <div class="fx g3 ac mt4" id="lollipopChart"></div>
        <div class="fx g6" style="font-size:8px;color:#aaa"><span>S</span><span>M</span><span>T</span><span>W</span><span>T</span><span>F</span><span>S</span></div>
      </div>
    </div>
  </div>

  <!-- 6. Workout card -->
  <div class="card">
    <div class="fx ac g6 mb4"><span class="ndot"></span><span style="font-weight:700;font-size:12px">Workout</span></div>
    <div class="fx jb ac mb4"><div class="lbl" style="margin:0">Time Tracking</div><span class="bdg up">▲ 18%</span></div>
    <div class="fx ac g4 mb2">
      <div style="font-size:26px;font-weight:700;color:#111;letter-spacing:-1px">139</div>
      <span style="font-size:11px;color:#aaa">/160h</span>
      <span class="bdg neu" style="margin-left:auto;font-size:9px">7d</span>
    </div>
    <div class="divider mt6"></div>
    <div class="fx jb ac mt6 g6">
      <div class="fxc" style="flex:1">
        <div class="lbl">Oxygen</div>
        <div style="font-size:20px;font-weight:700;color:#111">97.5<span style="font-size:11px">%</span></div>
        <span class="bdg up" style="font-size:8px;margin-top:2px">▲ 0.2% from last week</span>
      </div>
      <div class="fxc" style="flex:1">
        <div class="lbl">Heart Rate</div>
        <div style="font-size:20px;font-weight:700;color:#111">89<span style="font-size:11px"> bpm</span></div>
        <span class="bdg dn" style="font-size:8px;margin-top:2px">▼ 7% from last week</span>
      </div>
    </div>
    <div class="chart-wrap mt6" style="height:44px"><canvas id="workoutLolly"></canvas></div>
  </div>

  <!-- ROW 3 -->

  <!-- 7. SpO2 -->
  <div class="card">
    <div class="fx ac g6 mb4"><span style="font-size:11px;font-weight:600;color:#aaa">SpO₂</span><span class="ndot" style="margin-left:auto"></span></div>
    <div class="fx ac g10">
      <div class="spo2-ring">
        <div class="fxc ac"><div style="font-size:15px;font-weight:700;color:#111">98%</div><div style="font-size:8px;color:#aaa">SpO2</div></div>
      </div>
      <div class="fxc g4">
        <div class="lbl">Blood oxygen</div>
        <div style="font-size:20px;font-weight:700;color:#111">98.2%</div>
        <span class="bdg up mt2" style="font-size:8px">Normal range</span>
        <div class="sub mt4">Last checked: 9:45 AM</div>
      </div>
    </div>
    <div class="divider mt6"></div>
    <div class="chart-wrap" style="height:36px"><canvas id="spo2Line"></canvas></div>
  </div>

  <!-- 8. BMD -->
  <div class="card">
    <div class="fx ac g4 mb4"><span style="font-size:11px;font-weight:600;color:#aaa">BMD</span></div>
    <div class="lbl">Bone Mineral Density</div>
    <div style="font-size:20px;font-weight:700;color:#111">1.24 <span style="font-size:11px;color:#aaa">g/cm²</span></div>
    <span class="bdg up mt4" style="font-size:8px">▲ Normal</span>
    <div class="divider mt6"></div>
    <div class="chart-wrap" style="height:44px"><canvas id="bmdBar"></canvas></div>
    <div class="fx jb mt4" style="font-size:9px;color:#aaa"><span>Low</span><span>Normal</span><span>High</span></div>
  </div>

  <!-- 9. Pulse / ECG -->
  <div class="card">
    <div class="fx ac g4 mb4"><span style="font-size:11px;font-weight:600;color:#aaa">Pulse</span><span class="ndot" style="margin-left:auto"></span></div>
    <div class="lbl">Heart Rate</div>
    <div style="font-size:26px;font-weight:700;color:#111;letter-spacing:-1px">72 <span style="font-size:13px;color:#aaa">bpm</span></div>
    <svg style="width:100%;height:32px;margin-top:6px" viewBox="0 0 200 32" fill="none" xmlns="http://www.w3.org/2000/svg">
      <polyline points="0,16 20,16 30,16 35,4 40,28 45,4 50,16 70,16 85,16 90,4 95,28 100,4 105,16 125,16 140,16 145,4 150,28 155,4 160,16 180,16 200,16" stroke="#b5f23d" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>
    <div class="fx jb mt6">
      <div class="fxc"><span class="lbl">Min</span><span style="font-size:12px;font-weight:700">58</span></div>
      <div class="fxc ac"><span class="lbl">Avg</span><span style="font-size:12px;font-weight:700">72</span></div>
      <div class="fxc" style="align-items:flex-end"><span class="lbl">Max</span><span style="font-size:12px;font-weight:700">98</span></div>
    </div>
  </div>

  <!-- 10. Daily Steps -->
  <div class="card">
    <div class="lbl">Daily Steps</div>
    <div style="font-size:24px;font-weight:700;color:#111;letter-spacing:-0.5px">8,432</div>
    <span class="bdg up mt4" style="font-size:8px">▲ 12% vs yesterday</span>
    <div class="prog-track mt6" style="height:7px"><div class="prog-fill" style="width:70%;background:#b5f23d"></div></div>
    <div class="fx jb mt4" style="font-size:9px;color:#aaa"><span>Goal: 12,000</span><span>70%</span></div>
    <div class="chart-wrap mt6" style="height:44px"><canvas id="stepsBar"></canvas></div>
  </div>

  <!-- ROW 4 -->

  <!-- 11. Sleep Quality (dark) -->
  <div class="card card-dark">
    <div class="lbl">Sleep Quality</div>
    <div style="font-size:24px;font-weight:700;color:#fff;margin-top:2px;letter-spacing:-0.5px">7h 42m</div>
    <span class="bdg" style="background:#b5f23d;color:#111;font-size:8px;margin-top:4px;display:inline-flex">▲ Good quality</span>
    <div class="chart-wrap mt6" style="height:44px"><canvas id="sleepBar"></canvas></div>
    <div class="fx g8 mt4">
      <span class="fx ac g4" style="font-size:9px;color:#666"><span class="sq" style="background:#b5f23d"></span>Deep</span>
      <span class="fx ac g4" style="font-size:9px;color:#666"><span class="sq" style="background:#555"></span>Light</span>
      <span class="fx ac g4" style="font-size:9px;color:#666"><span class="sq" style="background:#333"></span>REM</span>
    </div>
  </div>

  <!-- 12. Hydration -->
  <div class="card">
    <div class="lbl">Hydration</div>
    <div style="font-size:22px;font-weight:700;color:#111;letter-spacing:-0.5px">2.1 <span style="font-size:12px;color:#aaa">L</span></div>
    <div style="font-size:9px;color:#aaa;margin-top:1px">Goal: 3.0 L / day</div>
    <div class="prog-track mt6" style="height:8px"><div class="prog-fill" style="width:70%;background:#0891b2"></div></div>
    <div class="fx g4 mt6">
      <span style="font-size:18px">💧</span><span style="font-size:18px">💧</span><span style="font-size:18px">💧</span><span style="font-size:18px;opacity:0.2">💧</span>
    </div>
    <div class="sub mt4">Next reminder: 2:30 PM</div>
  </div>

  <!-- 13. Calories & Macros -->
  <div class="card">
    <div class="lbl">Calories & Macros</div>
    <div style="font-size:22px;font-weight:700;color:#111;letter-spacing:-0.5px">1,840 <span style="font-size:11px;color:#aaa">kcal</span></div>
    <div class="fx g8 ac mt4">
      <div style="position:relative;width:60px;height:60px;flex-shrink:0"><canvas id="macroDonut"></canvas></div>
      <div class="fxc g4" style="flex:1">
        <div class="fx ac jb"><span class="fx ac g4" style="font-size:9px"><span class="sq" style="background:#f59e0b"></span>Carbs</span><span style="font-size:9px;font-weight:700">52%</span></div>
        <div class="fx ac jb"><span class="fx ac g4" style="font-size:9px"><span class="sq" style="background:#60a5fa"></span>Protein</span><span style="font-size:9px;font-weight:700">28%</span></div>
        <div class="fx ac jb"><span class="fx ac g4" style="font-size:9px"><span class="sq" style="background:#f87171"></span>Fat</span><span style="font-size:9px;font-weight:700">20%</span></div>
      </div>
    </div>
  </div>

  <!-- 14. AI Health Score -->
  <div class="card" style="background:linear-gradient(135deg,#f0ffd4,#e8ffe0)">
    <div class="fx ac g6 mb4"><span class="ndot"></span><span style="font-size:10px;font-weight:700;color:#111">AI Health Score</span></div>
    <div style="font-size:34px;font-weight:700;color:#111;letter-spacing:-1px;line-height:1">87<span style="font-size:15px;color:#5a7a20">/100</span></div>
    <span class="bdg" style="background:#111;color:#b5f23d;font-size:8px;margin-top:4px;display:inline-flex">★ Excellent</span>
    <div class="divider mt6"></div>
    <div class="fxc g4 mt4">
      <div class="fx ac jb" style="font-size:9px"><span style="color:#666">Cardio fitness</span><span style="font-weight:700">92</span></div>
      <div class="fx ac jb" style="font-size:9px"><span style="color:#666">Metabolic health</span><span style="font-weight:700">85</span></div>
      <div class="fx ac jb" style="font-size:9px"><span style="color:#666">Stress levels</span><span style="font-weight:700">78</span></div>
    </div>
  </div>

</div><!-- end section 3 -->


<!-- ══════════════ ALL CHARTS ══════════════ -->
<script>
Chart.defaults.font.family="'DM Sans',sans-serif";
Chart.defaults.font.size=9;
Chart.defaults.color='#aaa';

function mk(id,cfg){const el=document.getElementById(id);if(el)new Chart(el,cfg);}

/* ─── S1: Team bar ─── */
mk('teamBar',{type:'bar',data:{labels:['Sales','Support','Designer','Legal','Finance','Operati…','Dev'],datasets:[{data:[9,11,8,10,12,9,11],backgroundColor:(c)=>c.dataIndex===4?'#2563eb':'#1a1a2e',borderRadius:{topLeft:4,topRight:4},borderSkipped:false,barPercentage:0.5},{data:[4,5,4,4,5,4,5],backgroundColor:'#dbeafe',borderRadius:{topLeft:4,topRight:4},borderSkipped:false,barPercentage:0.5}]},options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false}},scales:{x:{stacked:false,grid:{display:false},border:{display:false},ticks:{font:{size:8}}},y:{display:false}}}});

mk('contactGauge',{type:'doughnut',data:{datasets:[{data:[80,11.5,8.5],backgroundColor:['#2563eb','#a3e635','#1a1a2e'],borderWidth:0,circumference:180,rotation:270}]},options:{responsive:true,maintainAspectRatio:false,cutout:'72%',plugins:{legend:{display:false},tooltip:{enabled:false}}}});

mk('deptDonut',{type:'doughnut',data:{datasets:[{data:[22,18,20,15,25],backgroundColor:['#2563eb','#0891b2','#a3e635','#f59e0b','#1a1a2e'],borderWidth:0,hoverOffset:2}]},options:{responsive:true,maintainAspectRatio:false,cutout:'65%',plugins:{legend:{display:false}}}});

/* Abs bars */
['absBarsBlue','absBarsGreen','absBarsDark'].forEach((id,ci)=>{
  const colors=['#2563eb','#a3e635','#1a1a2e'];
  const w=document.getElementById(id);if(!w)return;
  [24,28,20,32,24,26,18,30].forEach(h=>{const b=document.createElement('div');b.className='abar';b.style.height=h+'px';b.style.background=colors[ci];w.appendChild(b);});
});

/* Heatmap */
(function(){
  const data=[[3,4,4,4,3],[2,3,4,3,2],[1,2,3,4,3],[2,4,3,2,1],[1,1,2,1,0]];
  const blues=['#dbeafe','#93c5fd','#3b82f6','#1d4ed8','#1e3a8a'];
  const wrap=document.getElementById('heatmap1');if(!wrap)return;
  const lbls=['1%','2%','3%','4%','>5%'];
  data.forEach((row,ri)=>{
    const rd=document.createElement('div');rd.style.cssText='display:flex;gap:4px;align-items:center';
    const lb=document.createElement('span');lb.style.cssText='font-size:8px;color:#bbb;width:18px;text-align:right';lb.textContent=lbls[ri];rd.appendChild(lb);
    row.forEach(v=>{const c=document.createElement('div');c.className='hcell';c.style.background=blues[v];rd.appendChild(c);});
    wrap.appendChild(rd);
  });
})();

/* ─── S2: Charts ─── */
mk('goalGauge',{type:'doughnut',data:{datasets:[{data:[72,28],backgroundColor:['#2563eb','#e2e8f0'],borderWidth:0,circumference:240,rotation:240}]},options:{responsive:true,maintainAspectRatio:false,cutout:'78%',plugins:{legend:{display:false},tooltip:{enabled:false}}}});

mk('revenueBar',{type:'bar',data:{labels:['','','','','','','',''],datasets:[{data:[8,11,7,9,14,11,15,10],backgroundColor:(c)=>c.dataIndex===6?'#4ade80':'#bbf7d0',borderRadius:3,borderSkipped:false}]},options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false},tooltip:{enabled:false}},scales:{x:{display:false},y:{display:false}}}});

mk('visitsDonut',{type:'doughnut',data:{datasets:[{data:[25,35,28,12],backgroundColor:['#f87171','#60a5fa','#4ade80','#c084fc'],borderWidth:0,hoverOffset:2}]},options:{responsive:true,maintainAspectRatio:false,cutout:'55%',plugins:{legend:{display:false}}}});

mk('activeUsersLine',{type:'line',data:{labels:['','','','','','','','','',''],datasets:[{data:[30,45,35,60,50,70,55,80,65,72],borderColor:'#2563eb',backgroundColor:'rgba(37,99,235,0.1)',fill:true,tension:0.45,borderWidth:1.5,pointRadius:0}]},options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false},tooltip:{enabled:false}},scales:{x:{display:false},y:{display:false}}}});

mk('salaryRadar',{type:'radar',data:{labels:['Dev','Design','Marketing','SMM','Recruit'],datasets:[{data:[80,65,70,55,72],borderColor:'#2563eb',backgroundColor:'rgba(37,99,235,0.1)',borderWidth:1.5,pointBackgroundColor:'#2563eb',pointRadius:2},{data:[60,80,55,70,60],borderColor:'#4ade80',backgroundColor:'rgba(74,222,128,0.1)',borderWidth:1.5,pointBackgroundColor:'#4ade80',pointRadius:2}]},options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false}},scales:{r:{grid:{color:'rgba(0,0,0,0.06)'},angleLines:{color:'rgba(0,0,0,0.06)'},ticks:{display:false},pointLabels:{font:{size:9},color:'#666'}}}}});

mk('dailyVisitsBar',{type:'bar',data:{labels:['9:00','11:00','13:00','15:00','17:00'],datasets:[{label:'Mobile',data:[450,250,400,700,350],backgroundColor:'#a78bfa',borderRadius:3,borderSkipped:false,barPercentage:0.65},{label:'Desktop',data:[300,180,550,600,100],backgroundColor:'#4ade80',borderRadius:3,borderSkipped:false,barPercentage:0.65}]},options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false}},scales:{x:{grid:{display:false},border:{display:false}},y:{max:800,ticks:{stepSize:250},grid:{color:'rgba(0,0,0,0.04)'},border:{display:false}}}}});

/* ─── S3: Charts ─── */
mk('trackerBar',{type:'bar',data:{labels:['Jan','','','Mar','','May','','Jul'],datasets:[{data:[0.4,0.5,0.6,0.9,1.0,0.85,0.7,0.95],backgroundColor:(c)=>[3,4,7].includes(c.dataIndex)?'#1a1a2e':'#e5e5e5',borderRadius:{topLeft:3,topRight:3},borderSkipped:false,barPercentage:0.55}]},options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false},tooltip:{enabled:false}},scales:{x:{grid:{display:false},border:{display:false},ticks:{font:{size:8}}},y:{display:false}}}});

mk('workoutLolly',{type:'bar',data:{labels:['S','M','T','W','T','F','S'],datasets:[{data:[60,80,55,90,70,85,45],backgroundColor:'#b5f23d',borderRadius:6,borderSkipped:false,barPercentage:0.4}]},options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false},tooltip:{enabled:false}},scales:{x:{grid:{display:false},border:{display:false},ticks:{font:{size:8}}},y:{display:false}}}});

mk('spo2Line',{type:'line',data:{labels:['','','','','','','',''],datasets:[{data:[97,98,96,98.5,97.5,98,97,98.2],borderColor:'#b5f23d',backgroundColor:'rgba(181,242,61,0.1)',fill:true,tension:0.4,borderWidth:1.5,pointRadius:0}]},options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false},tooltip:{enabled:false}},scales:{x:{display:false},y:{display:false}}}});

mk('bmdBar',{type:'bar',data:{labels:['Low','Normal','High'],datasets:[{data:[0.6,1.24,0.4],backgroundColor:['#f87171','#b5f23d','#f59e0b'],borderRadius:3,borderSkipped:false,barPercentage:0.5}]},options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false},tooltip:{enabled:false}},scales:{x:{grid:{display:false},border:{display:false},ticks:{font:{size:8}}},y:{display:false}}}});

mk('stepsBar',{type:'bar',data:{labels:['M','T','W','T','F','S','S'],datasets:[{data:[7200,9500,6800,11000,8432,5400,3200],backgroundColor:(c)=>c.dataIndex===4?'#b5f23d':'#e5e5e5',borderRadius:3,borderSkipped:false,barPercentage:0.5}]},options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false},tooltip:{enabled:false}},scales:{x:{grid:{display:false},border:{display:false},ticks:{font:{size:8}}},y:{display:false}}}});

mk('sleepBar',{type:'bar',data:{labels:['10pm','12am','2am','4am','6am'],datasets:[{data:[60,90,80,70,45],backgroundColor:'#b5f23d',borderRadius:3,borderSkipped:false,barPercentage:0.6,stack:'s'},{data:[20,10,15,25,30],backgroundColor:'#444',borderRadius:3,borderSkipped:false,barPercentage:0.6,stack:'s'},{data:[10,20,5,5,15],backgroundColor:'#222',borderRadius:3,borderSkipped:false,barPercentage:0.6,stack:'s'}]},options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false},tooltip:{enabled:false}},scales:{x:{grid:{display:false},border:{display:false},ticks:{font:{size:8},color:'#666'}},y:{display:false}}}});

mk('macroDonut',{type:'doughnut',data:{datasets:[{data:[52,28,20],backgroundColor:['#f59e0b','#60a5fa','#f87171'],borderWidth:0,hoverOffset:2}]},options:{responsive:true,maintainAspectRatio:false,cutout:'60%',plugins:{legend:{display:false}}}});

/* Waveform bars */
(function(){
  const w=document.getElementById('waveform');if(!w)return;
  [5,12,18,8,26,8,18,12,5,9,18,14,6].forEach(h=>{
    const b=document.createElement('div');b.className='wbar';b.style.height=h+'px';w.appendChild(b);
  });
})();

/* Lollipop */
(function(){
  const w=document.getElementById('lollipopChart');if(!w)return;
  w.style.cssText='display:flex;gap:4px;align-items:flex-end;height:55px';
  [0.5,0.7,0.9,0.75,0.6,0.85,0.4].forEach(v=>{
    const lol=document.createElement('div');lol.style.cssText='display:flex;flex-direction:column;align-items:center;gap:2px';
    const ball=document.createElement('div');ball.style.cssText='width:8px;height:8px;border-radius:50%;background:#b5f23d;flex-shrink:0';
    const stem=document.createElement('div');stem.style.cssText=`width:2px;border-radius:1px;background:#e0e0e0;height:${Math.round(v*44)}px`;
    lol.appendChild(ball);lol.appendChild(stem);w.appendChild(lol);
  });
})();
</script>
</body>
</html>